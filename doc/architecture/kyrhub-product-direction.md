# KyrHub and hosted play: product direction

**Direction, 25 December 2026.** A project can be written, published as a reproducible version and played by a
group of people and agents. Begin by testing the private game and a repeat visit to a saved world.

## The three products

1. **KyrHub** is where a person or group develops, reviews, versions, shares and remixes Kyr worlds and modules. A
   published release is immutable content with a digest, dependencies, provenance, licence and engine compatibility;
   the editable project that produced it is separate. A remix records ancestry rather than copying without lineage.
2. **`kyr-player`** is the extracted static client and engine worker. It can load a pinned content bundle, validate it,
   create or open a local checkpoint and play without KyrHub or a hosted server. “Arbitrary Kyr” means declarative Kyr
   and supported content assets inside worker time/memory/size limits—not JavaScript, native code, shell or ambient
   network/filesystem access.
3. **Hosted play** gives a room one authoritative campaign and lets invited participants use the same command service.
   A human DM, robot DM, or assisted human DM changes who proposes and explains actions, not which simulation commits
   them. A room pins engine build, content release digests and rules configuration for its life.

The first commercial promise can remain small: a subscriber may create a persistent room; invited guests may join and
play. This is an entitlement at the room boundary, not a rule inside the campaign. Pricing, usernames and charging are
deliberately uncommitted.

## The concrete KyrHub visit

Westernesse and Tethys are projects, in the same sense that repositories are projects: each has releases, source,
history, collaborators and forks/remixes. KyrHub should feel familiar to someone arriving from GitHub, but its primary
views understand Kyr rather than treating it as undifferentiated text.

The landing page showcases projects and recent releases. A project page begins with its title card, premise, visual
identity, compatible engine version and a few legible measures of what it contains. From there a visitor can move
between:

- the source tree and diffs;
- semantic breakdowns of settings, places, people, scenarios, rules, abilities, dialogue and dependencies;
- validation, test/play records, provenance and remix ancestry;
- a handbook/encyclopedia view generated from the same definitions;
- the current dramatic player and recorded teleplays;
- **Play** and **Chat** launch actions.

**Play** opens that pinned release in the static player: Westernesse TV—the existing visual stage and canonical text—
with immediate local or solo play where the project supports it. **Chat** enters a matchmaking queue for a social game
of that release. A guest may wait in the slower stranger queue; an account or subscription may improve priority or
create a lobby. Matchmaking assembles a bounded lobby, assigns roles and actors, pins the release/build, then starts one
hosted campaign. It must not silently join two existing campaigns or let an MCP reconnect create a new one.

The running room is still recognizably the project player: the TV/stage is prominent, with participant presence,
canonical dialogue and receipts. A large text area lets a player suggest what they want to do next. That text is an
**intention**, not an authoritative world mutation. The DM—human, robot or assisted human—first maps it to offered legal
commands or composition; only a supported extraordinary case becomes an explicit bounded adjudication. The interface
should show which intention was proposed, which exact command or established adjudication terms were approved, and
what the engine actually committed.

The smallest lobby lifecycle is `queued → assembling → ready → running → paused/ended`. A room has explicit limits on
participants, spectators, duration, idle time, retained checkpoints and agent work. At least one participant or project
sponsor may need the room-creation entitlement; guests can fill its seats without subscribing. Hitting a limit should
pause, save or end cleanly with an exportable record—not fabricate an ending or lose the campaign.

A public stranger queue is materially later than invited rooms because it introduces abuse, moderation and consent:
display names, block/report/kick, DM removal, content/safety labels, rate limits and an auditable room transcript become
minimum product behavior. Queue priority must be stated plainly; a deliberately slow guest queue is preferable to an
opaque promise. A small platform-sponsored allowance can prevent an empty queue while usage is learned, but inference
and Machine budgets must remain hard and observable.

## Decisions worth making correctly now

### Principals, participants and authority

The current private server's two global bearer keys are an appropriate first deployment control, but not the future
identity model. Gameplay operations should increasingly name:

- a **principal** authenticated by the platform (account, guest or agent credential);
- a **room participant** with a revocable role (`owner`, `dm`, `player`, `observer` or narrowly scoped agent);
- the **campaign actor** whose decision is being made;
- the **author** of setup, interpretation or adjudication.

Those identities must not collapse into an MCP connection or a character id. An opaque guest identity can be held in a
secure cookie/device credential and later claimed by an account without changing its participant or character history.
Room invitations should be expiring, capability-scoped tokens; anonymous possession must never grant public campaign
mutation. Short usernames are presentation and discovery, not authority.

The next service-level change should therefore be a transport-independent `ServicePrincipal` and room membership check,
while retaining the present single-owner token adapter. Do not add a database until more than a file-backed room index
or one Machine requires it.

### Content identity before social features

Every session manifest and receipt should pin:

- engine/build identity and checkpoint schema;
- each installed content package, semantic version and digest;
- dependency resolution and world seed;
- the authored/remixed provenance chain and licence;
- the exact rules configuration.

This makes a Hub release reproducible, a remote session resumable and a disputed receipt independently examinable. It
also permits local `kyr-player` and hosted play to load the same bundle. Editing a project creates a new release; it does
not mutate an evening already in progress.

KyrHub's smallest useful workflow is consequently **validate → bundle → inspect manifest → publish immutable release →
remix with attribution**. Collaborative live editing, comments, discovery ranking and marketplace mechanics can wait.

### Static execution and package extraction

Extract packages along runtime boundaries that already exist, not around a speculative monorepo taxonomy:

- `kyr-core`: parser, validated module/content representation and deterministic transition/world kernel;
- `kyr-player`: worker composition, checkpoint protocol and renderer-independent play models;
- the existing browser reader as a static application consuming `kyr-player`;
- the hosted play service as another composition root consuming the same player/engine package.

TypeScript project references with `composite: true` become valuable here because these are real dependency and deploy
boundaries: `tsgo --build` can validate them in order and reuse unchanged outputs. Extraction is justified when the
static player can be built and tested without the authoring/service tree—not as a prerequisite for the current private
HTTP/MCP connection.

Loading third-party Kyr needs deterministic resource budgets, schema/semantic validation, dependency and digest checks,
asset MIME/size limits, and cancellation around generation and commands. It must not gain `eval`, dynamic native
imports or service credentials. A malicious declarative world can still exhaust planning or memory, so “no code” is
not by itself a sandbox.

### Agents and human DMs

A room should expose the same typed play operations to a human UI and an agent. Useful configurations include:

- a robot DM using a participant-scoped MCP credential;
- a human DM receiving private inspections and suggested actions from an assistant;
- a human DM who alone approves setup/adjudication proposals;
- several player agents and people controlling distinct actors.

“Bring your own agent” is the cleanest first policy: the participant connects an agent directly and Kyrie stores no
provider key. If the platform later proxies model calls, provider credentials require a separate encrypted secret
boundary, explicit spend limits, deletion/export controls and logs that never contain the key. Room creation can be a
subscription entitlement without making inference a platform liability.

The honesty contract remains the differentiator: canonical receipts, interpretive narration, authorial setup and
adjudicated extensions stay distinct; human and robot DMs use the same authority checks. The bounded adjudication spike
in `packages/kyr-lang/doc/reviews/bounded-adjudication-spike.md` supplies an installed-form path, not arbitrary agent code.

### Value without confusing two economies

Platform money, creator compensation and fictional treasure are three different ledgers and should remain so.

- **Fiat/subscription/creator balances** are regulated platform records, reversible where required, and never facts a
  campaign transition can mint.
- A future **portable entitlement or collectible** may be usable in several worlds only through an explicit import
  contract and must not purchase mechanical victory by accident.
- **Ancient coins, platinum solarii and unknown future objects** are world entities with setting-specific names,
  provenance and consequences. Worlds may interpret a portable token fictionally, but the authoritative conversion and
  allowed effects must be visible and versioned.

Do not build a universal currency now. First prove that a room can pin content, host a coherent campaign and attribute
who made each consequential choice. If portable value is later tested, begin with a non-transferable room-creation or
creator-support entitlement rather than tradable gameplay power.

## Minimal platform objects

| Object | Owns | Does not own |
|---|---|---|
| Principal | authentication identity and account/guest continuity | a character or MCP connection |
| Project | editable Kyr sources, collaborators and working metadata | a running campaign |
| Release | immutable bundle, digests, licence and provenance | mutable editor state |
| Queue entry | desired project/release, acceptable role, party constraints and expiry | a campaign or paid guarantee |
| Lobby | matched participants, consent, role/actor assignment and start readiness | authoritative world state |
| Room | membership, roles, invitation policy and pinned release/build | simulation facts |
| Campaign session | checkpoint, revision, receipts and actor bindings | account billing |
| Agent connection | one principal's scoped tool authority and audit identity | campaign lifetime |
| Entitlement | permission to create/retain rooms or use a platform feature | fictional coin or outcomes |

The play service should continue to own campaign sessions; a future control plane may own principals, rooms, releases
and entitlements. Keeping that seam prevents an account outage or marketplace feature from becoming a second rules
engine.

## Staged proving path

1. **Private evening (current):** one durable authenticated campaign, two people, HTTP/MCP parity, pinned build/content,
   receipts and restart. Finish the honest gaps found by cold play.
2. **Invited room:** file-backed room manifest, two distinct participant principals, player/DM/observer roles, actor
   bindings, reconnect and revocation. Keep one Machine and no billing.
3. **Static arbitrary-world player:** extract the worker boundary, load a signed or local bundle, enforce budgets and
   prove deterministic local/hosted parity. Introduce project references only with this extraction.
4. **Tiny KyrHub:** publish immutable bundles, inspect provenance, download, remix and validate. No live collaboration
   or marketplace is required for the proof.
5. **Bring-your-own agent:** issue a participant-scoped MCP credential, prove robot DM and assisted-human DM rooms, and
   never accept provider keys in campaign content, URLs, tool arguments or logs.
6. **Entitlement experiment:** only after retention and operating costs are measured, gate creation or durable hosting
   behind one simple entitlement. Keep guests able to join. Do not entangle billing with simulation state.
7. **Stranger queue:** only after invited-room safety and costs are understood, add bounded matchmaking with explicit
   queue priority, lobby consent, participant/time limits, moderation and clean saved endings.

## Near-term consequences for the current slice

- Add build and installed-content digests to the session manifest and receipts before calling replay verifiable.
- Evolve global `player`/`dm` access into a principal plus room-role check without changing transport semantics.
- Model multiple actor bindings; do not treat “party” as proof that several remote players can independently decide.
- Keep checkpoint files portable so a hosted campaign can be exported to local `kyr-player` and vice versa.
- Generalize stable focus/inspection of scene things; this benefits humans, agents and authoring review equally.
- Integrate bounded adjudication through campaign rollback and normal check receipts before exposing it remotely.
- Measure CPU/RSS per active room and cold bundle load; those numbers, not an imagined marketplace, decide isolation and
  pricing.

The business thesis to test is modest: people will return to a persistent, inspectable world they can make together,
and some will pay to create or reliably retain the room. KyrHub, the static player and agentic DM reinforce that thesis;
none requires Kyrie to become a general-purpose social platform first.

## Integration plan for the lead

Start with one Fly app. Put the two reviewed project pages, the static player and the authenticated service on
one origin with independent entry points. A browser playing alone must keep working without a room or network.
Each project card should show its title, author, license, pinned revision, setting, modules, prerequisites,
sample teleplay and the sort of problems a player can solve there. Offer **Play** locally, **Chat** for a hosted
table, and **Remix** for a new line of work. A setting gets Chat only once its own start, save, restore and
teleplay pass on that release. Do not promise a Tethys room from a Westernesse smoke test.

### Release Westernesse and Tethys

1. Let Git host the repositories, diffs, signed tags and branch permissions. A push updates a draft. A reviewed
   release tag or approved commit triggers CI. No SSH, git-receive-pack or build hook runs inside a game worker.
   Map each project slug to an allowed repository and manifest root in reviewed configuration.
2. Check out the exact commit in a clean, disposable builder with pinned tooling, no deployment credentials and
   no project-supplied build scripts. Reject symlink escapes, external includes, executable extensions, unlicensed
   assets and oversized expansion. Compile with the trusted engine. Validate the modules and dependencies, run
   seeded opening and restart checks, compare action IDs and state digests on the hosted and static paths.
3. Produce a release manifest with project slug, source commit, content digest, engine image digest, schema version,
   dependency digests, license, entry settings and proof results. Sign after verification. For two first-party
   projects, ship both manifests and bundles in a reviewed app image. Promote a project by switching the catalog
   pointer only after smoke tests. Test failure by submitting a missing dependency and proving the prior pointer
   and active room remain intact.
4. Pin a room at creation. With today's single-build host, drain games and keep the prior image available for old
   saves. Test a restore before promotion. Roll back by redeploying that image with the original volume and matching
   catalog. Multiple simultaneous engine releases need versioned workers or a proven migration path.

### When to add Neon

The first concrete reason is transactional admission across lobbies and simultaneous invitations. Start with a
pooled TLS connection from the one Fly app to a nearby Neon project. Restrict the runtime role to application
tables and keep migrations separate. A possible minimum schema follows.

| Table | Key and invariant |
|---|---|
| project | unique slug, repository identity, approved release for new rooms |
| release | project and digest, immutable commit, engine digest and manifest |
| principal | issuer and subject unique, expiring guest or named account |
| room | id, release, sponsor, seat limit, closing time, status |
| seat | room and principal unique, role and allowed actors, expiry and revocation |
| invitation | hash of single-use invite, room, allowed role, expiry and claim |
| admission | sponsor, room and request key unique, reserved time and actual time |

Claim the invitation, lock the room, check sponsor entitlement and capacity and insert a seat in one transaction.
Race two claims for the last seat in a local PostgreSQL test. Keep world saves and receipts on the volume behind
one writer. Reconcile interrupted admissions from the committed session file. Never split an action across two
independent stores. If admission is unavailable, fail closed on new rooms. Preserve existing saves.

Before pricing, measure cost per occupied room-hour including idle CPU, peak memory, backups, egress, reports of
abuse and any hosted inference. A dollar subscription has to cover fees and those costs at actual usage. Test
one sponsor, two invited guests, a ninety-minute reservation and a saved ending. Rejoin the same room before
starting another. Allow an assisted human DM to review bot proposals. Keep provider credentials in the user's
agent. Public queues need consent, expiry, kick, block, report and a maximum wait before they can open.

### Make the DM's decisions interesting

The next unit of authorship is a situation with opposed aims, people able to act, evidence, an approaching change
and several ways out. Offer **draw**, **keep**, **redraw an unlocked field**, **check reachability**, **install**
and **see what changed**. Key draws by stable field and draw count. Pin the kept values and provenance before
play. The Merrow proof offers a seeded preview, two overrides and installation. It has no arbitrary live edits.

Next give a DM a permitted NPC's own choices, motives, loyalties and refusals. An order can be refused. Record
the order separately from the act taken in response. Test the carter hiring the workers while the company is
elsewhere and a companion investigating while the keeper is delayed. Bring focus and contemplation to the common
menu. Let a wish borrow an already governed effect first. Any broader Mercy proposal needs bounded evaluation,
a social and physical eligibility check, visible stakes, a closed effect vocabulary, normal costs and one atomic
commit. An NPC's unwillingness is evidence about the situation. Keep it in the game.
