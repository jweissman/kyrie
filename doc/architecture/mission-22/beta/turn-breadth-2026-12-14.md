# Why a decision is not microseconds: a turn's breadth, measured (14 December)

*The owner, 14 December: "I don't get why decisions aren't microseconds for this engine." The lead's measurements of
that afternoon, on main, the golden walk's 50 still turns (scripts/performance/still-turns.ts, one walk).*

## The transition is already microseconds

The quality gate's `move` (the company departed and arrived, the warm world) reads **22.6 µs**. The world's own change
of state is not the cost.

## Where a still turn's ~90 ms goes

A CPU profile, its samples counted only inside the 50 turns' windows (a marker spin aligning the profile's clock with
the walk's, as scripts/performance/leg-profile.ts does), each sample charged to the deepest frame of our own source:

- **The turn touches 376 of our source files** (counted within the turns' windows: 663 had been the whole profile's,
  the start among it): about 218 of the screen's (presentation 164, ui 20, frame 16, cli 10, narrative 8), 69 of the
  runtime's, 40 of the language's. The costliest single function is 1.9 ms of a 93 ms turn (query solving,
  `World.solve`). There is no hotspot: the cost is breadth.
- By path, per turn: the runner's `saying`, the frame the page is given, about 53 ms (a third of it the screen's
  reading of the world: CampaignReading, WorldReads, KeptReading); the act itself (`perform` → `campaign.complete`)
  about 15 ms (the watch loop 8, the rules 4.7); the legal actions (`CampaignGrounding.offered`) about 7.5 ms; route
  planning (chart model, itinerary) about 5 ms.

## The kept readings are honest

KeptReading keeps a reading with what it read, by name and by the keys it picked. Probed over the same walk (a
temporary count in `KeptReading.holds`, not kept):

- **14,185 readings checked in 50 turns, about 280 a turn; 9,640 held, 4,545 missed (32%).**
- Every miss was a picked read whose picked key had really changed; none read a relation whole.
- **77% of the misses were of `at`, and 3,010 of those were `at(party, …)`: the company itself moved.** The rest of
  `at`: others' presence at particular places (the green, the adit's rooms, the taproom). Then the company's own
  state: `ownedItem` 664, `able` 616, `capable` 416, `memberOf` 413.
- The clock invalidates almost nothing (`watch` 68, `hour` 9).

So the cache is not failing: a step into another room really does change what the company sees. The waste is that a
turn works out every view the page might draw, and checks some 280 readings, whatever the page draws.

## What follows

1. **The decision measured apart from the screen.** The engine's decision is the act, its consequences and the legal
   actions after it; the page's views are presentation. The quality gate's `decision` today counts both (its receipts:
   project, glance and narrate are the frame's). A decision kernel measure, the act and the legal actions alone, is
   the honest target for microseconds.
2. **The page's views worked out when drawn**, not every view every turn: a view the page does not draw this turn is
   not read.
3. **Then the engine's own breadth:** the watch loop and the rules woken by what changed (due time, read sets), and the
   legal actions kept by the guards' read sets (the delta evaluator of 4 December, delta-evaluator-2026-12-04.md).

The owner, after reading it: "maybe inversion-of-control could help; ie a high-level framework for constructing the
ply flow? … can we please do less than 600 things a turn" (asks/2026-12-14-less-a-turn.md): the ply driven by one
framework, the page's views registered with what they read and worked out only when drawn; and the readings a turn
asks for held as a count that only falls.

Row: OR-8587.
