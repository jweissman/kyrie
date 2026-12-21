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

## The warm floor, split

In one process, after three fragments started (medians of ten or twenty):

| Part | Warm ms |
|---|---|
| a fragment's start whole (`Tiny.start`, `horizon: []`) | 45 |
| of it, the session's start (`PlaySession.start`): installing 31 (its grammar match 13.6, the creatures 4.4, joined 1.4, settle 1.2) | 25–46 |
| Kyr's grammar alone (`ModuleParser.parse`): a two-line fragment; forty places | 1.5–2.3; 20 (about 0.5 a declaration; 12 cold) |
| the engine's act (a wait, `PlaySession.perform`) | 2.9 |
| what the company perceives and the screen built after it | 5.1 |
| `Tiny.play` whole (its label found, the act, the screen, the leaf, the page) | 16.7 |

So **the engine's act is already milliseconds**. A step through the test harness costs about six times the act,
almost all of it the participant-facing projection the spec usually never reads (r4 §7: headless execution should
not construct what no one reads). And a world's start is the install, not the grammar alone.

## What follows (OR-8706's order)

1. **The floor of a warm fragment**: a step that asks no page builds none (a Tiny step's projection made lazy: about
   17 ms to about 3), and the install's 31 ms read stage by stage (its grammar match, the creatures). This is where
   the owner's milliseconds are, and it is OR-8695's same seam: the projection acquired when it is asked for.
2. **test/small's 163 world and corpus files** (27% of its time): each moved to the lowest tier that proves its claim,
   or out to the nightly, by the acceptance ladder; the tiers held by a ratchet on test/small's wall time and on its
   world-starting files.
3. **A gate between check:fast and test:small** that plays is not cheap yet: the horizon tier's 293 files in one warm
   process took 156 s (765 tests, about 0.2 s a test; 216 s wall with the start), each spec starting several
   fragments and playing several acts at the warm floor above. So the floor (1) comes first: at a few milliseconds a
   world and an act the same tier is seconds, and it becomes the quick gate that plays.
4. **The warm process** (OR-8705): pays the cold half-second once for every check an author asks, once its reset and
   invalidation are answered; kyr-rules (OR-8704) and the packages (OR-8703) make the cheap tiers larger.

## Tried and taken back: the page built only when read (18 December)

Tiny's page made lazy after a played step (built when a spec reads `screen` or `leaf`). test:small, eager and lazy
interleaved on the same tree, two runs each: eager 213 and 289 s, lazy 335 and 267 s, so no gain shows through the
machine's noise, and five specs fail lazy (one read the fight's standing, which the scene's drawing foresees,
DangerSense; the others not named by the run). Taken back. The 17 ms against 3 is real for a step a spec does not
read, but test/small's specs mostly read the page they play; the floor to cut is in the engine's projection itself
(OR-8695, OR-8596), not in when the harness asks for it.


## The layers measured apart (r4 §11; s0's golden walk at its start: 11,893 entities, 1,339 rules, 14 acts on offer)

| Layer | Cost |
|---|---|
| a fact asked (`world.test`) | 0.39 µs |
| a relation read whole (`world.related`) | 0.05 µs |
| a warm transaction: one fact asserted (`world.apply`) | 5.2 µs |
| the legal actions, the screen, what is perceived, each kept | 2–4 µs |
| **after one fact nothing on offer reads is changed:** the legal actions | 1.7 ms |
| … what the company perceives | 3.1 ms |
| … the screen | 8.8 ms |

The kernel is already at r4 §11's microsecond scale: a query and a warm transaction cost microseconds in a world of
twelve thousand entities. What costs milliseconds is recomputation that follows no dependency: every reading is kept
by the world's identity (CampaignReading), so any change, however unrelated, makes the legal actions, perceiving and
the screen be worked out whole again. That is exactly OR-8596's case (dependency nodes): a reading that knows what it
read is kept across a change to anything else, and the unrelated change above would cost microseconds. It is also why
a still turn costs about 90 ms locally when its own act costs a few: the turn's change invalidates everything.

### Corrected the same night (19 December, the dependency-nodes builder's bench, nodes-1219: scripts/performance/unrelated-change.ts)

The "unrelated" fact above was not unrelated: `knows(party, region__bench_fact)` is read by the legal actions (a schema
lists the company's knowledge, kept as `knows(party, ·)`) and by perceiving (CompanyKnowledge), so its milliseconds
were honest recomputation, not stale invalidation. A fact no layer reads, `knows(region__nobody, …)`, with the legal
actions kept by what they read (a 20-line prototype behind an oracle): the legal actions 1.1 → 0.08 ms, the rows 2.2 →
0.11, perceiving 4.6 → 2.0, the screen 14 → 8.8. **But on the golden walk a whole kept reading held across 0 of 51 still
turns**: every turn writes what the readings read (`at`, the clock's `untilDark` and `watch`, knowledge, `willing`,
`state`), and the still turn did not move (interleaved on/off/on/off: 94.7, 92.0, 92.1, 97.2 ms). So the dependency
nodes that pay are finer than a whole reading: perceiving kept part by part, the clock read apart from what it does not
change; the legal actions woken by the change's delta and binding, not by any write to a relation they read. The
still turn's cost is not a cache missed; it is work done whole that only parts of needed doing.


## test/small read by file, warm (19 December)

One process over test/small's 964 files with a JUnit report (scripts/test-small.sh's list, `--no-isolate`, 439 s on a
loaded machine; the gate's three shards take about 130 s): 379 s of tests, warm about 0.3 of their kept (cold, alone)
times in every tenth of the alphabet but one. In that tenth two files took 20 s each where alone they take 1.6 s
(test/small/succession-witnesses) and 0.8 s (test/small/scene-raise-ids, untimed until now): both lower every
province's scene scripts (693 scripts, 4.6 MB; 7.4 s cold, 0.14 s kept by KeptLowerings and the parse store). Run
after the specs that change the parse store (ParseCache.store), they are fast, so the cause is something else earlier
in the process, not yet found; it is 11% of the one-process run and the next thing OR-8706 measures, by halving the
files before them.

Halved on 19 December, in a fresh worktree at main: succession-witnesses alone 18.1 s; after all 848 files before it
in one process 0.56 s; after either half of them 0.56 and 0.34 s; alone again, warm, 1.1 s. Nothing earlier in the
process slows it: the 20 s is the cold lowering of the corpus's scene scripts, paid by whichever spec lowers them first
in a tree whose parse store has none for the language's present version (the store is kept by version, so every change
to packages/kyr-lang/src leaves the lowerings cold). The seed a new worktree is given (scripts/machine/cache-seed.sh)
had been kept after check:fast alone, which lowers no scene, so it never held them; the gate now keeps it after
test:small as well.
