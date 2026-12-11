# A ply driven by one framework (14 December)

*The owner, 14 December: "maybe inversion-of-control could help; ie a high-level framework for constructing the ply
flow? … can we please do less than 600 things a turn" (asks/2026-12-14-less-a-turn.md). On OR-8587, after the
turn-breadth study (turn-breadth-2026-12-14.md). A recommendation, grounded in the code as it is, with one view
moved as its proof (the rooms' plan, below). Not a spec.*

## The measure: readings a turn

The experience gate now counts the kept readings a still turn asks of the world: every `KeptReading.holds` that held,
and every `KeptReading.read` (a view worked out afresh, after a check that missed or with none kept). The gate's walk
wraps the two for itself alone and puts them back (scripts/quality/readings-asked.ts); nothing in the product counts.
It is held as `quality.local.readings`, a count that only falls, with no CI baseline until a night reads one.

| | readings a still turn (mean) | held | worked out | checks missed |
|---|---|---|---|---|
| main, 14 December | **224** (11,198 over 50 still turns) | 7,025 | 4,173 | 3,470 |
| with the rooms' plan drawn on demand | 224 (11,198) | 7,025 | 4,173 | 3,470 |

The count is the same from run to run (main and the branch read 11,198 each time). The spike moves none of it: the
region took the whole chart's place as one kept part, and the known ways under both are read either way (below).
(The turn-breadth probe's "about 280 a turn" counted checks over the whole walk, journeys and the idle between turns
too; this counts readings asked within the still turns alone.)

## A ply as it runs today

One still turn through the runner (`Runner.said` → `saying`), by its receipts (`PlaySession.spend`, the quality
gate's `still` note): project 37 ms · execute 17 · glance 14 · narrate 8 · settle 1.5. In order:

1. **The act** (`execute`): `Campaign.executeAsync`, the watch loop and the rules after it (CampaignTick), then
   `settle` (the aims). The world's own change is 22.6 µs (the gate's `move`); the rest is every rule and process
   asked whether it has anything to do.
2. **The legal actions** (`Campaign.offered`, kept per world by KeptGroundings' read sets).
3. **The frame** (`project`): `ScreenModel.build` builds one `Screen` of some forty fields, each from its own
   producer (PlayerView.observe, ChoiceGrouping, ChartModel, Itineraries, TradeModel, Services, Deeds, BondsShown,
   Undertakings, TalkWeight, Quarters, TownPlan, Engaged, FightHelp, Portraits…), kept per player revision
   (`PlayerRevision.reading`, keyed by `CampaignReading`'s one key) and, part by part, from one world to the next
   while nothing each read was written (KeptParts, WorldMemo: KeptReading's read sets). Then the narrator's leaf
   (`narrate`, and `glance` within it), the engine-owned question (`QuestionAsked.settle` → `MenuTree.question`,
   TB-09), and the runner's own account (RunnerOffer, RunnerLed, the instruments).

The keeping is honest (a third of the checks miss, nearly all because the company moved). What is wasteful is the
breadth: `ScreenModel.build` asks every producer for its field whatever the turn will draw, so every view's read set
is checked, and a third of them worked out again, every turn.

## What is drawn on a still turn, and what is worked out

Counted from the readers (`screen.<field>` in web/ and in the runner's path: src/cli/runner*, the terminal scene,
src/frame, the glance and the narrator):

- **Read every turn by every client:** the place and its path, the exits, the people and things present (the
  portraits), what is observed and whether it is dark, the aims and objectives, the purse, the party's line each
  (hp), the clock, the region (the painting's terrain and land marks, the facets, the menu's "is this country drawn
  in hexes"), and the journeys the menu offers (`around`, the aim's destination). And the rows: ChoiceGrouping over
  the frame's rows is what the question is made from.
- **Drawn only where a page or surface is open:** the rooms' plan (`chart`: the page alone, for a site's rooms and a
  level's plan; no client in src reads it); the map's whole journeys (`charted`/`mapped`, already on demand:
  Itineraries.charted, OR-7965); trade (a store's page); services; knowledge and deeds (the journal, earned only with
  a scribe); formations, capabilities and the members' sheets and items in full (the backstage, the company page);
  deadlines; the town plan.
- **Worked out every turn regardless:** all of the second list but the map's journeys. Under compactification
  (one hex, no map, the backstage one page) most still turns draw none of it.

So the turn's breadth is mostly the second list's producers, and the readings they check.

## The recommendation: a ply framework that owns the order

A ply is driven by one framework, `Ply`, which owns its order; everything else is registered with it and asked by it,
never asking the world on its own.

1. **The act.** As today: resolve, execute, settle, each a receipt stage (`OpenCommand` phases). The framework holds
   the receipt and is the only caller of `executeAsync`.
2. **The world woken by what changed.** The act's transaction knows the names it wrote (`World.stamp`, the
   `written` side of WorldReads). Rules and processes are registered with the names their guards read (their read
   sets, as KeptReading keeps for views; the delta evaluator of 4 December) and a due time; the watch loop asks only
   those whose names were written or whose time has come. The legal actions are the same: kept by their guards'
   read sets (KeptGroundings already does it per grounding).
3. **The views, demand-driven.** Each part of the frame is a registered view: a name, what it lays on the screen,
   and how it is worked out whole (its oracle). Its read set is not declared by hand: it is what KeptReading records
   as the view is worked out, and the view is worked out again only when that set is written (KeptParts, as now).
   What is new is **who asks**: the engine-owned question names the views its step draws. A resting scene draws the
   scene, its people and the menu; a store's page draws trade; the backstage, the members' sheets; the map, the
   chart and the whole journeys. `ScreenModel.build` shrinks to the core every step reads (the place, the exits, the
   people present, the rows grouped, the purse, the region), and the page's host lays the views its frame's
   question names before it posts the frame (`ScreenViews.drawn`), so the page never computes and every client draws
   from the same engine rows (one projection; the page invents no controls).

The demand list is the engine's, not a client's: it comes from the question (TB-09's render hints), so the runner,
the terminal and the page ask for the same views for the same step. A view that no step draws costs nothing.

### Why not lazy fields

A getter on the screen looks cheaper to write and is wrong here: the screen is spread at every layer
(`{ ...screen }` in Engaged.tabled within `build` itself, Itineraries.charted, the host's frame), which forces every
getter, and the page's frame is posted as JSON. A view laid is a new screen object, as `Itineraries.charted` already
lays the map's journeys; the screen built is never changed.

### Oracles

Each view has its whole: `ScreenViews.oracle` works every view laid out whole beside the kept one (KeptParts off,
WorldMemo carrying off) and throws on a difference, as `CheckedActions.oracle` holds the compiler's kept checks to
the full computation. test/screen-oracle lays the views at every turn of the golden walk, kept and afresh.

## The spike: the rooms' plan, drawn on demand

`ChartModel.kept` drew the whole chart every turn: the plan of the rooms about the company and the country's
region, one KeptParts entry keyed by the plan stood on, the country and every place visited, so that each new room
stepped into missed and drew both again. Only the region is read every turn (the painting, the facets, the menu); the
rooms' plan is drawn by the page alone, in a site's or a level's scene.

- The chart is split into its two parts, each kept on its own: `ChartModel.kept` gives the region (kept by the
  country, not the plan stood on: a step between levels no longer draws it again), `ChartModel.rooms` the rooms'
  plan (`chart:` key), each marked where the company stands (ChartHere, now keyed by actor and part).
- `ScreenViews` (src/presentation/screen-views.ts) registers the rooms' plan as a view, `chart`, asked of the
  knowledge door's known ways (`KnownWays.rooms`), never of the world itself. The page's host lays it as it frames
  a turn (`EngineHost.frame`), after the map's journeys; `ScreenModel.build` no longer gives a chart. Nothing in src reads `screen.chart`, so the runner and the terminal draw it never.
- Its oracle: `ChartModel.build` (the whole chart, drawn afresh) beside the kept view, at every lay when on.
  test/small/chart-kept-here holds it: the view laid is the plan, the same plan marked at the same place is the same
  chart, a turn that does not draw it works none of it out, and a stale view is caught by the oracle.

Timings, `scripts/performance/still-turns.ts`, three walks a run, three runs each of main and the branch
interleaved on one machine (`ChartModel.kept`, `ScreenModel.build` and the still turn's mean):

| run | main: still mean | `ChartModel.kept` | `ScreenModel.build` | branch: still mean | `ChartModel.kept` | `ScreenModel.build` |
|---|---|---|---|---|---|---|
| 1 | 119.2 ms | 6.46 | 39.3 | 117.8 ms | 6.19 | 39.2 |
| 2 | 111.6 | 6.02 | 38.9 | 83.2 | 4.06 | 27.5 |
| 3 | 87.3 | 4.58 | 28.4 | 88.6 | 5.04 | 29.1 |

The machine was loaded by other builders (the first pair at about 115 ms, the last near 88), and the difference is
inside the noise. Measured directly, the rooms' plan laid on every still turn of the walk costs **0.68 ms and 2.1
readings a turn** (drawn on 38 of 50; its oracle held on all 50). That is the saving: about 0.7 ms of the chart's
4.5 to 6.5, and no reading.

**What the spike found.** The chart's cost is not the rooms' plan but the region and, under both, the known ways
(`ChartModel.ways`, kept by `known ways:` under every place visited: about 7 ms a still turn over 1.7 asks, missing
whenever the company comes somewhere new, which is honest, since a new place adds ways). The region is read every turn
(the painting's terrain, the facets, the menu), so it cannot be dropped from a turn that does not draw a map. The next
gain on routes is incremental, not demand: the known ways grown by the place just visited, not read again whole
(`KnownWays.grown` does this for the itineraries' searches already). The framework is still right: it is what lets the
views no turn draws (trade, the journal's, the backstage's) cost nothing, and those are most of the screen's breadth.
The spike proves the mechanism (a view laid by the host, kept by KeptParts, held by its oracle) on the cheapest case.

## The second step: the counters and the town's services, drawn by the step that draws them

- **Who asks.** `ScreenViews.drawing(focus)` is the engine's demand list: a talk draws `trade` (the counters where
  the company stands, whose wares the talk's question reads: TalkQuestion), the place's page none. It is laid for
  every client alike as the question is asked (`QuestionAsked.drawn`: the page's host through EngineAside, the
  terminal and the runner through `settle`, the runner's own talk through `Runner.asking`), and the question carries
  it as its render hint (`Question.views`, TB-09). The page's host lays the rooms' plan alone besides
  (`ScreenViews.paged`). A screen that holds a view already is given back as it is, so a talk turned a page with
  nothing done keeps its screen and its menu.
- **trade** left `ScreenModel.build`: read now only in a talk (`Services.counters`, kept by KeptParts as `trade:`).
- **services** left it too, and no step draws it: its only readers, the page's `HerePane.Services` and
  `Wayfinder.View`'s keepers, are mounted nowhere. It stays registered, laid by a spec's whole page (Glanced) and the
  oracle's walk alone. (Services moved to src/presentation, beside the view that lays it.)
- **Oracles.** `ScreenViews.oracle` reads each view laid whole beside the kept one; test/small/trade-drawn holds the
  counters: none read at the place, laid with their wares in a talk, the same screen for a talk asked again, held to
  the whole, and a kept counter that is not the whole thrown. test/screen-oracle lays every view kept and afresh at
  every turn of the golden walk.

Measured, three interleaved pairs on a machine other builders were loading (`still-turns.ts`, three walks a run, the
parts each a still turn's mean):

| pair | base: still mean | build | TradeModel.at | Services.of | branch: still mean | build | TradeModel.at | Services.of |
|---|---|---|---|---|---|---|---|---|
| 1 | 93.5 ms | 30.4 | 1.32 | 1.48 | 109.7 ms | 34.1 | 0.01 | 0.00 |
| 2 | 110.1 | 35.4 | 1.56 | 1.78 | 122.8 | 39.8 | 0.01 | 0.00 |
| 3 | 93.8 | 30.8 | 1.38 | 1.58 | 92.9 | 29.2 | 0.01 | 0.00 |

The parts moved are about 2.9 ms of a still turn (3 %), now nothing on a still turn; the whole turn moved within
the load's noise, as the first step's did. Readings a still turn: **224 → 223** (11,198 → 11,157 over the walk:
7,009 held, 4,148 worked out, 3,444 checks missed): the services' one kept part in a town, the counters never kept.

**What the step found.** The journal's and the backstage's fields are not where the breadth is: knowledge, deeds,
formations and bonds together are under 0.2 ms a still turn, capabilities and deadlines a part of
`PlayerView.observe`'s 0.5. And they are not undrawn: the question's books (`SheetTree.books`, the notes:
knowledge, deeds, deadlines; the pack; each member's sheet) are built in every menu (`MenuTree.of`) for every client.
Moving them means the books becoming a step of their own (the engine knowing a book is open: a focus), a TB-09
change, not a view; it saves under a millisecond. The screen's cost is elsewhere: `PlayerView.observe` (about 13 ms,
most of it the frame's rows: PlayerFrame), the party (2.2), the itineraries (2.6) and talk's weight (1.6).

## What is left open

- The books (the notes, the pack, the members' sheets) as a step of their own, asked only where a book is open:
  the journal's and the backstage's views come with it (under a millisecond; see above).
- The town plan (0.4 ms), and services deleted or drawn (no client mounts its panes).
- The world woken by what changed (the watch loop's rules by read set and due time) and the legal actions by their
  guards' read sets: the engine's breadth, after the page's.
- A CI baseline for `readings`, from a night's log (`quality.ts --update --from=<run id>`).
