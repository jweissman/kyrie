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

1. The deep's winch is generated Kyr (src/world/deep/deep-mechanisms.ts, data/generation/deep/barrow.json):
   `Change free "Lever the jammed counterweight free" from seized to turning needing brawn or crowbar.`
2. Kyr's `needing a or b` lowers to one `needs(change, means)` fact per means. The generic change schema is grounded
   once for each means the company holds.
3. A warrior has brawn; a crowbar is a second means. So two operators were offered, with the same words and the
   same public id (`change(…_wheel_free)`): the means is a binding the label does not name.
4. `ActionPresentation.choices` required every public id to be distinct, and threw when two met.
5. The throw was in the presentation of the whole menu, so one bad row took every row with it. `PlayerView.choices`
   is read by the frame, the scene, the resolve of every command and the runner.
6. The page's host passed the exception to the page as it was (EngineWorker's `reply.error`), and the page showed
   its message in a toast.

The fix (e8a042ef9, `ActionPresentation.apart`, test/small/means-apart):
- the same words are the same act done by other means, offered once;
- other words that share an id are told apart by their bindings, and numbered if they still meet;
- collisions are counted (`ActionPresentation.collided`), never shown.

The prologue's wagoner (`data/origins/prologue.kyrt`, "Heave the wheel out with him … needing brawn or crowbar") had
the same shape at the first scene of a life. A smith's background gives a crowbar (data/catalog/backgrounds.json).
A smith warrior who took the prologue would have met the same throw on the road in. Eighty-eight `needing a or b`
lines are in data/ today.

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
acts told apart), with a scan for the shape: any act with a binding its words do not name.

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

1. **Never a raw error on the page** (PlayCensus, EngineHost, Terminal, Runner).
   - An exception from the engine that reaches a client's boundary is caught there. The act is refused, and it
     commits nothing: Campaign rolls a thrown command back (MT-24).
   - The frame stays as it was, with a quiet line from the engine: "That can't be done just now."
   - Each catch is counted for the census and /health.
   - The page shows no engine message outside a dev build.
   - Proved by test/small/never-thrown: an engine error thrown mid-act leaves a playable frame, through the host that
     the painted page and the Spectrum share, and through the terminal and the runner.
   - Under `bun test` the boundary rethrows (`PlayCensus.strict`), so a spec still fails on the throw itself. A spec
     that proves the boundary turns this off.
2. **The hard scan: no reachable act throws** (test/support/act-scan.ts; test/no-throw-s0, -s4, -s7 in CI's suite;
   test/small/act-scan for the fragment).
   - Each kept world is installed whole: s0 (the reference), s4 and s7 (the census seeds).
   - The company stands in every place, holding one of every item the world's `needs` name, with a warrior's
     brawn.
   - At each place the frame's acts are presented. Each distinct act is performed once, then undone.
   - It fails on any collision, any row pruned, and any throw in presenting or performing.
3. **The soft runtime prune** (PlayerView.list, ActionPresentation.choices).
   - Where presenting one offer throws, that offer alone is dropped. The rest are drawn, and the prune is counted.
   - Proved by test/small/soft-prune.
4. **Walkers that regress escapes** (test/escape-walks, CI's suite and the night's).
   - For each escape that `seek`s a condition in escapes.json, the walker makes that condition in a kept world:
     two means of one act held at its place, a host with two beds, a second band beside a first.
   - From there the gold-follower, the wanderer and the adversary play on.
   - It fails on any throw, any collision or prune, and any hard lock: nothing left to do, or the same lead taken
     round.
5. **/health on the deployed page** (web/reader/health-main.ts, out/site/health.html; pages.yml's smoke step).
   - The page loads the engine and plays a short seeded walk live in the browser.
   - It reports what is true of the deployed build: its sha and stamp, the start's time, a decision's time, and the
     census (collided, pruned, caught).
   - It is red on any census count or any error.
   - Pages' smoke step opens it after deploy, and the deploy's check fails on red. Nothing leaves the browser.

## What the guardrails cannot catch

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
