# The frame's parts, read for what repeats turn to turn (19 December, OR-8596)

The question before building incremental presentation: of the frame's work on a turn, how much gives the same output
as the turn before, so that a part kept by its true inputs, however finely keyed, could skip it? Measured over the
golden walk (58 turns), each static method of src/presentation and src/ui wrapped, its time (inclusive, the hashing
of what it calls taken out) and a hash of its output kept; a call is "the same" where the turn before made a call of
that method with the same output. The ceiling is read from each turn's call tree: a call the same is skipped whole,
else its calls are read. A first pass wrapping every method costs so much in its own wrapping (207 ms a turn against
about 80 unwrapped) that only its shape is read from it; the numbers below wrap the dozen largest candidates alone.

## What it found

| part | ms a turn | same as the turn before | ceiling, ms a turn |
|---|---|---|---|
| ScreenModel.built (the screen) | 29.4 | 0% | 0 |
| Narrator.leafed (the narrator's leaf) | 25.8 | 0% | 0 |
| Glance.of | 19.6 | 0% | 0 |
| ReckonedAhead.next (fights reckoned while the player reads) | 25.6 | 39% | 7.7 |
| ChoiceGrouping.place (each row grouped, 44 a turn) | 4.2 | 91% | 3.9 |
| ArrivalAttention.asks | 3.4 | 48% | 2.0 |
| AimAdvances.of | 2.7 | 80% | 1.9 |
| ChartModel.kept | 4.2 | 46% | 1.7 |
| SkillReading.read | 2.1 | 81% | 1.7 |
| Compass.out, Itineraries.shown, AimAside.reading, Succession.next, Fold.paid | 11.3 together | 50–88% | 3.2 together |

1. **The whole parts never repeat.** The screen, the leaf and the glance differ every turn (the clock, the place, what
   was told), so keeping any of them whole holds nothing, as nodes-1219 found of whole readings.
2. **What repeats is small and spread.** On the act's path (the fights reckoned ahead are off it: Runner.idle, the
   page's DangerAhead), a perfect key on every candidate could skip about 14 ms a turn of the 55 or so the screen
   and the leaf cost: a quarter, over ten nodes, none above 4 ms. (PlayerView.kept reads 7.8 ms "the same", but it is
   the revision's memo returned, its time the revision's making: not a part.)
3. **Most of the frame's time is work whose output really changes.** Of the screen's 29 ms and the leaf's 26, the
   parts that repeat are a few ms; the rest is computed afresh because what it says moved.

## What follows for OR-8596

- Memoized nodes are worth building only where they are cheap and safe: ChoiceGrouping.place (91% the same, keyed by
  the row and the grouping's context), AimAdvances.of, SkillReading.read and Succession.next (80–88%): about 8 ms a
  turn together, each held by an oracle of the frame built whole.
- They will not reach the still turn's budget (30 ms) alone. The larger lever is making the work that changes cheaper:
  a self-time profile of ScreenModel.built and Narrator.leafed on still and moving turns, and the join-level delta for
  the legal actions (nodes-1219's 541 still regroundings to the same operators).
- The fights reckoned ahead (26 ms a turn on the walk, 39% the same) are already off the act's path; kept by their
  fights' inputs they would free the reader's time, not the act's.

## Where the work that changes goes (a CPU profile of the golden walk, unwrapped)

Self time under the screen (2.2 s over the walk) and the leaf (1.9 s) is flat: no function above 5%, the most of it
the engine's own passes (filter, map, Set, a stringify). Attributed to the nearest file of the project's own code:

| | the screen | the leaf |
|---|---|---|
| the world's queries (kyr-lang world.ts, world-reads.ts) | 15% | 11% |
| AimAdvances (worked out under both, 80% the same) | 5% | 5% |
| portraits chosen (paintings/likeness.ts, sittings.ts) | 7% | |
| fights simulated in the frame (battle.ts) | 3% | 3% |
| KnownWays, Promotion, CompanyRecall, CompanySenses, CompanyBed | | 15% together |

So the moves in order of what they would pay: AimAdvances worked out once a turn and kept by its inputs (both halves,
about 10%); the world's query layer made cheaper for every reader (about 13% of both); the portraits kept by who is
present and where; the fights in the frame keyed by their sides (FightHelp, DangerSense.reckon). None is a hot spot:
the turn's cost is many small passes, which a shared reading per turn (one pass where five read the same) lowers more
than any one memo.

## The first node tried, and taken back

AimAdvances.of kept for the revision by the aim and the rows asked of (CampaignReading.derived), the cheapest of the
nodes above: the gold and the record byte for byte the same (398 glances over five page-lead walks; every command's
record over the golden walk and the lazy placements' walks), and the screen and the leaf timed before and after,
twice each, interleaved: 29.3/25.7 and 28.6/24.3 ms on main, 29.2/26.7 and 28.0/23.9 with the node, within the
runs' own spread. Its ceiling was 2 ms a turn and part of its work was kept already (AimAdvances.wanted); not kept.
So a node pays only where its ceiling is well above the turn's noise (about 1 ms here): none of the frame's parts is.

## The world's questions, counted (the query layer)

A command on the golden walk asks the world about 12,000 questions (test, related, one, measure, outermost), about
24 ms in all, some 2 µs each; 56% repeat one asked already of the same world (a world is never changed once made:
World.apply forks). A cache in the world tried (World.test kept for a finished world by the predicate and its
bindings, its reads noted again on a hit; the gold and the record byte for byte the same) and taken back: it caught 480
questions a turn of 6,500 (the repeats are the same question built anew each time it is asked, ModuleWriter.call per
ask, so the predicate is a new object), a miss cost 5 µs for the reads taken with it, and the still turn did not move.
A key by the question's words would cost what the question does.

So the lever is fewer questions, at the callers that ask the most, each the same as the last turn mostly:

| asker | questions a turn | ms a turn |
|---|---|---|
| Outcome (what an act would teach, the world after it asked: outcome.ts:94) | 1,344 | 3.6 |
| ActionTime.passage (a way's minutes, two questions each) | 1,340 | 2.1 |
| Masked | 772 | 1.0 |
| Guarded, KnownCountry, Presence.at, Nearby.within | 1,600 together | 3.4 |
| the rules' holds and the schemas' asks (rule-holds, schema-asks, operators) | 770 | 3.2 |

ActionTime.passage kept for each world by the passage, measured: 711 asks a turn, 259 misses, 1.6-1.9 ms to 0.8-0.9.
Each such cut is about a millisecond; together they come to perhaps a tenth of the still turn. The still turn's budget
is not reached by caching anywhere in the frame or the world; what is left is fewer passes (one reading a turn where
several parts ask the same of the world) and the legal actions' join delta.

Method: the census script, kept beside this note's evidence in the lead's scratch (stable-parts.ts, ONLY= for a light
wrap); to be made an instrument (scripts/performance) if the first nodes are built.
