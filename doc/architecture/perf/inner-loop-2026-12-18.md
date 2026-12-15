# The inner loop, measured (18 December, OR-8706's first step)

The owner, 18 December (asks/2026-12-18-packages-and-inner-loop.md): "making sure the quick tests and fast gates
aren't just advertising … these need to be small number of milleseconds tests". Before anything is changed, what the
fast gates prove and cost. The lead's WSL machine with two helpers' runs beside it, so the wall times are high-side.

## What each gate costs and proves

| Gate | Wall | What it runs | What it proves |
|---|---|---|---|
| check:fast | about 20 s (its steps in parallel: typecheck 11, web 4.8, lint 19.6, ultrafast 11, haystack 1.2) | types, lint, 190 spec files | the code compiles and is styled; 190 specs that start no world and kept under 0.25 s |
| ultrafast alone | 5.7 s | 190 of 2,504 spec files (7.6%), 582 tests, `--no-isolate` | functions of the engine and fragments compiled; nothing played |
| test:small | 242 s, three shards of 200–231 s, 2.1 GB | 950 files | the push lane's behaviour: 404 start no world, 293 a fragment on a declared horizon, 72 the whole shared rules, 72 a world, 91 the corpus |
| the whole suite | 39,362 kept seconds | 2,504 files | 73% of its time is the 837 files that start the corpus; 21% the 472 that start a world |

So the gate run on every save (check:fast) plays nothing, and the first gate that plays anything takes four minutes.

## Where a spec's time goes

Kept times are a file's alone (cold): a spec that starts no world keeps 0.73 s on average in test/small and 2.0 s in
the whole suite, almost none of it the spec. Measured in one process (`Tiny.start` on a fragment of one place and one
person, four times; then one act):

| | Cold (first in a process) | Warm (again in the same process) |
|---|---|---|
| a fragment on a declared horizon (`horizon: []`) | 430 ms | 46–66 ms |
| a fragment on the whole shared rules | +194 ms | 83–118 ms |
| an act played in it (a wait) | | 26–38 ms |
| importing the engine's entries (campaign, session, Tiny) | 16–76 ms | |

The cold half-second is paid once a process; `--no-isolate` already pays it once a worker, which is why test/small's
950 files take 242 s and not 950 × their kept times. The warm floor, tens of milliseconds a world and an act, is the
work itself.

## What follows (OR-8706's order)

1. **The floor of a warm fragment** (46 ms a world, about 30 an act): profiled as the still turn was, its parts
   counted; the owner's milliseconds are reached here or not at all. The still turn's finding (the screen, the leaf
   and perceiving, each worked out once, whole) is likely the act's floor too; a spec that asks no screen should
   build none.
2. **test/small's 163 world and corpus files** (27% of its time): each moved to the lowest tier that proves its claim,
   or out to the nightly, by the acceptance ladder; the tiers held by a ratchet on test/small's wall time and on its
   world-starting files.
3. **A gate between check:fast and test:small** that plays is not cheap yet: the horizon tier's 293 files in one warm
   process took 156 s (765 tests, about 0.2 s a test; 216 s wall with the start), each spec starting several
   fragments and playing several acts at the warm floor above. So the floor (1) comes first: at a few milliseconds a
   world and an act the same tier is seconds, and it becomes the quick gate that plays.
4. **The warm process** (OR-8705): pays the cold half-second once for every check an author asks, once its reset and
   invalidation are answered; kyr-rules (OR-8704) and the packages (OR-8703) make the cheap tiers larger.
