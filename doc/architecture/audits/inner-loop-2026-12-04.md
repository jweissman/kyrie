# The inner loop and CI's wall time, audited (4 December)

OR-7494, P1 (doc/features/VI-platform/startup.feature). The owner, 4 December: "CI wall times are creeping up again.
I wonder if we're hitting something quadratic with loading the campaigns; but also why so many tests would need the
full power of the campaign … the pure headless interpreter should start in microseconds, and the headless campaign
in millis."

**Finding.** Nothing quadratic. The creep was the push lane's: 744 spec files had no time kept in
test/timings.json, and a file with no time is put on the push lane whatever it costs (scripts/test-lane.ts). 87 of
them took over the lane's ten seconds, one nearly seven minutes. The push lane, which keeps 20 CI-minutes by its
kept times, was measured at 85 in main's run of 3 December. Two shards of eight ran seven minutes while the rest ran
two.

**Remedy.** The times were kept from that run (`bun scripts/timings-from-ci.ts 47226956519`), and a ratchet now holds
the untimed few (test/small/untimed-held). Ten world-starting specs moved to fragments and to the language's
package. Three measured ratchets were added: the interpreter's start, a tiny campaign's start, and the count of
specs that start a whole world.

## 1. CI's wall time, main's push runs (gh run list, CI workflow, successful pushes)

| day | runs | median min | max min |
|---|---|---|---|
| 19 Nov | 13 | 7.0 | 9.7 |
| 20 Nov | 24 | 6.0 | 9.5 |
| 21 Nov | 22 | 7.7 | 10.0 |
| 23 Nov | 20 | 8.8 | 11.0 |
| 24 Nov | 17 | 10.1 | 12.3 |
| 25 Nov | 34 | 6.2 | 15.7 |
| 26 Nov | 62 | 5.2 | 7.0 |
| 27 Nov | 42 | 5.2 | 8.8 |
| 28 Nov | 57 | 7.0 | 14.8 |
| 29 Nov | 58 | 7.5 | 32.2 |
| 30 Nov | 15 | 8.3 | 11.0 |
| 1 Dec | 55 | 8.7 | 12.1 |
| 2 Dec | 54 | 7.2 | 18.9 |
| 3 Dec | 39 | 7.6 | 13.3 |

The push lane was cut on 24–26 November (the ten-second rule), which brought the median to 5.2 minutes. It crept
back to 7.5–8.7 as new specs, none of them timed, joined the push lane.

The jobs of one run (47226956519, 3 December, 8.1 min) were: suite 3/8 7.5 min and suite 4/8 7.1 min, while the
other six shards took 1.9–4.2. Player contracts took 3.2, lint and types 2.3, the page boots 1.6 and the images 1.3.
The suite's two long shards are the run's wall time. Within shard 4, its "Run tests" step took 401 s for 189 files.
One file alone took 399 s (test/no-lead-round, untimed).

### The push lane, before and after (measured in run 47226956519, summed over every case of every file)

| | files | CI-seconds measured | kept CI-minutes (test-lane --sum) |
|---|---|---|---|
| before | 1,529 | 5,112 (85 min) | 20 (the 744 untimed counted as nothing) |
| after the times were kept | 1,427 of the run's files still in it | 2,349 (39 min) | 40 |

The push lane is 54% cheaper by the run's own measure. Its 101 slow files go to the night's and the branch's suite.
The shards balance again, since every file has a time.

## 2. Is load superlinear?

Measured on the owner's machine through scripts/machine/heavy.sh:

- **The same start repeated in one process** (LoadScales `full`, an s0 life drawn whole, 8 times): 4.6, 3.5, 4.6,
  3.6, 3.4, 3.4, 3.3 and 3.4 s, with the heap after GC at 199–225 MB and flat. There is no leak and no growing
  cache.
- **A tiny world repeated 30 times:** 71–82 ms each, with the heap at 37–42 MB. Flat.
- **Install cost by order** (42 modules of a full start, timed one by one, in two runs): the quarters' means were
  41/22/18/24 ms and 35/24/26/24 ms. A late module costs what an early one does, so installs are not quadratic.
  The large ones are the region (213–237 ms), the region's company (117–130 ms) and the circus (85–110 ms).
- **Where a full start's 3.4 s (warm, again in a process) goes:** the world composed 1.0 s, installs 1.0 s, the
  campaign's other work 1.0 s, the screen 0.27 s and creatures 0.15 s. Cold, in a fresh process, it takes 12.2 s, of
  which the parse is 3.7 s; warm from the parse store it takes 4.8 s.
- **Per-file cost of a spec that starts a world:** 4.8 s warm and 12 s cold for the start alone, before its first
  act. A file of five cases that each start one pays 17–24 s. That is why 721 such files are the suite's bulk.

The scales (scripts/load-costs.ts):

| scale | cold | warm (parse store) | again in a process |
|---|---|---|---|
| kernel (parse the kernel) | 22 ms | 18 ms | 2 ms |
| rules (the shared rules parsed) | 490 ms | 551 ms | 23 ms |
| tiny (one module on the shared rules) | 954 ms | 605 ms | 112 ms |
| scenario | 2,301 ms | 950 ms | 138 ms |
| full (s0, drawn whole) | 12,181 ms | 4,803 ms | 3,463 ms |

One oddity is noted for its own row: `rules` warm parses its 25 files afresh (parse match 25) where `tiny` warm
reads them from the store. Not chased here.

**The interpreter itself** (new, packages/kyr-lang/test/interpreter-start): a world begun from a parsed module
takes about 4–5 µs, and a small module parsed takes about 0.4–0.6 ms (the grammar's first load is 9 ms). **A tiny
campaign** (test/small/tiny-costs) takes about 25 ms on the kernel horizon and about 60–70 ms on the whole of the
shared rules, again in a process. A process's first start costs 450 ms on the kernel horizon, for its imports and
the parse store.

## 3. The top 20 spec files by CI time (run 47226956519, all of them untimed until today, now off the push lane)

| s | file | what it starts | what it proves | needs |
|---|---|---|---|---|
| 399 | test/no-lead-round | eight drawn countries, an honest player each | the page's lead is never led round | a world: a census over whole walks; night |
| 191 | test/rule-wakes-watches | the golden walk ×3 | woken rules equal a fresh pass | a world as oracle; its fragment is test/small/rule-wakes |
| 153 | test/mark-truth-walk | iscoed, golden walk | marks keep their witness over a walk | a world census; rules in test/small/aspect-truth |
| 79 | test/first-questions | the first town, drawn | the first questions offered | a world for the census; test/small/first-questions holds the rule |
| 76 | test/one-menu-census | census walks | one menu, four promoted | a world census |
| 67 | test/secure-entry | QuantityStaging, s0 | the first dungeon's entry is secure | world content (the reference game); stays |
| 60 | test/frozen-modules | a subprocess playing a frozen world | modules kept between campaigns stay frozen | a world; could take a two-module fixture |
| 60 | test/first-scene-aims | every origin on s0 | each origin's four acts | world content; stays |
| 54 | test/projection-equals-drawn | drawn countries | projection equals afresh | an oracle over a world; fragment test/small/projection-joined |
| 54 | test/long-count | Tallow's long campaign | the count's rolled habits | an adventure's content; to the adventure's specs |
| 50 | test/reach-shores | an adventure's reach | what a curious player reaches | adventure content |
| 43 | test/features/world/the-town-frame.pin | s0's first town | the town's frame | the reference game; stays |
| 37 | test/adventure-names | one world's adventures | each adventure named once | the world's composition; could read placements without play |
| 37 | test/cold-one-continuity | the household fixture | cold play 1's continuity | a fixture; split to Tiny case by case |
| 37 | test/gold-second-trip | s0, two trips | gold on a second trip | the reference loop; stays |
| 35 | test/focus-kept | drawn worlds | a conversation kept and replayed | a save of a talk: a Tiny talk would hold it |
| 34 | test/long-gnoll | Tallow's long campaign | the shelter's company | adventure content |
| 32 | test/long-basin | Tallow's long campaign | the hanging basin | adventure content |
| 32 | test/features/world/the-first-level-pays.pin | s0 | the first level pays | the reference game; stays |
| 31 | test/forecast-kinds | gauntlet bands | forecast held to how often won | fights only: a Tiny band per kind |

These twenty, with the 81 others over ten seconds, are now the night's and the branch's. What still costs the push
lane is the 103 files that start a whole world in under ten seconds each, about 580 kept CI-seconds.

## 4. Moved down (ten)

Each is a fragment proving the behaviour its whole-world spec proved, with the old file removed. Each was verified
by break-and-restore: the behaviour was broken in src, the spec run and seen to fail, and the break restored.

| was | now | world → fragment | broken by |
|---|---|---|---|
| test/weary-told (kite, ~10 s) | test/small/weary-told | a tower climbed, weary | weariness unmatched; weariness told before the rest |
| test/walk-minutes (kahitude, ~9 s) | test/small/walk-minutes | a five-room town, each way its minutes | every way ten minutes (the NM-09 bug) |
| test/owed-borne (a1, ~10 s) | test/small/owed-borne | the prologue's wagoner alone | Owed empty; owed's aspect not payoff |
| test/teaches-marked (kahitude, ~8 s) | test/small/teaches-marked | a merchant who sells and has heard | `teaches` never set; always set |
| test/around-town (kite, ~8.5 s) | test/small/around-town | shop, green, taproom | a step away offered; no walks about a town |
| test/at-hand-folds (a1, ~9 s) | test/small/at-hand-folds | a camp's rotted pack beside a torch | the pane not kept on the thing picked |
| test/iscoed-gate-told (iscoed, ~9.5 s) | packages/kyr-lang/test/failure-told-company | the sea-gate's two failures, pure Kyr | `Otherwise … when` ignored |
| test/way-goes-first (kite, ~9.4 s) | test/small/way-goes-first | the drowned cellar's drift, two in the company | "goes first" lost; one going only |
| test/coins-varied (kite, ~9.6 s) | test/small/coins-varied | DeepRooms.coins for one ruin's rooms | every room drawn by one key |
| test/whom-named (kite, ~9.4 s) | test/small/whom-named | a green, a store, a road out | stakes unranked; stake unmarked |

What a fragment no longer proves is the content the world wrote:
- iscoed's own two lines for the sea-gate;
- the prologue template's wagoner;
- that kite's ruins use DeepRooms for coin;
- that the merchant's shop is where the notice's job names him.

These are data, and Westernesse's own specs and the canary's walks cover them.

Each moved spec runs in 0.3–0.7 s alone, against 8–10 s on CI for the original. The world-starter count fell from
731 to 721.

## 5. Ratchets

- **packages/kyr-lang/test/interpreter-start:** a world begun from a parsed module, held under 50 µs (measured 4–5);
  a small module parsed, held under 5 ms (measured 0.4–0.6). Each is the median of five rounds.
- **test/small/tiny-costs:** a tiny campaign again in a process, held under 100 ms on the kernel (measured 25–27) and
  under 250 ms on the shared rules (measured 55–73). Each is the median of five after one.
- **test/small/world-starters:** the spec files that start a whole world, counted by scripts/world-starters.ts and
  held to fall (test/world-starters.json, 721).
  - A starter is a drawn country, an authored campaign of data/, a life begun through the page's engine, or the
    quantity gate's staging.
  - Its helpers are read by the methods called (`Glanced.country`, not `Glanced.of`).
  - It is a keyword reading, a floor and not a verdict. Fixture campaigns under test/fixtures and Laboratory are not
    counted as whole worlds.
- **test/small/untimed-held:** at most 120 specs outside test/small and the packages with no time kept (49 now). The
  744 untimed specs were the creep.

The slack on the timed ratchets is a loaded CI runner's. They are stated, and never to be widened to pass.

## 6. The plan to move the rest down

Moving the rest down is OR-7495, and keeping the times is OR-7496.

1. **Keep the times by the night** (OR-7496). The nightly run keeps the times of what it timed and had none, so the
   push lane never again takes a slow file for want of a time. This alone was the creep.
2. **The 103 world starters left on the push lane,** by kept time, each in one of three ways:
   - **Engine behaviour seen through a world:** the aims, the glance, the menu, the walk about a town, the talk's
     marks. These move to a Tiny fragment, as the ten above did. The aim-led ones (aim-successor, aims-apart,
     aim-strangers, aim-on-map, aim-inside-site) need a Tiny form of the town's notice and jobs; aim-inside-site was
     tried and needs study of how `glance.aimed` reads a site's outside on a room-level front.
   - **An adventure's content:** the long-*, reach-* and dorothea specs. These move to the adventure's own specs
     (scripts/test-adventures.sh shards them by adventure), so they run when that adventure changes.
   - **Pure language:** to packages/kyr-lang/test, as failure-told-company did.
3. **Run a package's specs only when it or its dependencies change.** packages/kyr-lang/test already runs with
   test/small. A path filter for a CI job of its own is the next step, after OR-7495 has moved enough into it.
4. **The census specs over whole walks** (no-lead-round, rule-wakes-watches, mark-truth-walk, one-menu-census) stay
   whole and stay at night. Each has a fragment in test/small for its rule.

## What could not be checked

- CI's own numbers after this change: the branch is not landed, and a push run will measure it.
- Whether the moved second-game-kinds isolation would fail under its real break. It was not moved: in a fragment, a
  shared kinds context did not fail it, so it stays whole.
- The flakiness of the timed ratchets on CI's runners, which a week of runs will show.

## What keeping the times showed (and was mended)

- **Two files of test/small run over ten seconds on CI:** theemptyseat-pressure (10.1 s) and corpus-aftercare
  (12 s). Both moved out to test/, by the rule, and now run in CI's suite and at night.
- **The world canary was over its budget** once three of its files had their times: 894 CPU-seconds against 720,
  and mark-truth-walk alone at 154 s against the 90 s a file may take. mark-truth-walk and first-questions left the
  canary for CI and the night, which brings it to about 660. Their rules are held in test/small (aspect-truth,
  first-questions). This is a trade-off for the lead: the canary is not widened.
- **test/small/spec-horizons rose 296 → 301.** Five of the moved specs are on their horizons.
