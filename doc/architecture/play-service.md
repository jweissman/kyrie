# Private play with Kyrie

Two people can share one saved company. A room has one authoritative `PlaySession`. A human host or a trusted agent
can drive it. A collaborator can join with their own room credential, suggest what to do and compare what the DM says
with the exact engine record. This is a private server for trusted participants. Public matchmaking, identity
management and separate PC controllers remain open.

## Play tonight from a development machine

Use the reviewed commit on a trusted computer that can stay awake. Start with a clean checkout, the pinned Bun
1.4.3 and OpenSSL. Run the bootstrap in the lead's section below once. The guest needs Bun and the same installed
client checkout for these examples. No cloud account or model key is needed for two humans.

1. On the host open one terminal in the project and run `bash scripts/machine/play-evening.sh host`. This binds
   the service to **127.0.0.1:3000**. Check `curl -fsS http://127.0.0.1:3000/readyz`. Keep this process running.
   Saves and independent host and guest keys are outside the checkout in
   `$XDG_STATE_HOME/kyrie/merrow` (default `~/.local/state/kyrie/merrow`). Use a dedicated `KYRIE_TABLE_DIR`
   in every host terminal to select a different save directory. Restrict access to this account.
2. In a second terminal run `bash scripts/machine/play-evening.sh start`. This begins one life in a country drawn from
   a fixed seed. For your own country and character use the **dm** command below with `plan_story` and then
   `start_session` **instead of** the preset, keeping sessionId merrow. To prevent spoilers read the DM material in a
   different conversation from the player's.
3. On the host check `tailscale status` and `tailscale serve status`. Use a dedicated device or a free HTTPS port
   if there is already a proxy. Enable MagicDNS and HTTPS certificates if required. Restrict the tailnet grant to
   the collaborator and the selected device and port. Run `tailscale serve --bg http://127.0.0.1:3000` on the
   **same machine**. Copy the exact HTTPS origin it prints. With WSL or containers, verify that the machine
   running tailscaled can reach the loopback URL before continuing.
4. Send only **player.key** through a secure file channel to the guest. Keep **host.key**, private files and
   snapshots on the host. The guest must have access to that tailnet service. Check `curl -fsS "$KYRIE_URL/readyz"`
   from the guest. An unauthenticated POST to `$KYRIE_URL/mcp` must give 401. The key permits playing and reading
   the merrow room, with no DM or create authority. Both humans can take turns directly.

```sh
# Guest terminal. Substitute the URL from tailscale serve and the private file location.
export KYRIE_URL=https://device.example-tailnet.ts.net
export KYRIE_PLAYER_FILE="$HOME/.local/state/kyrie/player.key"
chmod 600 "$KYRIE_PLAYER_FILE"
bash scripts/machine/play-evening.sh player --mcp resume_session '{"sessionId":"merrow"}'
bash scripts/machine/play-evening.sh player available_actions '{"sessionId":"merrow"}'
bash scripts/machine/play-evening.sh player suggest '{"sessionId":"merrow","expectedRevision":0,"requestId":"guest-1","intent":"Ask who has work for us."}'
# Host terminal
bash scripts/machine/play-evening.sh dm suggestions '{"sessionId":"merrow"}'
bash scripts/machine/play-evening.sh dm --mcp command '{"sessionId":"merrow","expectedRevision":0,"requestId":"host-1","suggestionId":"guest-1","actionId":"<offered-action-id>"}'
bash scripts/machine/play-evening.sh dm inspect '{"sessionId":"merrow","view":"clocks"}'
```

Finish a fight before stopping. Checkpoint, stop the host and back up the whole sessions directory (its `countries`
with it: a room cannot be opened without its own) and the exact Git commit privately. Restart **host** and use
**resume_session**. To revoke the guest, stop the host, move the guest credential to protected offline storage and
restart to generate a fresh key. Remove this proxy only with `tailscale serve --https=443 off` if it was created on
the default port. Check `tailscale serve status` again. Never reset other services on a shared device.

### Which DM client can reach it?

- An MCP client running on either invited machine can connect to the Serve URL plus **/mcp** with its own
  bearer header. A local agent with CLI access can run the wrapper directly. Do not copy keys into chat.
- The ChatGPT custom app runs its connector remotely. It cannot route to your laptop's loopback or tailnet
  address, and a browser on the tailnet does not change this. [Tailscale Serve](https://tailscale.com/kb/1312/serve)
  alone covers the private clients.
- OpenAI's Secure MCP Tunnel reaches a loopback server without opening a port. Run `tunnel-client` beside
  `bin/kyrie serve --http` with a tunnel-scoped key. The tunnel polls OpenAI outward and adds the local DM
  bearer on the last hop. Both launchers use `--mcp.oauth-discovery disabled` for a bearer alone and `auto` when
  `KYRIE_OAUTH_ISSUER` is set. In ChatGPT's developer mode, add a custom MCP server with Connection
  Tunnel and No authentication. This route was played end to end from WSL on 26 December. If the form rejects the
  app, connect `tunnel-client --embedded-stateless-mcp-stub` on the same tunnel first: if the stub is accepted, the
  fault is in Kyrie's tool schemas (a regex property escape was one).
- For a temporary ChatGPT trial without Fly, [Funnel](https://tailscale.com/kb/1311/tailscale-funnel) is an
  **internet-facing** option. Use a dedicated device, a fresh table directory and explicit approval from its
  owner. Verify the identity provider and the four OAuth settings below first. Use the device's exact HTTPS
  origin plus /mcp as the resource. Do not run Serve and Funnel on the same port. If the tailnet permits it,
  `tailscale funnel --bg http://127.0.0.1:3000` publishes the entire service, including the HTTP API and
  public health endpoints. Verify the OAuth challenge from outside the tailnet before connecting ChatGPT.
  Turn that listener off with `tailscale funnel --https=443 off`, check `tailscale funnel status` and verify
  external access has ended. Never enable anonymous play to get past discovery. The wrapper does not operate
  Tailscale or arrange the issuer. No Funnel or ChatGPT connection was exercised in the cloud checkout.

### First five minutes for the DM

Read the books first (below), and plan. Ask each person who they are, what they owe and which stranger they would
disappoint to keep a promise. Ask what the party can see. Present the ordinary routes first. Have someone else read the
clock and the last receipt after a risky move. If a player tries what is not offered, show the terms before asking them
to commit. After every interrupted wait, observe and decide again.

A model connected as DM reads the same guidance as the server's MCP instructions, and in `capabilities` under
`narration` (src/cli/service/play-narration.ts). It gets ready (`ready`, six steps), plans a story and shapes a country to hold it, stays in one scene with one
company, commits only offered actions, adjudicates what the player asks for, plays the opposition only through the
engine, and tells the player "you" in plain paragraphs with action and reported speech in italics.
Before the guide come a short welcome and four ground rules: never break; always be closing; narrate honestly,
never adjudicating a fall, a death or a system shock (the service refuses while anyone has fallen); never read out
or number the actions. Start and resume return the rules again as `groundRules` (DR-469).

Where the time goes. Each request's log line carries the tool, `serviceMs`, `encodeMs`, `bytes` and the receipt.
In ChatGPT's first game through the tunnel the median gap between tool calls was 3.6 s. The server took a median
205 ms of it and the engine 123 ms. The old SDK refused `server/discover` and the fallback handshake took
0.66 s over three extra round trips. The server now answers MCP 2026-07-28 discovery and tool calls directly.
Older clients can still use `initialize`. Run `bin/kyrie play-server logs --all` to see successful greetings and
`bin/kyrie play-server logs --tunnel` to check the tunnel's startup probe.
A plan through `pursue` saves a round trip for each step it passes through.

Keep the recording in two columns during the debrief. Quote canonical lines with receipt IDs on the left.
On the right put the DM's interpretations, any declined intention and the missing action that would have made
it playable. Ask who changed their mind when the world answered and what they would do at the next watch.

### The narrator's books, and a plan

A narrator is given five short books, listed by `capabilities.books` and read one at a time, whole, with `study`:
**narrating** (this guide), **table** (what any referee's guide would say), **world** (what Imbar is: its makers, faiths,
peoples, road and money), **mercy** (what may be ruled, in what words, within what limits, with one ruling whole) and
**kingdom** (the country the room is in, or one a plan came to: whose it is, its faith, its towns and who keeps them, the
wild places, the road, what its adventures are about and the old story under it). They are made when they are asked for,
from what the game itself reads (src/cli/service/books): only the table's is written, and there alone. The kingdom is
the narrator's to know and holds secrets; a player cannot read it.

`plan_story` with nothing asked says everything that can be shaped: the country's land, people, faith and adventures,
each told as its author describes it, the openings, the first turns, and a life's callings, peoples, standings and
backgrounds. A first turn is one of a table's, or told in the plan's own words: what has `happened`, `who` is there and
what they are (`role`: a goblin is a goblin, a wolf a wolf), `what` they ask, `where` it leads, what comes of it or is
really there to be `found`, and what they say `then`. Asked for a story, in any words, it draws the nearest country and says what came of it. Nothing is begun.
It answers with:

- `country`: its name, land, people, god, towns and adventures; and the `origins` a life may have in it;
- `wants`: for each thing the story wants, the places, people, tales and origins nearest it, with the line that says it.
  They are found by the words they share with an author's description, no more, so read them; where nothing is near, it
  says so. The narrator knows better what means the same: read the descriptions, and ask for an adventure by its id;
- `refused`: what could not be, why, and the nearest that was taken in its place;
- `start`: what to give `start_session` with a character. The same country is drawn again, and the story is kept as the
  room's first private note.

A `turn` is the story's first scene: one person, met on the way into the first town, who wants one thing. There are five
(`dead`, `gone`, `hire`, `shut`, `wreck`: data/origins/prologue.kyrt), each with three or four answers that the world keeps,
and somebody at the inn afterwards who remembers. Name whoever it is about (`who`, their `role` and `pronouns`), whom they
want it for (`other`), what is the matter (`what`) and a wild place of the country it leads on to (`where`); what is left
out is drawn. Each `about` says how its words are said. An origin that begins `under a roof` meets nobody on the way in. The
CLI's is `--turn dead,who=Maud Tarrow,where=Moonspire`.

```sh
bin/kyrie remote plan_story '{}'
bin/kyrie remote plan_story '{"story":"A sick child, and a brother who will not say what he put in the well.","country":{"terrain":"a swamp","people":"dwarves"},"wants":["a child with a fever","a ferry"]}'
bin/kyrie remote study '{"book":"kingdom","seed":"<start.world>","country":{"terrain":"marsh","people":"dwarf"}}'
```

A room is one life in a drawn country. The authored campaigns are not among what may be begun; a room already begun on
one can still be resumed (DR-675).

## Configure an advisor and a character

Use Bun 1.4.3 in a bootstrapped checkout. Generate independent credentials on the server with shell tracing off.
Store them in a password manager and distribute only the invited seat's token to the collaborator over a secure
channel. The example does not print them. Keep private state outside the source and web trees.

```sh
export KYRIE_DM_TOKEN="$(openssl rand -hex 32)"
export GUEST_TOKEN="$(openssl rand -hex 32)"
export KYRIE_SEATS="$(bun -e 'console.log(JSON.stringify([{principal:"river",role:"advisor",sessionId:"merrow",token:process.env.GUEST_TOKEN}]))')"
bin/kyrie serve --http --host 127.0.0.1 --port 3000 --data .cache/play-service
```

Each client needs `KYRIE_URL` set to the HTTPS origin or `http://127.0.0.1:3000` locally, and `KYRIE_TOKEN` set to
that client's credential by its secret manager. In a second terminal with the host credential, run the following.

```sh
bin/kyrie remote tools
bin/kyrie remote --mcp start_session '{"sessionId":"merrow","name":"Reed Lanterns","world":"merrow","character":{"name":"Fen Rill","ancestry":"human","calling":"ranger","background":"navigator"}}'
bin/kyrie remote focus '{"sessionId":"merrow"}'
bin/kyrie remote available_actions '{"sessionId":"merrow"}'
```

For a specialized life, first discover its choices, then draft and start it. The same operations and inputs work over
local JSONL, HTTP and MCP:

```sh
bin/kyrie remote catalog '{"category":"specializations","calling":"cleric"}'
bin/kyrie remote create_character '{"seed":"rain","character":{"name":"Fen","calling":"cleric","specialization":"darkness"}}'
bin/kyrie remote --mcp start_session '{"sessionId":"fen","world":"rain","character":{"name":"Fen","calling":"cleric/darkness"}}'
bin/kyrie remote observe '{"sessionId":"fen","includeActions":true}'
```

The specialization may be its id, name or title, or an unambiguous prefix of at least four characters. A specialization
alone can identify its calling; ambiguous, forbidden and incompatible choices are refused. Omit it for the engine's
usual seeded choice. The manifest's company names each actual specialization, including seeded choices. The local scripted player also
accepts a canonical trait id with `--as human/cleric/Fen --specialization shadowmancer`.
`includeActions` returns the offered actions with the observation at the same revision; it does not enact them.

For guided creation in a generated world, `creation_flow` asks the engine's own creation questions. It is stateless:
send the same seed, country design and the complete list of choices on every call. Start with
`bin/kyrie remote creation_flow '{"seed":"rain"}'`, then append `{"step":"<question.id>","value":"<card.id>"}` from
the offered, open cards. At a name question, use `drawn` for an offered name or `name` for one written by hand.
`onward` and `back` move without
choosing a card, `to` revisits an offered step by id, and `roll` draws another hand where offered; use an empty value
for those other than `to`. The `learn` row, when present, opens first-spell choices with
`{"step":"to","value":"learn"}`. Use the returned `start` object as the input to `start_session`, adding a sessionId
and, if desired, the DM's `origin`, `opening` or `chain`. Country terrain and adventure overrides are supplied to
`creation_flow` and carried into its `start` object. The returned `details` lists the calling's weapons, the selected
or default weapon, and the rolled qualities. Choose an offered weapon with `{"step":"weapon","value":"<weapon-id>"}`; swap two
existing rolls with `{"step":"place","value":"strength:wisdom"}`. Choices not offered by the engine are refused.
Random quality rerolls are not supported: replaying a random draw would change the character. `character` is the
shorter way, a name and a calling at the least; the two cannot be combined.

### Share a character sheet

`character_sheet` reads a party member's actual engine sheet; send `sessionId` and `memberId` (required for a
company of more than one). A DM can call `share_sheet` with the same arguments to produce a printable snapshot.
Open the snapshot and choose Print, then Save as PDF. The browser handles pagination. The shared page has
their portrait and its type in it, and needs no scripts or further calls. It records the selected member and
revision. A link keeps that revision even after a spell expires or an item changes hands. Generate another snapshot after play.

The sheet lists a spell's rule once. A prepared slot still names its spell and counts ready and spent copies
separately. Known spells that only work in the field also appear. A quality's large figure is what a
check adds, with the score under it; what a fight reads, and the score unaltered, are given where they differ. The sheet uses Kyrie's armour
class and saves. It is unsuitable for transferring a character directly to a tabletop ruleset.

Where it is put is the host's to say. With a store of files a link opens from anywhere, whatever way the server itself is
reached, for a week: set `KYRIE_FILES_ID`, `KYRIE_FILES_KEY` and `KYRIE_FILES_BUCKET` to a Backblaze application key's id, the key,
and a private bucket (a key made for that bucket alone is best, with leave to list, read, share, write and delete its files).
`bin/kyrie play-server` takes them from the `files` part of its own settings, `{"env", "id", "key", "bucket"}`: a `.env` file, the
names of the two in it, and the bucket. The server looks at the store as it begins and four times a day, removes what is past its
week, and removes the oldest when it nears the ten gigabytes that are free; `bin/kyrie play-server files` does so at once and says
what is held.

Without a store, set `KYRIE_SHARE_BASE_URL` to the reachable HTTPS origin of this server (or
`http://127.0.0.1:3000` for a local test) and restart it. For example:

```sh
bin/kyrie remote character_sheet '{"sessionId":"merrow","memberId":"<member-id>"}'
bin/kyrie remote share_sheet '{"sessionId":"merrow","memberId":"<member-id>"}'
```

Open the returned URL in a browser and print or save it as PDF. Anyone with the link can read the snapshot without
signing in: send it only to intended recipients. It expires when the room closes, or after a week from a store of files; from
the server's own memory, after one hour or when the server restarts. It does not update with play. Sharing is disabled when
neither is set. An OpenAI MCP tunnel alone does not publish a page from memory: the configured origin must independently route HTTPS to the server. A link can wake
an auto-starting Fly machine, but links held by an earlier process do not survive its restart. Test the returned link
from the recipient's device, not just from the server.

This is a Kyrie sheet, not a validated D&D 3.5 character sheet or a copy of the linked third-party PDF. Kyrie's rules
do not establish every value a 3.5 sheet requires.

### Share a map

Under the ground, `share_map` paints the floor the company is on. Above it, the page has the plan of the town they are in, where they
know more of it than where they stand, and then the country, drawn from the same rows as the game's own map: the land they have seen,
its rivers and roads, the towns and places they know or have been told of, and where they are. A room they have not come to and land
they have not seen are not on it, whatever the narrator knows. `known_map` lists the places on it. Up to twelve notes may be written,
each by the `placeId` of a place on the map; it stands there by a number and is told beneath. A note of any other place is refused.

```sh
bin/kyrie remote share_map '{"sessionId":"merrow","notes":[{"placeId":"<place-id>","text":"The wall sounds hollow."}]}'
```

### Share a scene or person

`visible_images` lists paintings the player can currently see. With sharing configured as above, a DM can call
`share_image` with `kind: "scene"` or with `kind: "person"` and a listed `subjectId`:

```sh
bin/kyrie remote visible_images '{"sessionId":"merrow"}'
bin/kyrie remote share_image '{"sessionId":"merrow","kind":"scene"}'
bin/kyrie remote share_image '{"sessionId":"merrow","kind":"person","subjectId":"<visible-person-id>"}'
```

Only the current player-visible scene and its visible people are eligible; a scene or person without a painting has no
image to share. Credits are retained when the game supplies them. The same bearer-link privacy, one-hour lifetime,
restart and room-close rules as sheets apply. Links are snapshots; they do not follow the party. Each source painting
is limited to 2 MB, and all live sheet and image links together are limited to 32 links and 16 MB per server.

The hosted Docker image now includes the web paintings: about 154 MB uncompressed in this checkout, increasing the
build context and image size. They are read only when a link is created; live snapshots count against the 16 MB limit.

With the invited credential, read the same campaign and propose the first move.

```sh
bin/kyrie remote --mcp resume_session '{"sessionId":"merrow"}'
bin/kyrie remote suggest '{"sessionId":"merrow","expectedRevision":0,"requestId":"river-1","intent":"Look at the cart in the ditch","actionId":"<offered-action-id>"}'
```

The host can read the proposal and agree to it. On later turns use the current revision and IDs.

```sh
bin/kyrie remote suggestions '{"sessionId":"merrow"}'
bin/kyrie remote command '{"sessionId":"merrow","expectedRevision":0,"requestId":"host-1","suggestionId":"river-1","actionId":"<offered-action-id>"}'
bin/kyrie remote history '{"sessionId":"merrow","from":0,"limit":1}'
bin/kyrie remote teleplay '{"sessionId":"merrow","format":"canonical"}'
bin/kyrie info item:pole
bin/kyrie info <id-from-focus> merrow
```

For two people both taking turns directly use a room seat with role `player`. An `advisor` can only read and
suggest. An `observer` can only read player material, including current suggestions. A room `dm` can also inspect
truth and run autoplay. The optional global `KYRIE_PLAYER_TOKEN` and `KYRIE_DM_TOKEN` can create and access every
room, so do not use them for guest seats. Seats require unique principals and tokens of at least 32 characters.
Changing seats requires restarting the host. Neither a character name nor an MCP session confers authority.

## Capability matrix and schema guide

The command registry in `src/cli/service/play-registry.ts` defines each operation's schema, description,
mutation flag and permission. Use `bin/kyrie remote tools` for MCP discovery. Send
`{"operation":"capabilities","input":{"schemas":true}}` to local JSONL or POST `{"schemas":true}` to
/v1/capabilities for the same authorized command set. A seat can see only the operations its role permits.
The host still checks room and field access on each request. The ordinary API accepts JSON at
`POST /v1/<operation>` with `Authorization: Bearer …` and returns `{ok,result}` or `{ok:false,error}`.
MCP Streamable HTTP is at `/mcp`. Local `bin/kyrie serve` accepts one `{"operation":"…","input":{…}}` per line,
uses an in-memory repository and has local DM authority. Legacy `op` requests still work on their original local
session. They share the engine and checkpoints with the service and keep their original projection adapter.
Use one dialect for a session.

| Existing CLI or engine capability | HTTP, MCP and service JSONL operation | Inputs and boundaries |
|---|---|---|
| Discovery and creation | `capabilities`, `catalog`, `create_character`, `creation_flow` | Optional catalog category including abilities and specializations; filter specializations by calling. Draft with seed and optional character, or replay the engine's guided creation choices. |
| Getting ready | `study`, `plan_story` | DM only. Study takes book, and for the kingdom a sessionId or a seed and country. plan_story takes story (kept as the first note), up to eight wants, seed, country in any words, origin, opening and turn; `{}` says all that can be asked. Read only. |
| A room begun | `start_session` | Unique sessionId, optional name, and who is played: `character`, or `creation` from creation_flow. Optional `world` (a seed; none for a country nobody has seen), `country`, `origin`, `opening`, `turn`, `chain`, and `plan`. |
| Saved lives | `list_sessions`, `resume_session`, `checkpoint` | List takes no arguments. Others take sessionId. Checkpoint re-saves the current commit. |
| Current play | `observe`, `available_actions`, `focus` | sessionId, optional includeActions on observe, optional subject id for focus. Inspecting the menu costs no time. Only command can enact a look. |
| Character sheets | `character_sheet`, `share_sheet` | Read an actual party member's sheet; DM-only share creates a temporary public printable snapshot when configured. |
| Scene images | `visible_images`, `share_image` | List the player-visible scene and person paintings; DM-only share creates a temporary public image snapshot. |
| Collaboration | `suggest`, `suggestions` | Suggest takes sessionId, expectedRevision, requestId, intent and optional actionId. Eight per revision, 500 characters each. Read with sessionId. |
| Runner | `command` | sessionId, expectedRevision, requestId, actionId and optional suggestionId. A proposal naming a move binds that exact move. |
| Encyclopedia / card | `info` | Catalog id such as item:pole or calling:ranger. Add sessionId to use a campaign instance id instead. |
| Author card | `inspect` | DM only. sessionId and id, or a view with optional id filter and paging. Views include topology, beliefs, allegiances, undertakings and clocks. |
| Event history | `history` | sessionId and optional from, limit up to 100, scope player or dm. Default omits raw bindings, hidden writes and timings. |
| Journey reading | `teleplay` | sessionId, optional from, limit up to 200 and format complete, canonical or dialogue. Zero-based receipt slices. |
| World design | `plan_story`, `start_session` | `country` names `terrain`, `people`, `faith` and up to four `adventures`, placed first where the country can hold them (DR-477); `origin` chooses where a life begins; `opening` is none unless named (DR-473); `turn` is what the life opens on (DR-643), drawn unless named. start_session takes exact ids and refuses others; plan_story takes any words and answers with the ids. CLI: `--country terrain=marsh,people=dwarf,faith=death`. |
| Ruling an attempt | `propose_ruling`, `rule` | DM only. sessionId, expectedRevision, actor party, label, intent, reason, minutes, optional skill and difficulty (together), optional `with` someone present and `standing`, optional `by` and `help` (company members), `hindrance` (why, in words), `against` a group present with `resists` (in place of difficulty), `strong` and `badly` (says, effects: beating it by five, missing by five or more, DR-479), optional `later` (hours 1–72, on success, failure or either, says, effects 1–4: kept once by the world when due, DR-477), success effects (1–6) and failure effects (0–4) as Mercy phrases or single Kyr changes, result and otherwise. Read terms.effects, then add proposalId and requestId to commit. See "Ruling an attempt". |
| The narrator's desk | `note`, `close_session` | DM only. Note takes sessionId and optional text (to 600; without it, a read): the narrator's private notes, the last 40 returned with each, never read by play. Close takes sessionId and confirm true: the room is put aside, no longer listed, resumed or counted (DR-477). |
| Pursuit | `pursue` | sessionId, expectedRevision, requestId and a plan of one to eight offered action ids. Commits them in order. Stops before one no longer offered and after a discovery, expense, risk, conversation, harm, condition, setback, growth, fight or ending, and says why. |
| Autoplay lab | `autoplay` | DM only. sessionId, expectedRevision, requestId, any lab temper but gold, steps 1–24, optional stopAt fight or moment. A walker chooses among the offered actions and commits each move. Use a test room. Stops for manual combat, or with moment wherever pursue would. |
| Raw inspect, probes, compilation, eval, files, shell, repository and browser automation | Excluded | Local developer operations. No arbitrary code or authoring over the play API. |
| Freeform setup and independent NPC orders | Missing | No external facts or dice results can be submitted. |

### Ruling an attempt

A player's explicit attempt that no offered action covers is ruled in two calls (DR-472;
[the design](../design/adjudication-by-mercy.md)). `propose_ruling` writes one Kyr action extending the place's own
module, compiles it on a private copy and vets what it compiled to; its terms carry `effects`, the vetted changes as
they will be written. `rule`, with the same terms, the proposalId and a requestId, commits it: a keyed check, an
`adjudicated` receipt, its consequences the world's delta. The book of Mercy (`study` with book `mercy`) lists every
phrase a ruling may use, what is refused and why, the shared relations open to one and the caps. `with` names someone
who must be present for the act to be offered. Anyone may be named by id, by their whole name, by the part before its
comma, or by the first of it where no one else there has that.

A check can be made more particular (DR-479). `by` names who of the company tries: their own skill, not the company's
best; `help` names another of the company, present and awake, for two dice with the higher kept; `hindrance` says what
stands against it, for two with the lower kept (help and hindrance cancel). `against` names a group present (with
`resists`, the skill they resist with, else the same one): the difficulty is then 10 and their best bonus, and
`difficulty` is not given. `strong` and `badly` add words and effects when the roll beats the difficulty by five or
misses it by five or more, each vetted as its side's. `terms.check` says the maker, helper, opponent, number to beat,
edge and odds; the receipt's check says who rolled and, with an edge, both dice.

```json
{"sessionId":"s","expectedRevision":6,"actor":"party","label":"Talk Hob down on the flour",
 "intent":"Bran haggles with Hob while Elen vouches for us","reason":"Hob prizes a steady customer","minutes":20,
 "skill":"persuasion","by":"Bran","help":"Elen","against":"Hob","resists":"insight",
 "success":["+1 gold"],"strong":{"says":"Hob throws in a sack for nothing.","effects":["+2 gold"]},
 "badly":{"says":"Hob will not hear the name Bran again today."},
 "result":"Hob grumbles and knocks a coin off.","otherwise":"Hob holds his price."}
```

A save another build made is listed `resumable: false` and holds no room's place; a DM may try it on this build with
`resume_session` and `acrossBuilds: true`, after which it is saved under this build (no save-compatibility promise,
DR-013).

```json
{"sessionId":"s","expectedRevision":4,"actor":"party","label":"Ask around for a few coppers",
 "intent":"I ask the mowers at the well for a few coppers","reason":"they are paid today","minutes":10,
 "skill":"persuasion","difficulty":"dc_fair","success":["+2 gold"],
 "result":"Two coppers, and a look.","otherwise":"Nobody spares a thing."}
```

Character keys are name, ancestry, calling, specialization, background, standing, people, craft and bearing. A calling or a
specialization must be named. The seed rolls attributes. The other choices are origin, opening and chain (salvage, carry
or recover). The manifest records the installed module digest, build, seed and realized company. Arbitrary settings,
rules and new facts are outside this contract; a story's own words are kept as a private note and never read by play.

Service revision orders decisions, even a focus change with no world step. The runner turn, transcript world step and
fictional clock are independent. Never act by a label. Use the refreshed id of the grounded action. Retry a command
or suggestion with the same principal, requestId and identical input. The last 32 responses are cached. Older ids
are refused, and stale revisions conflict. Retry start with the same id and configuration. After a timeout ask for
history before doing anything else. An autoplay batch can have a committed prefix. Retrying against its old revision
is refused. The server never rolls back already committed steps to satisfy a retry.

For a canonical reading request teleplay and quote only its lines. For a literary reading keep those lines intact,
append a separate **Interpretation** with the receipt ids and never assert that the gloss is engine output. Suggestions
are untrusted player intentions. Neither they nor a DM's gloss enter canonical history. There is no server-side
gloss archive yet. Dialogue consists of typed speech actually presented, including a continuation only when read.
Quoted text embedded in an ordinary result can appear only in narration. Full history is available independently of
the DM. A state digest is for comparison against the same build and is not a signed attestation.


## Connect clients

An SDK client can use the Streamable HTTP transport with the bearer header supplied at connection time. It can
disconnect after every turn. Room identity is in the operation arguments. The local integration spec tests real
SDK initialization, discovery and invocation, a scoped guest, a signed token and rejection paths.

For ChatGPT use OAuth. Do not assume the custom app UI accepts a manually supplied bearer header. Follow
[OpenAI's authentication guide](https://developers.openai.com/apps-sdk/build/auth/) for current client registration
and callback requirements. This build implements the resource server only.

1. Choose an HTTPS OAuth authorization server that supports authorization code with PKCE S256, discovery, the
   client's registration method, resource indicators and refresh. Register the actual ChatGPT callback supplied by
   that client. Restrict assignment to the owner's account. Require consent for `kyrie:play`.
2. Set `KYRIE_MCP_RESOURCE=https://<app>.fly.dev/mcp`, exact `KYRIE_OAUTH_ISSUER`, HTTPS `KYRIE_OAUTH_JWKS`
   and the owner's immutable subject in `KYRIE_OAUTH_OWNER` on the host. The JWT access token must carry that
   audience, issuer and subject, scope as a space-separated string, exp and iat, with RS256 or ES256. OAuth grants
   the owner global DM access at /mcp only. Give the collaborator a scoped HTTP or SDK seat, or admit their account:
   `KYRIE_OAUTH_PLAYERS` (a comma list of subjects, or `*`) makes each admitted account a tenant, a DM over the
   rooms it opened alone, with its own room limit; another tenant's room is answered as absent (DR-474,
   [hosted-table.md](../design/hosted-table.md)). At `KYRIE_MAX_SESSIONS` live rooms or `KYRIE_MAX_RSS_MB`, the
   least recently entered idle room is put down and read back when next entered; a room in a fight never is.
3. Verify unauthenticated POST /mcp returns 401 with a resource_metadata challenge and that
   /.well-known/oauth-protected-resource/mcp names that exact issuer and resource. Test rejection of another
   subject. In a workspace that permits developer mode, create a custom app for the HTTPS /mcp URL, choose OAuth,
   authorize, list tools, read a known room, confirm one command and reconnect. Verify the same receipt from the
   guest account. Keep the app private. Keep write confirmations enabled.

No live issuer, Fly address or ChatGPT end-to-end result is claimed. Without client-side confirmation the SDK
path is the tested way in. Keep offline bearer credentials separate from access tokens.

## Lead's first deployment

Use a clean checkout at the reviewed commit with the pinned Bun. From the repository root install with
`bun install --frozen-lockfile --ignore-scripts`, then run `scripts/machine/heavy.sh bash scripts/bootstrap-artifacts.sh`.
The fast check uses tsgo for both projects. Run each gate separately and check its status.

```sh
bun run check:fast
scripts/machine/heavy.sh bun run test:small
scripts/machine/heavy.sh bun test test/play-service.test.ts test/play-service-mcp.test.ts test/serve.test.ts test/the-long-man-company.test.ts test/the-long-man.test.ts packages/kyr-lang/test/adjudication.test.ts
scripts/machine/heavy.sh docker build -t kyrie-play:review .
docker run --rm -p 127.0.0.1:3000:3000 -v kyrie-review:/data -e KYRIE_DM_TOKEN -e KYRIE_SEATS kyrie-play:review
```

Repeat the two-client walk above, stop and start the container with the same volume and image, then ask for
`resume_session` and the last receipt from a fresh connection. Check that an advisor cannot command, inspect or
open another session. Request the branch's full CI run for the game and rules changes before landing. Leave the
nightly and landing to the lead.

fly.toml builds the Dockerfile's `hosted` target: the service, with OpenAI's tunnel client beside it when
`CONTROL_PLANE_TUNNEL_ID` and `CONTROL_PLANE_API_KEY` are set (DR-478). The app prepared on 26 December, and who does
what to try it, are in [hosted-table.md](../design/hosted-table.md), "Trying it on Fly". Use the following only after choosing a Fly organization, budget and unique app name. Set APP and ORG in the
shell, replace the placeholder app in fly.toml and use the same region for the app and volume. Run with shell
tracing disabled. The default mounts a single volume in iad. Do not scale out a file-backed writer.

```sh
fly auth login
fly apps create "$APP" --org "$ORG"
fly volumes create kyrie_data -a "$APP" --region iad --size 1
printf 'KYRIE_DM_TOKEN=%s\nKYRIE_SEATS=%s\n' "$KYRIE_DM_TOKEN" "$KYRIE_SEATS" | fly secrets import -a "$APP" --stage
fly deploy -a "$APP" --ha=false
fly machine list -a "$APP"
export KYRIE_URL="https://$APP.fly.dev"
curl -fsS "$KYRIE_URL/healthz"
curl -fsS "$KYRIE_URL/readyz"
bin/kyrie remote --mcp list_sessions
```

The Machine stays running by default. This costs continuous compute and avoids an automatic idle stop while
someone is considering a combat decision. After the table has finished combat and saved, an operator can stop
the Machine and let an incoming request wake it. Confirm pricing before provisioning.

Use the same secret import via stdin for the four OAuth variables when the issuer exists. Verify that only one
Machine exists, that it has /data, and that HTTP redirects to HTTPS. Keep the release image digest, commit and
capabilities.build with each backup. Test `fly machine restart "$MACHINE" -a "$APP"` and a cold start before
inviting players. Requests log operation, status, duration and RSS. Never enable body or header logging.

A single shared CPU with 2 GiB and a 1 GiB volume is the starting estimate. The earlier cold loop here measured
about 160 MiB idle, 234–292 MiB with an authored room, 5.9 seconds for setup and 1.5 seconds for a first move.
A later Docker run under concurrent test load showed 173 MiB before play, 408 MiB after cold setup, and
438 MiB after adjudications in two active rooms. The first start took 35 seconds, the second 4.1 seconds.
The two ordinary commands in the warm room took 1.49 and 1.84 seconds. A container restart recovered the
first room in 13 seconds and a repeated pledge returned the same digest without another roll. A separate
generated-world start, command and restore test took 149 seconds in total. Allow startup time, particularly when planning a live demonstration. These are local observations. Measure again on the selected Machine. Defaults cap stored rooms at four and block
new loads above 1536 MiB. Request bodies stop at 256 KiB. A 120 s HTTP deadline can end the response while
work finishes. Synchronous engine work cannot be preempted by a timer. Fly's memory limit is the hard bound.
Use this with invited participants. Monitor free space, save growth and latency. Rotate finished rooms to protected
offline archives between restarts, each with the files it names.

### What is on the disk

- `sessions/<room>.json` is one room's life: what was done and said there, where everyone stands, and what has changed
  in its world. A command writes this file again and, unless it installs something, no other but `index.json`, which can
  be deleted. It begins with `settled`, the SHA-256 of the rest of it, where everyone's facts were as the build projects
  them, and the same build then opens it without working them out again. A room changed by hand, or written by another
  build, is not taken at its word: its facts are worked out and it is refused where they differ, so never write
  `settled` yourself.
- `sessions/countries/<digest>.json` is a country as it was prepared, before anyone came into it, named by the SHA-256
  of the file. Every room opened in it names it under `country`. It is written once, before the first of them, and never
  changed. A generated country is the same file whoever comes; an authored campaign's holds its company, so one opened
  with other people is another file. Nothing removes one yet: delete a country only when no room left names it.
- `sessions/installed/<room>.<digest>.json` is that country as it has grown for one room, by what was installed in it
  there: its company, a situation its host set up, a story come within reach, a country beyond a march. It holds what the
  country's own file does not, and is named by the SHA-256 of itself; the room names it under `installed`, where it has
  any. A command that installs something writes a new one, before the room's file, and no other command writes one. Once
  the room names the new one the old is removed, with whatever else a stop left for that room; one that could not be is
  logged (`installs_not_cleared`) and goes the next time. No two rooms share one. Take a room away by hand and take
  `installed/<room>.*` with it.
- All are written beside their place, flushed and renamed, so a service stopped halfway leaves what stood before (and
  perhaps a `.tmp` that nothing reads).
- A room whose country, or what was installed in it, is missing or is not what its name says is refused with the file's
  name, by `start_session` too. Put the file back; nothing is made again in its place.
- A room written before 26 December 2026 holds its world in the one file (`"version":1`), and one written on that day may
  hold what was installed in it (`"version":2`). Both are still read. As ever, only the build that wrote a room can play
  it on.
- A teleplay, a history and a checkpoint taken over `serve` hold no reference to these files, and neither do the
  browser's saves. A room's own file is the one that no longer stands alone.

## Release rehearsal for Westernesse and Tethys

Use **Private play rehearsal** in Actions on main after the reviewed change lands. It is manually dispatched and
has read-only repository permission. It never reads Fly credentials. It builds from the exact selected commit,
uses an ephemeral local credential and Docker volume, checks anonymous rejection, then starts two lives in two drawn
countries (merrow and halcyon). Each must commit a turn, save, restart, resume at revision one,
return an identical receipt and serve a teleplay. The same rehearsal runs locally after the Docker build above
with `scripts/machine/heavy.sh bash scripts/machine/private-play-smoke.sh`. It requires Docker, curl, jq and OpenSSL.
The script cleans up only the container and disposable volume that it created.

For launch, nominate one candidate after a green full branch check and the lead's nightly review. A push to main
can be unrelated to play and its fast lane omits expensive service tests. A nightly can validate a different SHA.
Neither should deploy a game by itself. If rehearsal becomes automatic, trigger it for a successful main push
CI run which changed the engine, settings, rules, data, dependencies or image. Check out that run's head_sha
and build only from the trusted repository. Keep a separate manual promotion with approval, single concurrency,
an immutable image reference and the backup drill below. Initially, promote at a scheduled table break. Rehearse
again when a dependency or build changes. Browser publishing stays with pages.yml. The service image ships
the installed data for both settings, without a static site or user-supplied code.

The current release gate covers the **service**. Keep the existing browser boot and full branch checks for the
player. A future Hub release needs two independently approved project manifests before it can offer Chat on both
title cards. [The Hub design](kyrhub-product-direction.md) gives the longer release and database boundary.

## Recovery drill

1. Pause writers. Finish combat and issue checkpoint. Save the player-visible last revision and digest. A fight
   is one uncommitted command until it resolves. A process crash during combat resumes before that fight.
2. With the Machine running, use `umask 077` and
   `fly ssh sftp get /data/sessions/merrow.json ./merrow.json -a "$APP"`, then in the same way the files it names, without
   which it cannot be opened: its country, `jq -r '"countries/\(.country).json"' merrow.json`, and what was installed in
   it, where this prints a name: `jq -r 'select(.installed) | "installed/\(.id).\(.installed).json"' merrow.json`. Both
   are under `/data/sessions/`. Back up every room to encrypted storage off the volume. These files hold private DM material.
   Fly snapshots are a second layer. The index is disposable and rebuilt from the rooms.
3. Rehearse on an isolated copy using the original image and a new volume. Check resume, digest, dialogue and a
   duplicate command. A mismatched build refuses to resume. Never bypass that guard by editing a checkpoint.
4. For production recovery, block client access, save a copy of the damaged file and keep the Machine running for
   SFTP. Put the files it names back first if they are not there, under the same names. Then upload the room with
   `fly ssh sftp put ./merrow.json /data/restore.tmp -a "$APP"`. Use
   `fly ssh console -a "$APP" -C "sh -ec 'chmod 600 /data/restore.tmp && chown bun:bun /data/restore.tmp && mv /data/restore.tmp /data/sessions/merrow.json'"`.
   Restart immediately to clear any live session. Check the original revision and digest with a fresh client before
   allowing writes. For a lost volume, attach an empty volume in the same region to a single replacement Machine
   running the pinned image and restore all rooms before switching traffic.

See [the cold evidence](play-service-cold-tests.md) and [release and room design](kyrhub-product-direction.md).
