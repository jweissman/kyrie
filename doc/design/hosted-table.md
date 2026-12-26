# A hosted table: Kyrie as an AI narrator's engine, played from anywhere

A design sprint, 26 December ([the ask](../architecture/mission-22/beta/asks/2026-12-26-hosted-table.md), DR-474).
The goal is play while the tower is off, as the first brick of a paid service. The operator's manual stays
[play-service.md](../architecture/play-service.md); this page says what to build, in what order, and what it costs.

## The bottom line

- **Bring your own narrator.** The player's ChatGPT or Claude subscription pays for the model; Kyrie hosts only the
  engine. The text table already works this way through the tunnel. A hosted Kyrie serves the same MCP.
- **One small machine, many accounts.** The Dockerfile and fly.toml are written but have never been deployed. Two
  bricks were missing: rooms belonging to accounts, and a limit on rooms held in memory rather than rooms kept on
  disk. This sprint built both (PlayRooms). What remains for a private beta is an identity provider and a
  deployment, both on the owner's accounts.
- **Memory is the cost, not inference or disk.** A live room holds 230 to 460 MB. A 2 GB machine keeps about three
  in memory, puts down the least recently entered room and reads it back when it is entered again.
- **The order:** deploy for the owner alone; admit a few named accounts; take money only once strangers come back
  for a fifth expedition (the bible's question).

## The business

- **What is sold:** a world that keeps what happens (what the game says is what happened), with a narrator the
  player already pays for. Kyrie's marginal cost is CPU, memory and disk; inference costs it nothing.
- **Where players come from:** ChatGPT's app directory (it needs OAuth, a privacy policy and a review), Claude's
  custom connectors, and MCP registries. Each takes the same /mcp endpoint.
- **A price sketch, unverified:** a flat monthly subscription to a small number of kept campaigns. Served at about
  three live rooms per 2 GB and a few MB of disk per room, one machine serves dozens of players who play in the
  evening. Hosting prices were not checked today; read them from the host's page before choosing a figure.
- **The risks:**
  - The platforms decide. A directory rule or a connector change can close the door, so Claude and MCP registries
    are kept open as well as ChatGPT.
  - The narration is only as good as the host's model. The narrator guide, the ground rules and the rulings vet
    (DR-468, DR-469, DR-472) are Kyrie's lever over it, and cold plays measure it.
  - No save-compatibility promise yet (DR-013). A paying player's campaign must survive a release. Today a DM
    resumes across builds by hand (`acrossBuilds`). The promise must be priced before money is taken; taking a campaign home is its first step (OR-12023).

## Measured costs (26 December, this machine)

| What | Measured |
| --- | --- |
| A service at rest, in process | 185 MB RSS (an idle HTTP server: about 73 MB) |
| Each room live in memory | +458, +347 and +229 MB for the first three (s0, rain, kestrel) |
| A new room's start | 4.8 to 9.2 s; its first command 0.5 to 0.7 s |
| A command, through ChatGPT | server median 205 ms, engine median 123 ms; the 3.6 s median gap is the model's |
| A kept room on disk | 2 to 4 MB, its country kept once apart from it (DR-467); one old whole-world save 20.8 MB |
| A room read back after it was put down | not timed apart; test/hosted-table proves it plays on |

The probe was one service with three rooms, a GC after each, on WSL. These numbers are not a gate. Before beta, a
deploy smoke measures them on the host (OR-12029).

## Hosting

Fly, as configured: one shared-cpu machine with 2 GB, a volume at /data, `KYRIE_MAX_SESSIONS` and `KYRIE_MAX_RSS_MB`
as the two ceilings. A VPS with Docker and Caddy would serve as well, but Fly's volume snapshots and the recovery
drill in play-service.md are already written for Fly. The owner's commands are in play-service.md's "Lead's first
deployment". They need the owner's Fly account and billing, so a builder never runs them.

Two ceilings, now meaning something: `KYRIE_MAX_SESSIONS` is the most rooms held in memory and, for each account,
the most rooms it keeps. `KYRIE_MAX_RSS_MB` is the memory past which an idle room is put down before a new one is
refused. A room in a fight is never put down, because it is saved only between commands.

## Accounts

Kyrie stays a resource server (play-oauth.ts); sign-in, PKCE, client registration and refresh belong to a hosted
issuer.

- **Built:** `KYRIE_OAUTH_PLAYERS` is a comma list of subjects, or `*` for anyone the issuer signs in. Each admitted
  account is a tenant (`t` and a digest of issuer and subject). It is a DM over the rooms it opened and sees no
  other: another tenant's room is answered as absent, so an id says nothing of who else plays. `KYRIE_OAUTH_OWNER`
  remains the operator, a DM over every room. Bearer seats (`KYRIE_SEATS`) are unchanged and carry no tenant.
- **The issuer:** WorkOS AuthKit supports MCP clients through client ID metadata documents (CIMD, enabled in its
  dashboard), dynamic registration for older clients, S256 PKCE and a JWKS endpoint, which is what OpenAI's guide
  asks of an authorization server. Its price was not checked. Any issuer that signs RS256 or ES256 JWTs for the
  /mcp audience, with a `kyrie:play` scope, serves.
- **Who is admitted:** first the owner; then named subjects; `*` only with entitlements (OR-12026), because an open
  door with no limit on accounts is an open machine.

## The minimum now, and what waits

| Now (cheap, and saves rework later) | Cost | Later |
| --- | --- | --- |
| Rooms per account, idle rooms put down (built) | done | a limit for live rooms apart from kept ones (OR-12027) |
| Deploy for the owner alone, OAuth via AuthKit | an hour of the owner's | Stripe, as an entitlement claim the issuer adds (OR-12026) |
| A deploy smoke: readyz, the 401 challenge, start, observe, command (OR-12029) | a spec and a workflow | a synthetic play every night against the host |
| A room deleted or archived by its DM (OR-12022) | small | export and import of a save (OR-12023) |
| whoami: the account, its rooms and limits (OR-12024) | small | usage and quota, the save promise priced |
| A word to the makers from the table (OR-12025) | small | a public status page |
| The landing copy and setup steps below | written | the directory submission (privacy policy, review) |

## The verbs, inventoried

The MCP's operations (play-registry.ts), by who may call them:

| Who | Operations |
| --- | --- |
| Anyone admitted | capabilities, catalog, draw_country, create_character, focus, suggestions, list_sessions, resume_session, observe, available_actions, info, history, teleplay |
| The host (starts a room) | start_session |
| The player's decision | command, pursue, checkpoint |
| A suggester | suggest |
| The DM | draw_situation, propose_adjudication, adjudicate, propose_ruling, rule, inspect, autoplay |

The CLI's verbs (src/cli/kyrie.ts) are an author's and a tester's: compile, lint, validate, verify, test, replay,
review, forecast, deem, world, lookbook, handbook, bestiary and the rest. Through the service, the room-shaped
ones are reached (play, suggest, info, inspect, autoplay, replay as teleplay). The author's verbs remain local, as
they should for a hosted table.

What a hosted player lacks, each a wanted row:

- To put a room down for good, or archive it (OR-12022).
- To take a campaign home, or bring one (OR-12023).
- To ask who they are, what they keep and what is left (OR-12024).
- To tell the makers something went wrong, with the receipt (OR-12025).
- The paintings of places and people as links (OR-12028, already wanted).
- The time of day a life begins (OR-12017, already wanted).

## The landing copy

> **Kyrie: a world that keeps what happens.**
>
> Somewhere past the last kept road there is a country no one has walked. Kyrie draws it: the land, its people, their
> faith, the ruins under the hill. Your AI becomes its narrator, rolling behind the veil, and the world remembers
> every door you open and every promise you break. Nothing your narrator says can unhappen, and no one dies unless
> the dice say so.
>
> Bring the assistant you already use (ChatGPT or Claude). Connect Kyrie, say "start a campaign", and play.

Shorter, for a directory listing: "A persistent fantasy world your AI narrates and cannot cheat. Design a country,
make a character, and play a campaign that remembers."

## Setting up

ChatGPT (developer mode, until the app is listed; the menu names as they stood in December):

1. Settings → Apps & Connectors → Advanced → turn on developer mode.
2. Create a connector: name Kyrie, MCP server URL `https://<host>/mcp`, authentication OAuth.
3. Sign in when asked and allow `kyrie:play`.
4. In a new chat, choose Kyrie from the tools and say "Let's start a campaign."

Claude: Settings → Connectors → Add custom connector, the same URL; sign in when asked.

Either way, the first thing the narrator reads is the welcome and the ground rules (the server's instructions and
`capabilities.narration`). Nothing else needs to be pasted.

## The first five minutes, as the service leads them

1. **The welcome.** At the handshake the narrator reads the ground rules and the narrator guide (DR-468, DR-469).
2. **The door.** `list_sessions`: an account with rooms is offered its campaigns to resume; one without is offered
   a new one.
3. **The design.** `catalog` and `draw_country`: the narrator shapes the country with the player (terrain, people,
   faith) and offers the origins it allows. The opening is none unless one is named (DR-473).
4. **The character.** `create_character`, a draft the player accepts or redraws.
5. **The first scene.** `start_session`, then `observe`: the narrator tells the scene in the second person and asks
   what you do.

## Quality, throughout

- **On every push:** test/hosted-table (tenants, limits, a room put down and read back) and the OAuth tenant pin in
  test/play-service-mcp.
- **On every deploy:** the smoke (OR-12029) against the deployed URL, its numbers kept beside this page's.
- **Each week of beta:** a cold play by an agent through the hosted /mcp, on the acceptance ladder (DR-016),
  compared with the strict DM's transcript. A cold agent's success is never called a human's acceptance.
