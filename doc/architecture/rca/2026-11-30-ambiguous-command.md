# RCA: "Ambiguous public command" at the portal stone (sev-0, 30 November)

The owner's play, 30 November, evening. A sev-0 and a hard lock: an engine error reached the page. Fixed at its
class on main by e8a042ef9 (sev0-1130). This RCA and its guardrails are guard-1130's. The escapes' history is
[escapes.json](escapes.json).

## What the player saw

In the barrow under the reference town (s0's `region__s1_ud`), at the back stone above the halls, a warrior who
carried a crowbar came to the portal stone's counterweight. The engine's error was thrown to the page:

> Ambiguous public command: an action label hides a parameter that distinguishes choices

The page could not draw the place. Every act there was refused with it, and there was no way on: a hard lock.
Nothing the player did could get the game back.

## The cause

What is known:

1. The deep's winch is generated Kyr (src/world/deep/deep-mechanisms.ts, data/generation/deep/mechanisms.kyrt), in
   the barrow's words (data/generation/deep/barrow.json):
   `Change free "Lever the jammed counterweight free" from seized to turning needing brawn or crowbar.`
2. Its act is `change_thing` (data/rules/passages.kyr), labelled `"{how}"`. Its public id is
   `change_thing(<how>)`: the thing, the states and anything that met the need are bindings its words do not name.
3. Two offers of that act reached the page with one public id. `ActionPresentation.choices` required every public id
   to be distinct, and threw when two met.
4. The throw was in presenting the whole menu, so one bad row took every row with it. `PlayerView.choices` is read by
   the frame, the scene, the resolve of every command and the runner.
5. The page's worker passed the exception to the page as it was (EngineWorker's `reply.error`), and the page showed
   its message in a toast.

The lead's reading was that `needing a or b` is grounded once for each means the company holds (sev0-1130's commit).
guard-1130 could not reproduce that on today's main:
- `change_thing` asks `equippedFor(actor, how)`, which is `needs(x, ?n) and meets(a, ?n)`: the means is an
  existential, not a binding, and the planner grounds the act once however many means are met.
- At s0's back stone (`region__s1_ud_barrow_back_stone`), a lit warrior holding a crowbar is offered one operator and
  one row.
- The fragment test/small/means-apart's first case passes on the code before the fix, as well as after it. Only its
  second case, a unit test of `apart`, fails without the fix.
- The hard scan (below) found no collision on s0, s4 or s7, with every place visited and every means held.

So the pair the owner met came from a state that none of these makes: their own seed, a companion, a second
mechanism on that link, or a path that grounds acts beside the menu (the Atlas's skill and coin readings ground
operators the company does not yet have). It is filed open as OR-4701, which asks for the owner's seed or the
oracle's report of that turn. The class fix holds whatever made the pair:
- `ActionPresentation.apart` (e8a042ef9, test/small/means-apart): acts of the same words are offered once, and other
  words that share an id are told apart by their bindings, then numbered if they still meet;
- the boundary and the soft prune below keep any throw like it from the page.

The prologue's wagoner (`data/origins/prologue.kyrt`, "Heave the wheel out with him … needing brawn or crowbar") has
the same shape at the first scene of a life, and a smith's background gives a crowbar (data/catalog/backgrounds.json).
Eighty-eight `needing a or b` lines are in data/ today.

## Why every rung missed it

The acceptance ladder (AGENTS.md) has five rungs. Each missed it for its own reason. In every case the condition was
a conjunction of state the rung does not make: two means of one act held at once, at the place of that act.

1. **Setting-independent contracts.** Nothing held the presentation's own invariant, that no two offered acts share
   a public id, as a contract over the lowering. The invariant was checked only by throwing at runtime. No fragment
   lowered `needing a or b` and held both means. The `needing` fragments (test/small/what-it-takes and others) give
   the company one means at a time.
2. **Seeded headless journeys.** The golden walk and the seeded walks play one warrior with the stock gear: no
   crowbar. The walks that go down the barrow (the second expedition, the tally board, gold-to-the-deep) take its
   ways by rope and by the stair. None of them held a crowbar at the back stone. The world gate's expeditions met
   the same class on 28 November (OR-1950) only because the deep happened to renew a band into an occupied room.
3. **Cheap automated players.** The gold-follower, wanderer and adversary pick among what the page offers. They do not
   buy tools they are not led to, and none was led to a crowbar. A walker that had met the throw would have stopped
   honestly: since OR-723 a throw is a walk's error, not its ending. But no walker reached the state.
4. **Blind cold play.** Cold agents play the first hour. The counterweight is two levels down, and the prologue's
   wagoner takes a smith only if the life rolls one. No cold round recorded a smith with the prologue.
5. **Human acceptance.** The owner found it, by playing deep with a warrior who had picked up a crowbar.

The deeper reason sat across the rungs. The engine's guard was a throw, and the clients had no boundary. A violated
presentation invariant was therefore a hard lock for the player, where it should have been one row lost and counted.
Nothing scanned the world's acts against the states they can be offered in; every rung sampled play.

## The two earlier escapes of the same class

Both were mended where they were found: a rule changed in data, never the presentation's throw. So the class came
back a third time.

- **OR-680 (25 November, cold plays 1 and 4; P0): two beds of one host.** An order's errand gave the reference
  shrine's keeper a free bed beside the pallet he lets. "Work for your keep" and "Sing for your supper" were offered
  once for each bed, with the same words. The runner died on the first act, and the page could not draw the shrine.
  Mended in data/rules/services.kyr: those acts are offered only for a bed that is let (test/small/two-beds).
- **OR-1950 (28 November, the world gate's expeditions; P1): a band drawn first.** The deep renewed its newcomers into
  s4's haulage beside the pump's dwellers. "Draw out what is in the haulage, and wait for it here" was offered once
  for each band. The five expeditions stopped at a page no player could go on from. Mended in inhabitants.kyr: the
  band there first comes first (test/small/drawn-first). Its sibling, two bands neither of them newcomers, was split
  as OR-1952.

The same message, three times, in five days. The fix after the second should have been the class (no throw, the
acts told apart), with a scan for the shape: any two offers of one public id.

## The other escapes

[escapes.json](escapes.json) lists every defect found in the register and in git history that reached a player, a
cold agent, a world gate or main as a thrown error or a hard lock. For each it gives the date, what happened, its
class and the spec that now holds it. The classes:
- **ambiguous-command:** the three above;
- **engine-throw:** a rule, a telling or a start that throws (OR-722, OR-772, OR-540, OR-2413, the fight reckoned
  after its frame);
- **protocol-throw:** a client's own sequencing (TB-13, the terminal's piped input);
- **instrument-blind:** the walkers took a throw for an ending (OR-723);
- **hard-lock:** the page could not be pressed, or the gold went round (BL-01, OR-2550, OR-417).

## The guardrails

Each holds the whole class, not this instance. Each is proved by its spec.

1. **Never a raw error on the page** (PlayCensus; EngineGuard, the host the page's worker runs; Terminal; Runner).
   - An exception from the engine in an act is caught at the client's boundary. The act is refused, and it commits
     nothing: Campaign rolls a thrown command back (MT-24).
   - The frame is built again from the world as it was, with a quiet line from the engine: "That can't be done just
     now." Where the frame itself cannot be built, the frame last told is told again with that line.
   - The host's own refusals (one command at a time, no game under way) stay the protocol's.
   - Each catch is counted for the census and /health.
   - The page shows no engine message outside a dev build or an author's address (`?campaign=`, `?world=`, `?dev`).
     The terminal says the refusal, and adds the error only under KYRIE_DEBUG.
   - Proved by test/small/never-thrown: an engine error thrown mid-act leaves a playable frame through the host that
     the painted page and the Spectrum share, and leaves the terminal and the runner playing on.
   - Under `bun test` the host and the runner rethrow (`PlayCensus.strict`), so a spec still fails on the throw
     itself. A spec that proves the boundary turns this off.
2. **The hard scan: no reachable act throws** (test/support/act-scan.ts; test/no-throw-s0, -s4 and -s7 in CI's suite
   and the night's; test/small/act-scan for the fragment).
   - Each kept world is installed whole: s0 (the reference), s4 and s7 (the census seeds).
   - A light is lit. The company, a warrior with brawn, holds one of every thing the world's `needs` and `needsInto`
     name, and stands in every place (889 on s0, 911 on s4).
   - At each place its rows are presented. Each distinct act is then performed once, from the first place it is
     offered, and undone, and the screen it leaves is presented (about 500 acts on each world).
   - It fails on any collision, any offer pruned, and any throw in presenting or performing.
   - s0, s4 and s7 read clean: two to three minutes each for s0 and s4 on this machine. s7 took some 25 minutes
     under a test:small beside it, its acts in the first town slow (two to three seconds each where s0's take a
     fifth of a second), which CI's shard will show.
3. **The soft runtime prune** (ActionPresentation.choices, PlayerView's rows).
   - Where presenting one offer throws, that offer alone is dropped. The rest are drawn, and the prune is counted.
   - Proved by test/small/soft-prune.
4. **Walkers that regress escapes** (test/support/escape-walks.ts; test/escape-walks, CI's suite and the night's).
   - For each escape that `seek`s a condition in escapes.json, the walker makes that condition in s0 and s4,
     installed whole:
     - two means of one act held at its place;
     - a host with a second bed given for nothing;
     - a second band moved in beside a first;
     - a life's start, its gold followed.
   - From each, the gold-follower, the wanderer and the adversary play twelve turns through the runner. Each walk is
     in a fresh copy of the life, opened from its checkpoint.
   - It fails on any throw, any collision or prune, and any hard lock: nothing left to do, or the gold's lead taken
     three times at one place.
   - A finding that is filed and open is held as known by its row (EscapeWalks.known), and every other fails. The
     first runs found two: OR-4702, the gold going round at a site's mouth (held as known), and OR-4703, a fallen small
     foe's bow that could not be taken (its gear id kept the composed kind's slash), mended with its class held by
     test/small/gear-ids.
5. **/health on the deployed page** (web/reader/health-main.ts → health.html beside the page; scripts/health-smoke.ts;
   pages.yml's smoke job).
   - The page loads the engine as the game does, begins a seeded life on s0 and plays six acts of it live.
   - It reports what is true of the deployed build:
     - the page's commit, and the engine's commit and stamp;
     - the time from the start to the first frame;
     - a decision's time (the median, the slowest);
     - the engine's census (collided, pruned, caught, and the last few caught).
   - It is red on any census count, any error, or nothing left to do.
   - Pages' smoke job opens it once the deploy is live, and fails the run on red. Nothing leaves the browser.

## What the guardrails cannot catch

- **This escape's own state.** The hard scan reads clean on s0, s4 and s7, and the walkers' "two means" condition
  meets no collision there. What made the owner's pair is not reproduced (OR-4701), so neither guardrail would have
  caught this instance on today's seeds. Only the boundary and the prune would have kept it from the page.

- **States the scan does not make.**
  - The scan holds every needed item and a warrior's capabilities, never another calling's: a means that only a
    mage or a thief has (climbing, stealth) is not held with a second.
  - It makes no time of day, no weather and no state of a story: a collision that needs a story advanced, or a band
    moved by the deep, is the walkers'.
  - Seeds other than s0, s4 and s7 are not scanned.
- **Acts performed once.** Each act is performed once, from the first place it is offered, and undone. A throw that
  only another place's state would make is missed. So is one that comes only after several acts (a sequence).
- **Lies and soft locks that do not throw.** An act whose row says one thing and does another; a fight with no useful
  move (OP-05); a way out that is offered and goes nowhere. These are the trust contracts' and the walkers' to find.
  The walkers' "no act left" and "the same lead round" are coarse.
- **The page's own failures.** A row that cannot be pressed, a hover that flickers, a frame that runs off the screen
  (BL-01, OR-2550). These are the browser specs'. /health plays the engine, not the page's gestures.
- **A throw after the act is committed.** The world has moved, so the caught frame "as it was" is stale; its acts may
  no longer be legal. That is a soft lock the census counts and /health shows, but does not mend.
- **The terminal's frame.** The terminal builds its own menu each turn outside an act. A throw there that the soft
  prune does not reach (the whole screen, not one row) still ends the terminal.
