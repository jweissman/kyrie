# Commanded as the public lifecycle, browser first (OR-9503)

The second architecture review (asks/2026-12-21-dialogue-and-review2.md) asks that one call be the way every client
performs an act and reads what follows: `PlaySession.command(given)` returning a `Commanded` (the event, its receipt,
its step in the transcript, and the projection after it, worked out once: OR-8695, OR-8696), whose projection is sealed
(OR-9504, test/small/commanded.test.ts). This note lists how each client performs an act and reads its frame today,
and the order for moving the page's engine onto `command()` with one projection for every client. Researched on
typed-1221 against main at 5ee8ac435.

## How each client acts and reads the frame today

| client | an act | a journey | focus, aims, take-up | the frame read after |
|---|---|---|---|---|
| page (web/engine/engine-host.ts) | `act` → `session.perform(command, controller, CommandCoordinator.given(...))` (the row's grounded act sent with its id); since this branch `session.enact(...)`, the transaction's own Commanded kept | `travel` request → `Travel.go({ perform: host.leg })` → `act(..., { way })` → `session.perform(command, controller, wayId)` (a string id: no repeat guard, no talk follow-on); legs told by receipt (LegTold) or framed (`settled`) | `follow:` and focus commands → `session.perform(command)` (engine-host.ts:209, EngineAside.again → engine-aside.ts:25) | `settled` → `ScreenModel.build(campaign)` (the revision's reading of `PlayerFrame.of`) → `frame()`: `ScreenViews.paged`, `Itineraries.framed`, the leaf (`Narrator.leaf`), combat, atmosphere, chronicle, transcript |
| runner (src/cli/runner.ts) | `lead` → `session.leg(act, controller, grounded)` | `session.leg('travel:…')` → `Travel.go({ perform: session.travelled })` → `perform(command, controller, id)` | `session.leg('follow:…')`, `focus:` via the session | `standing`: `PlayerFrame.of` + `ScreenModel.build`; `Narrator.leaf` |
| terminal (src/cli/terminal.ts) | `session.leg(choice.id[, fight])` | as the runner, through `leg` | through `leg` | `PlayerFrame.of` + `ScreenModel.build` |
| serve (src/cli/serve.ts), autoplay (run, tour, shrink, guidance) | `session.leg(id[, controller])` | through `leg` | through `leg` | `PlayerFrame.of` |
| playtext (src/cli/playtext.ts) | `s.perform(id)` | none | none | `PlayerFrame.of` |
| specs (test/small/commanded, command-as-act) | `session.command({ key, act })` | none | none | `Commanded.projection()` |

Every client already reads one projection: `PlayerFrame.of(campaign)` is memoised per player revision, and
`ScreenModel.build` is that revision's reading of it, so `Commanded.projection()` and what any client builds after the
act are the same object. What differs is the way in: three entry points (`perform`, `leg`, `command`) and the page's
host calling `perform` directly.

## What stands between the page and `command()`

1. **Crossing.** `command()` goes through `leg`, which wraps any act that goes somewhere in
   `campaign.crossing.travelling(to, …)`: the act may then cross into another hex (Crossing.bound lets a leg's own
   destination through). The page calls `perform` directly, so a page act that would cross is refused, as the map
   ruling says (a way to another hex only on the map). Moving the page onto `command()` as it stands would loosen the
   page's boundary. Today nothing that crosses is offered (CampaignGrounding.offered), so the runner and the page agree
   in play, but the difference is latent. `Given` should say how the act is carried (`ExecutionContext.movement`:
   `local` for a row, `map-travel` for a journey's leg, with its destination), and `command()` confers a crossing only
   on a leg.
2. **A journey's leg.** The page and the runner send a leg as a string id (`Known` as a string), which skips the
   repeat guard (`repeats.answered`) and the talk follow-on (`attending.then`). `command()` always sends `{ act }`.
   `Given` needs the leg's kind as well (the same field as 1).
3. **Follow, focus and take-up.** These are the session's commands, not world acts, but each keeps its own step and
   receipt (PlaySession.aside, follow, focusing, takingUp), so a Commanded for one is whole as `command()` builds it
   (the last receipt and step are its own). The page sends them by `perform` (engine-host.ts:209, engine-aside.ts:25);
   moving them is mechanical.
4. **The talk follow-on.** `perform` may do two commands for one press (a row titled by a word within someone's talk:
   the talk opened, then the word said). The Commanded is the second command's. The page reads the second only, as
   before; a client that wants both needs `Commanded.before`, or two Commandeds.
5. **What the page builds beyond the projection.** The host's frame is the projection plus the page's own readings:
   the leaf, the glance held, combat, atmosphere and the transcript. These are client readings of one projection, not
   a second projection. They stay the host's, read from `Commanded.projection()` once the screen can be built from a
   given frame (`ScreenModel.build(campaign)` reads `PlayerFrame.of` itself today).

## The order

1. **The page holds the transaction's own Commanded** (this branch): `PlaySession.enact` returns the Commanded that
   `CommandCoordinator.transact` made, where `perform` threw it away; `perform` is `enact(...).result`. The page's `act`
   calls `enact` and keeps the Commanded (`EngineHost.commanded`, taken back whole with the act by ActWhole). A
   session command (follow, focus, take-up) is returned with its own receipt and step. There is no change in
   behaviour: the same `performing` path, the same records. Proved by test/small/page-commanded: the
   host's Commanded carries the session's last receipt and step, and its projection is the frame the page's screen is
   built from.
2. **`Given` carries the movement:** `{ key, act?, leg?: { to } }`. `command()` confers a crossing only on a `leg`,
   and a leg skips the repeat guard and the talk follow-on as a string id does now. `leg()` and `perform()` are then
   `command()` with a given, and the runner, terminal, serve and autoplay move onto it with no change to their
   records. Oracles: test/travel-conformance, test/client-parity, and the golden walk's transcript digest
   (warrior-lines and its steps' digests), each unchanged.
3. **The page's journey legs** go through `command({ key, act, leg })` (`host.leg` → `act`), and `follow:` and focus
   commands through `command({ key })`.
4. **The screen from the Commanded:** `ScreenModel.of(frame: PlayerFrame)`, and the host's `settled` built from
   `commanded.projection()`. Every client's screen is then the Commanded's, not a second call to `PlayerFrame.of`. One
   projection is held by identity: the client-parity specs read `Commanded.projection()` in each client.
5. **`perform` and `leg` retired** from the session's public surface (left private, or deleted), with a lint or a spec
   that no client calls them.

Each step keeps the golden walk's record (its commands and kept digests) unchanged, and the client-parity and
travel-conformance specs green. Each is small enough to land on its own.

## Done (commanded-1224, 24 December: OR-9503 closed)

Four steps, each its own commit, following the owner's architecture review of 24 December
(asks/2026-12-24-arch-review.md §1):

1. **Given carries the movement** (`Movement`: `'local'`, the default, an act of the scene, which crosses into no
   other hex; `{ leg: to }`, a journey's leg, the one act that may, toward its end alone; `'kept'`, a step played as it
   was played, for the kept transcripts and the scripted players). `command()` reads what was perceived before the
   act (a glimpse for a leg) and returns its telling with its projection (`CommandTelling`: before, after, moved, the
   feedback, the story's entry), worked out once and sealed together. `quiet` (told nothing, nothing read before) and
   `unsealed` (read only before the next command, refused after) for the clients that tell nothing. The carrying
   itself is `CommandCarrier`'s. test/small/commanded-movement.
2. **The page's host on `command()`**: a row, a journey's leg (`Traveller.perform` now says where the leg goes), an
   aim followed and the focus's commands. Its story's entry, feedback, movement and before and after are the
   Commanded's telling's; its screen is `ScreenModel.of(session.framed(commanded))`, the command's own projection
   while it is the session's last and the campaign stands as it left it (`PlayerFrame.current`). `enact` gone;
   `PlayTranscript` moved into src/session. test/small/page-commanded, test/small/fault-boundary.
3. **The other clients**: the terminal (its books and place), the runner, serve, playtext, the automated players and
   the scripted journey (whose pages are told from the command's telling, owed until read as before).
4. **`perform` and `leg` off the public surface**: perform the session's own, leg and enact gone; the specs and the
   scripts step through test/support/played (rewritten by the type checker's reading of each call: 964 in the specs,
   18 in the scripts). test/small/one-lifecycle holds that no client calls a legacy way in, nor rebuilds the feedback,
   the perception or the story's entry from the campaign.

What point 5 above called the host's own readings stay the host's: the leaf, the glance held, the fight's frames
(built from the campaign while a command is under way, which has no Commanded yet), the atmosphere and the leg told by
its receipt (LegTold). Left, as rows of their own: the automated clients' `'kept'` movement (OR-9750) and the
instruments that hook the session's own perform (OR-9751).
