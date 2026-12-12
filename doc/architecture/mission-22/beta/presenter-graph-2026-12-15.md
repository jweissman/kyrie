# The presenter graph: the spike, measured (15 December)

*OR-8596 (VI-platform/incremental), after the lead's take on the owner's CQS ask (asks/2026-12-14-cqs-switches.md),
the ply framework (ply-framework-2026-12-14.md) and the turn's breadth (turn-breadth-2026-12-14.md). A spike, with
what a full presenter graph would take. Not a spec.*

## What was built

`PresenterNode` (src/presentation/presenter-graph.ts) is a query of the frame in the manner of Salsa's derived queries,
over the world's stamped inputs:

- **Keyed by what varies.** A node keeps one value for each key lately asked (64, or 1,024 for the ways from each
  place), never one slot for every asker. The key is made from the args (the place, the actor, the places been), and
  `read` works the value out from the world and the args alone.
- **Validated by stamps.** A value holds while nothing it read of the world has been written, or nothing of what it
  picked (KeptReading.holds). It also needs each node it asked to come out at the version it was given; that node is
  checked first, and worked out again if need be.
- **Early cutoff.** A node worked out again to an equal value (`PresenterNode.equal`: the same shape and leaves) keeps
  its old value and its old version. A node built on it then holds, though what the inner node read was written.
- **Its reads its own.** A node asked directly inside another is worked out apart (`WorldReads.apart`). The asker
  records the inner node's version, not its reads. "Directly" means no other reading opened between, which
  `WorldReads.depth` tells. Asked by anything else (a KeptParts part, a WorldMemo, the player's revision), a node notes
  everything under it as read there, so the existing keepers, which keep by the world's reads alone, stay right.
- **An oracle.** With `PresenterNode.oracle` on, every node asked is also worked out whole, with nothing kept (nodes,
  KeptParts and WorldMemo off), and a difference is thrown, as `ScreenViews.oracle` and `CheckedActions.oracle` do.

The nodes taken are the chart's (ChartModel.kept, the second largest part of ScreenModel.build):

- **chart part** (the region; the rooms' plan, when the page draws it) asks **known ways**.
- **known ways** is keyed by the actor, roam, the country and the dark, and the places been. It reads nothing of the
  world itself, only its parts:
  - **ways from** each place been;
  - **ways told**, keyed by the places under the ground the company has been, the only ones it turns on;
  - **ways by kind**, the roads, and with wayfinding the regional ways;
  - **ways across**, keyed by the stretches of open country been, the only ones it turns on;
  - **wayfinding**.

## What was found

1. **A slot shared by two askers.** KeptParts keeps one part for each name and tells it apart by `from`. The region's
   chart asked the known ways with the places the screen shows as visited; the journeys (KnownWays.known) asked them
   with those places and a town's streets. In 39 of the golden walk's turns both asked, each put the other's value out,
   and every known way of the country was read twice. Keyed by the places been, both are kept.
2. **Coarse nodes miss for reasons that are not theirs.** Kept whole, the known ways were worked out again 54 times
   over the walk because a name they read in passing was written: a thing learnt (`knows`, 16), an item owned
   (`ownedItem`, 9), a door's state. Split into parts, only the part that read the name is worked out again (the ways
   told, 24 times), and it nearly always comes out the same, so the known ways hold. They were worked out 5 times
   for a part that changed, and otherwise only for a new key.
3. **Keyed by everything, a node misses at every step.** Keyed by every place been, the ways told and the ways across
   had been worked out again at every step somewhere new. Keyed by the places they turn on (under the ground; the
   open country), they fell from 77 and 60 to 30 and 21 workings over the walk.
4. **The golden walk moves almost every turn.** It comes somewhere new on most still turns: 53 of the known ways'
   keys are new in 58 turns, and the region is drawn again (36 new keys, 39 more for its own reads: `ownedItem`,
   `knows`). A node keyed by the places been cannot hold across a step somewhere new. There the gain is a delta: the
   last value grown by the place just come to, as KnownWays.grown already grows the journeys' searches.
5. **Validation is breadth.** With the region drawn again, the known ways' new key asks each place's node in turn,
   and each holds by its own check. PresenterNode#holds was about 2.2 ms of a still turn. A node is cheap to check,
   but forty are not.

## Measured

`scripts/performance/still-turns.ts`, two walks a run, three runs each of main and the spike, interleaved on one
machine (load 1.3 to 2.1, quiet for once). Each part is its mean a still turn:

| pair | main: still mean | build | ChartModel.kept | Itineraries.shown | spike: still mean | build | ChartModel.kept | Itineraries.shown |
|---|---|---|---|---|---|---|---|---|
| 1 | 79.0 ms | 24.57 | 4.47 | 2.58 | 77.4 ms | 24.25 | 4.69 | 2.12 |
| 2 | 79.3 | 24.59 | 4.42 | 2.61 | 78.1 | 23.98 | 4.40 | 2.10 |
| 3 | 83.9 | 27.14 | 4.43 | 4.22 | 80.2 | 24.75 | 4.42 | 2.49 |

- **The journeys** (Itineraries.shown) fall by about 0.5 ms a still turn, from the shared slot alone.
- **The chart** (ChartModel.kept) does not move: about 4.4 ms either way, for the reason in finding 4.
- **The still turn** moves about 1.5 ms, inside a quiet machine's noise.
- **Readings a still turn:** 215 on main and 215 on the spike (10,769 and 10,738 over the walk). A node still checks
  and reads through KeptReading, and the nodes' own checks replace the ones they save.

The gain is small, and it is honest: the spike proves the mechanism and finds where it does not pay.

The oracle held on every ask of the golden walk (with the views and the journeys laid, as the page's host lays them).
test/screen-oracle builds the screen whole with the nodes off and finds it equal at every turn. test/small/presenter-graph
holds keying, holding across worlds, early cutoff, the reads noted to a non-node and the oracle on a tiny world.

## What a full presenter graph would take

1. **Nodes for the frame's producers, by what they turn on.** ScreenModel.build's other large parts, read from
   this spike's profile (WALKS=1, a loaded machine; the parts overlap):
   - PlayerView.observe, 17 to 22 ms. Its perception is about 9 ms; the rest is mostly PlayerFrame.of, the rows,
     about 5 to 6 ms.
   - ChoiceGrouping.group, about 5 to 7 ms. Of that, ChoiceGrouping.withheld is about 3 ms: Knowing.teaches and sways
     for each row.
   - Withheld.rows, about 3 to 4 ms.
   - PlayerView.present, about 2 ms.
   - TalkWeight.of, about 2 ms.

   Each wants a node keyed by what it turns on: an act's teaching by the act and what it would teach, the people
   present by the place, a row's grouping by the row.
2. **Inputs that are not the world.** Two blockers stop the producers above becoming nodes:
   - `campaign.readout` reads everything (`WorldReads.all()`), so anything that asks it cannot be kept by stamps:
     PlayerView.present's groups, Withheld's readings. The creatures (their hp, their inventories) need stamps of
     their own, a version per creature, as the world's names have.
   - The rows (PlayerFrame) are a new array each act. A node keyed by a row needs the row's identity (its act and
     bindings), and the legal actions kept by their guards' read sets (the delta evaluator of 4 December).
3. **Deltas where the key grows.** Where a key is a set that grows (the places been), a node is worked out again at
   every step. The graph needs a node that derives its new value from the last one and the change (the places added),
   with the oracle holding it to the whole. KnownWays.grown is this, done by hand, for the journeys' searches.
4. **Cheaper validation.** A node that asks N others checks N read sets. Salsa avoids this with revisions and
   durability: a node checked at revision R needs no check where nothing written since R is among its reads. The
   world's stamps are per name, so a global "written since" set (the names stamped between two worlds of a line) would
   let a whole subtree be passed in one test.
5. **Demand from the question.** The views already come from the step (ScreenViews.drawing, TB-09). With nodes, the
   question names the nodes it draws, and nothing else is asked.
6. **One keeper.** KeptParts, WorldMemo (carried), KeptReading.memo, PassageModel's lasting ways, the player's
   revision and the nodes are six keepers of the same thing, each with its own rules. A full graph replaces them with
   nodes and one oracle switch.

## The call

Keep the primitive and the chart's nodes: they are right, held by their oracle, and they mend the shared slot that cost
the journeys half a millisecond. Do not migrate the frame's producers to nodes yet. The measured costs are not in
recomputing values that could have held; they are in inputs that cannot be stamped (`readout`, the rows), in keys
that grow at every step, and in validating many small nodes. Those are items 2 to 4 above, and each is its own row
before a graph pays. The next step that would move the still turn is the creatures stamped as the world's names are,
which would let perception and the withheld rows be kept at all.

## After: the readout stamped (stamps-1215)

The first prerequisite, its smallest slice. `ReadoutReads` (src/campaign/readout-reads.ts) reads the parts of
`campaign.readout` a presenter asks, each by a stamp, as the world's names are read by theirs:

- a creature by its record, which the store replaces whenever it changes and never changes where it lies
  (CreatureStore), so the record read is its stamp;
- every creature by the list of them, made again at any change to any (CreatureStore.live);
- a group's members by its list, replaced whenever who is in it changes;
- the planners' waiting, which Agency changes where it lies, by its words.

`ReadoutReads.memo` keeps a reading of the world and these parts while nothing it read of either has changed
(KeptReading.holds, and every part's stamp the same). A part asked outside such a keeper, or in some other reading
opened inside one, is read as everything is (WorldReads.all), as `readout` reads it, so no other keeper keeps wrongly.
A campaign forked copies its records, and nothing kept in one holds in the copy. Its oracle (`ReadoutReads.oracle`)
works every reading held out whole beside it and throws on a difference; test/screen-oracle turns the keeper off with
the others (`ReadoutReads.keeping`).

The first reading kept is who is present where the company stands (PlayerView.present, with its groups' members and
what each is evidently doing). Measured on the golden walk (58 turns), one machine:

- **The oracle held** on every ask: 53 asks, 17 held, 36 worked out (the walk comes somewhere new on most turns,
  finding 4 above).
- **PlayerView.present:** 185 and 177 ms over the walk unkept, 169 and 156 ms kept (about 0.4 ms an ask).
- **Readings a still turn** (quality.ts --only=readings): 215 with the keeper off (10,738 over the walk), 216 with it
  on (10,782). The kept reading's own check is a reading asked (KeptReading.holds), and what present reads of the
  world is no kept reading of its own, so nothing it saves is counted there.

test/small/readout-reads holds it on a tiny world: who is present kept across a wait by the oracle, read again where a
creature, a group's members or the waiting changed, nothing held in a fork, and a part read as everything outside a
keeper. Next: the withheld rows' readings (Withheld) and the rest of PlayerView.perceive asked through ReadoutReads,
where they read the creatures.
