# The test monolith: the hundred slowest, and the first cut (OR-9510)

The owner, 21 December (asks/2026-12-16-gamma-prep.md, the second message): "if we isolate/lower/cheapen tests to the
appropriate layer (without making them vacuous), as well as pruning back full-world tests so they are very few and
journey-oriented, we could save so much time. If there were clear kyr-runtime and kyr-player targets I think a lot of
tests could move there. Adventure specific tests could be colocated there. We need to break apart the testing
monolith somehow". The plan is gamma-prep.md's third step. This page is the census of the hundred slowest spec files,
the targets proposed, and the first files lowered (loop-fast-1221, the maturity helper, 22 December).

## What was measured (test/timings.json and scripts/world-starters.ts, main at 06114153c)

- 2,446 timed spec files, 685 kept minutes. The 761 over ten seconds carry 643 of them (94%).
- The hundred slowest carry 303 minutes (44%). Four of them are the adventures-played census, 50 minutes alone.
- 700 spec files start a whole world (ratchets.json's world-starters), 694 after this branch: one lowered, and five
  misread by the census (below).
- By horizon (scripts/spec-horizons.ts), 2,567 files: none 760, horizon 460, rules 24, world 472, corpus 851.

## Two findings that change how the counts read

1. **The census counted comments.** WorldStarters reads which test/support helpers start a world, to a fixed point.
   It read their comments too. HoweAlone's comment names the drawn country's `Howe.town`, so every spec on the howe's
   own module counted as a whole world (bound-howe-week, bound-howe-week-levy), and so did the silent lord's alone
   specs. Fixed on this branch; held by test/small/world-starters ("the howe's own module starts no world"), which
   failed before. Five files were misread.
2. **"W" is often a campaign path, not a world.** The census also counts any literal `'data/…campaign.json'`.
   sallowfield, hessel, what-tessary-owes, the-lull-wander, let-one-remember, skerrow, patient-star, dorothea-mangrow,
   calling-portability and the ombra files are W for that reason. They start their own adventure's campaign, not
   Westernesse. Their cost is a different one: **each test starts the campaign afresh with `Journey.start` and replays
   the same label prefix.** `Kept.start` with `Kept.play` (test/support/kept.ts) resumes a prefix played before from a
   checkpoint, in about 0.2 s. Ombra already does this, but its distinct seeds per case and its seed searches defeat it.
   This is the largest mechanical saving in the list, and it lowers minutes, not the world-starters count.

## The ladder used here (AGENTS.md: the acceptance ladder; "pay only for the semantics under test")

- **a: fragment.** A Kyr fragment or a tiny world on a declared horizon (Tiny.start), or a situation's own module on a
  host of a few lines (Alone, HoweAlone, KeepAlone, SituationAlone), for a rule or a projection.
- **b: one start.** One campaign or world started once in the file (Kept.drawn, Kept.of) and resumed for each case,
  for a projection of a scene or a few scenes.
- **c: prefixes kept.** A seeded headless journey whose cases share their prefixes (Kept.start and Kept.play), for an
  adventure's flows.
- **d: walk.** A world walk kept as is: one of the few journey walks, a census, or a differential oracle that only a
  real walk proves.
- **e: merge.** Folded into another walk over the same world, as more checkpoints on it.

## The hundred slowest, by layer

Kept seconds; W where the census says the file starts a whole world (before this branch). Difficulty is an estimate
made from reading the file and its helpers (easy: mechanical; medium: a helper or an id map changes; hard: it needs the
world, or the change is the runner's).

### Runtime (campaign, rules, the engine's incremental execution): 9 files, 1,214 s

| file | s | W | proves | rung | difficulty |
|---|---|---|---|---|---|
| rule-wakes-watches | 192 | W | rules woken by writes leave the world as a fresh pass would, at every watch | d, or e with rule-wakeups and quiet-watches: one dual-mode harness over the same walks | medium |
| rule-wakeups | 164 | W | rules skipped when nothing they read was written fire as the fresh oracle does | e (as above) | medium |
| quiet-watches | 160 | W | a watch computes only what a write could change, identical to computing it whole | e (as above) | medium |
| generated-ir | 161 | W | declarations lowered to values give the same module and game as their Kyr text | d, with 8 seeds cut to 3 | easy |
| lazy-placements-s0 | 132 | W | lazily held placements leave the life identical to the eager one | d: the world-level proof of laziness | hard |
| ways-incremental | 108 | W | the cached known-ways search equals a fresh one on every turn | e into the census walk, or a property over a Tiny chart | medium |
| deep-argument | 104 | W | the priest argued at stated odds; won, threatened or lied to, and the shrine shows it | b: **done** (Kept.of), the rule itself to a | easy |
| calling-portability | 97 | W | calling-keyed voices fire under every installed module's name | a for the rule (CreatureFacts.callings), one drawn check kept | medium |
| frontier | 96 | W | the world extends past its march-stones, drawn on arrival | d, a1 shared through Kept.of | medium |

The three differential walks (rule-wakes-watches, rule-wakeups, quiet-watches) replay the same golden and autoplay
walks on iscoed, each twice. One harness that plays each walk once afresh and once kept, and checks all three
properties at every watch, would take 516 s to about 200.

### Player (session, presentation, screen model, frame): 12 files, 1,523 s

| file | s | W | proves | rung | difficulty |
|---|---|---|---|---|---|
| one-menu-census | 160 | W | every resting page shows one menu, at most four promoted, no crossing acts | e: one census walk with mark-truth-walk and marked-left | medium |
| mark-truth-walk | 154 | W | no mark without its witness row in every drawer, page and focus, at every turn | e (as above) | medium |
| marked-left | 150 | W | marked acts left out of a full four only fall (a ratchet) | e (as above) | medium |
| first-goal | 132 | W | every origin's first goal is said once, kept in the log's opening, on the map | b: one start per origin is the floor | medium |
| frame-words | 128 | W | every selectable action shows readable words wherever it is drawn | e into the golden walk's census; the recruit case to a | medium |
| fight-held | 126 | W | a finished fight's page holds outcome, wounds and gain until the player goes on | a: a Tiny fight in the host's session | medium |
| route-drawn | 125 | W | the route the map draws before setting out is the route taken | a: Tiny with a LandChart; at least one shared draw | medium |
| origins | 123 | W | an origin makes the country know the protagonist (kin, debt, letter, feverwort) | b: one start per origin and seed, Kept.of | easy |
| gold-thread | 117 | W | following the errand's gold never dead-ends or loops at one place | d, or e into the gold-follower census | hard |
| opening-told | 107 | W | a new game's opening is told apart for every origin, kept across a resume | b: one start per origin | medium |
| debt-first-errand | 105 | W | the debt's way leads to the inn and its errand; a thief slips by, a warrior does not | b: **done** (Kept.drawn) | easy |
| engine-one-game | 96 | W | the worker refuses a command while a fight waits; a new game takes nothing of the old | a: a Tiny session in the host (the checkpoint-race pattern) | medium |
| first-goal, origins and opening-told together | | | each begins every origin of the same seeds | e: one begin per origin shared by the three files | medium |

The three page censuses (one-menu-census, mark-truth-walk, marked-left) play the same iscoed walks. One census walk
that runs every page check at each turn would take 464 s to about 170, and is the shape the owner asked for: few walks,
each with many checkpoints.

### Setting (Westernesse: generation, standing scenarios, the economy, the corpus): 34 files, 7,834 s

| file | s | W | proves | rung | difficulty |
|---|---|---|---|---|---|
| adventures-played-census-1 to 4 | 4 × 750 | | every adventure the first town leads to is entered and ended by a led life, held to a ratchet | d: the corpus census, night lane only | hard |
| no-lead-round | 400 | W | the page's lead never sends a walk round one place a third time with nothing changed | d with 12 seeds cut to 4, or e into gold-rounds | easy |
| gold-rounds-b | 309 | | the gold never goes round or stops silently (lives 10 to 19); the mapless and tower cases | d; the mapless cases to c on one shared pufopude | medium |
| gold-rounds | 303 | | the gold never goes round (lives 0 to 9); owner10's two lives led safely | d (a gold walk); the owner10 pair on one Kept.drawn | medium |
| adventures-entered | 254 | | the corpus entered by led lives on the reference seeds never falls | e into gold-rounds (the same GoldRounds.walk) | medium |
| standing-modules-found | 242 | W | the House, the Howe and the Lord are told in the first town by day 3, reached by the map | d with 7 seeds cut to 3 | easy |
| iscoed-cold-five | 210 | W | the cold play's lines on iscoed: the world answers what was found and done | c: one start per build, its prefixes resumed | easy |
| walk-danger | 186 | W | the Walk's danger has a way round for every kind of company | a: SituationAlone with a four-town host | medium |
| the-slack | 177 | W | the Slack's locks open to goods from other adventures | d: the assembled country is the point | hard |
| silent-lord | 174 | W | the Lord placed in every country, cast from its folk, set right by talk | a for talk (KeepAlone), b (Kept.drawn) for the rest; placement stays d | easy |
| the-contested-opening (pin) | 172 | W | the oubliette opening: dark, light first, Wenna by rescue, the noon hanging | b: one Kept start per world and build; its rules to a on the opening module | medium |
| goings-on | 159 | W | drover, fever, quarrel, old coin: troubles found and acted on in a town | a: Alone with the going-on and a small host (test/small/drove-text-state does it); one placement case stays | easy |
| road-names | 155 | W | roads sharing a name told apart; no two ways from one place read alike | a for the names (WorldDrawings.of, no assembly); b for the ways | easy |
| bound-howe | 149 | W | the Howe placed in every country, reached, and its ridge, camp and fight | a for the seven rule cases (HoweAlone.at); placement and reach stay | easy |
| walk-ends | 145 | W | each of the Walk's five endings reached, with its marks in four towns | a: SituationAlone with four towns | medium |
| world-lint | 144 | W | generated worlds lint clean; a wonder that cannot be run gives nothing | d for the lints; a for the wonder | medium |
| bound-howe-week-people | 135 | W | the camp's people, the first town's end, what each calling sees on the ridge | a: **done** (HoweAlone), the cleric's rite kept on a1 | medium |
| exchange-responds | 124 | W | the Exchange's factor answers being asked with lasting acts | d, already shared per country | hard |
| ring-responds | 123 | W | the ring answers each exposure with a lasting fact that survives a reload | b: one thorn start shared, as ring-hierarchy does | easy |
| factors-handoff | 120 | W | authored bronze becomes the factor's lot and reaches Halm | d, one shared assembly | easy |
| community | 118 | W | a settlement's people work, keep a day and animals; growth follows the land | b: one memoised start; growth to a | easy |
| ring-hierarchy | 117 | W | the Deem-cast ring rolled up rank by rank across towns | d: the ring's journey walk | medium |
| opening-players | 114 | W | the openings walked out by the gold-follower and cold players | c: begin and thief shared through Kept.of | easy |
| ring-played | 112 | W | a player meets the ring: signposts, the wait, nerve answers | e into ring-hierarchy's kept stages | medium |
| silent-lord-malice | 108 | W | the keep's wicket and the rider's tracks on the placed site | d, one draw with both callings | easy |
| neighbours | 104 | W | the first town's generated people have lives, join and remember | b: **done** (Kept.drawn) | easy |
| world-assembly | 100 | W | the assembler is deterministic, places scenarios once, carries Deem's draw | d, thorn memoised | medium |
| troubles | 96 | W | small troubles have clues, and a wrong answer costs | b: **done** (Kept.drawn, the source read once) | easy |
| roadstation | 95 | W | one posting-house a country: lore, ways in, strong-room, copyist | b, the four-seed placement kept d | easy |
| worth-saving-for | 95 | W | the old hand's price saved for, bought, and changing the expeditions after | d: the economy journey | hard |
| arcology | 94 | W | the Numbered House's mechanisms (lift, Roll, rooms) played by labels; placed in seven countries | a for the mechanisms (SituationAlone); the seven-seed placement stays d | medium |

### Adventures: 45 files, 7,613 s (the Book of Faces alone 17 files, 2,825 s)

| file | s | W | adventure | rung | difficulty |
|---|---|---|---|---|---|
| quittance/specs (the dialect) | 400 | | quittance | c: SpecPlay starts the city campaign for every spec; a kept start and prefix in SpecPlay speeds every adventure's specs at once | medium |
| quittance-coldlamp, quittance-lamplighter | 129, 100 | | quittance | c: Kept.start and prefixes | easy |
| ombra-local, -drip, -bard, -warrior, -gate, -cleric, -thief, -heronry, -maskers, -hill, -post, -post-2, -cisterns, -monk, -mage, -commoner, -chapel | 314, 265, 233, 190, 178, 171, 164, 160, 148, 146, 141, 131, 127, 122, 122, 119, 94 | some (a path) | book-of-faces | c: group the cases by seed and build; pin the seeds the thief and maskers search for (40 and 14 starts a case); forced rolls in place of seed loops; the 200 to 300-act random walks into one shared Ombra invariant walk | medium |
| low-water-beyond, low-water | 285, 148 | | low-water | c: Kept.start in Bowl.start | easy |
| sallowfield | 258 | W (a path) | sallowfield | c | easy |
| circus-journeys, circus-act4, circus, circus-phase2 | 249, 205, 219, 172 | circus W | circus | e: circus-journeys into circus-act4 (one prefix); c: Kept.start in the host's start | easy |
| let-one-remember | 222 | W (a path) | let-one-remember | c | easy |
| hessel | 199 | W (a path) | hessel | c: Kept.start in Hessel.start | easy |
| the-lull-wander, the-lull-placed, the-lull | 191, 125, 111 | W (a path) | the-lull | d for the wander (fewer steps on the push lane) and the one placed walk; c for the fixture | easy |
| kings-players-acts, kings-players, repertory-2, gosses-company | 186, 112, 154, 105 | gosses W | gosses-company | c: already shared in part; KP.start to Kept.start | easy to medium |
| muster-played, muster-played-2 | 183, 144 | | muster | c: Kept.start in the muster walks' start | easy |
| what-tessary-owes | 167 | W (a path) | what-tessary-owes | c | easy |
| the-third-night | 134 | W (a path) | wrayford | c; the one placed case stays | easy |
| hollins | 133 | | hollins | c | easy |
| skerrow | 129 | W (a path) | skerrow | c | easy |
| patient-star-ends, patient-star | 124, 99 | patient-star W | patient-star | c | easy |
| dorothea-mangrow | 105 | W (a path) | the-dorothea | c | easy |

### What it comes to

- **Rung a (a fragment or a situation alone):** about 16 files, chiefly the standing scenarios' rule cases (the howe,
  the lord, the walk, the goings-on) and the player's single-scene projections (a held fight, the drawn route, the
  worker's refusal). These are the ones that lower the world-starters count.
- **Rung b (one start shared):** about 15 files, each now starting a world per case.
- **Rung c (prefixes kept):** the adventure suites, 45 files and 127 minutes. Mechanical, and the largest
  saving in minutes; it leaves them where they are (below).
- **Rung d (kept as walks):** about 20 files: the corpus census, the gold rounds, the economy, the lazy and
  incremental differentials, the assembled countries' cross-adventure cases. Several of them cut seeds.
- **Rung e (merged):** three groups: the three differential walks, the three page censuses, and the gold walks with
  adventures-entered. Together about 1,850 s, into perhaps 700.

## Test targets by package (a proposal)

packages/kyr-lang already has its tests (packages/kyr-lang/test, 21 files, in test:small's glob) and imports nothing
above itself. kyrie-runtime and kyrie-player are not yet packages (platform-separation.md, step 5): their sources are
src/campaign, src/rules, src/ports, src/kept and the engine's root files (runtime), and src/session, src/presentation,
src/ui, src/frame, src/creation (player), as scripts/layers.ts reads them.

- **Two folders now, before the packages:** `test/runtime/` and `test/player/`. A spec there imports only its own layer
  and those beneath it, read by scripts/layers.ts's `Layers.of` over the spec's imports and its test/support helpers,
  and held by a spec beside test/small/layers. A runtime spec may use Tiny and a fragment, never a setting module; a
  player spec may use Alone and a page object over a fragment, never a drawn country. Each is a runner target:
  `bun scripts/test-lane.ts runtime` and `player`.
- **They move with the packages, once.** When kyrie-runtime and kyrie-player are extracted (platform-separation.md's
  order), `test/runtime/` becomes `packages/kyrie-runtime/test/` in the same commit as the sources, and the same for
  the player. Until then no spec is put under packages/ for a package that does not exist.
- **What goes there first:** the lowered rule and projection cases of the table above (rung a), as they are lowered.
  A spec that still starts a world stays in test/; the layer folder holds none, which is what makes it a target that
  runs in seconds.
- **Setting specs** stay in test/ until the setting is a module of its own (data/settings/westernesse, OR-8329), and
  then go beside it.

## Adventure specs colocated (and the setting/scenario move, OR-8329)

Forty-one adventures already have `data/adventures/<id>/specs/`, in the adventure spec dialect (Spec … Play … Expect,
packages/kyr-lang/test/adventure-specs), run by SpecPlay. The TypeScript specs of an adventure (the table above:
hessel, skerrow, the ombra files and the rest) are still in test/.

- **No file moves twice.** OR-8329 moves `data/adventures/<id>` to `data/scenarios/<id>` (data-layout.md: a path
  alias first, then folder by folder). A TypeScript spec that moved into `data/adventures/<id>/specs/` now would move
  again with its folder. So an adventure's TypeScript specs move **in the same commit as its folder's move**, into
  `data/scenarios/<id>/specs/`, beside its dialect specs. Until then they are lowered where they are (rung c).
- **Where expressible, into the dialect.** A case that plays labels and checks facts is the dialect's already; such a
  case is rewritten there instead of moved (the quittance and hollins suites are mostly label walks). What the dialect
  cannot say (a checkpoint compared, a random walk) stays TypeScript beside it.
- **The runner reads them there.** SpecHorizons.specs, WorldStarters.specs and the lanes (test/lanes.json,
  scripts/test-lane.ts) glob `test/**` and `packages/*/test/**`; each adds `data/scenarios/*/specs/**/*.test.ts` in
  the first move's commit, and the timings keep their keys by path (a move moves its kept time in the same commit).
- **SpecPlay keeps its starts.** The dialect's runner starts the campaign afresh for every spec (quittance's 213 specs,
  400 s). A kept start and prefix in SpecPlay, keyed as Kept's are, speeds every adventure's dialect specs at once and
  is the first thing to do before any move.

## The first cut (this branch)

| file | before (kept s) | after (s, measured here) | what changed | world-starter |
|---|---|---|---|---|
| bound-howe-week-people | 135 | 44 | the howe's own module on a host of a few lines (HoweAlone), as its siblings are; its places the host's first town; the cleric's rite kept on a1 in bound-howe (on the host the seal is kept as the company comes into the gallery, and the company is set out of it) | yes → no |
| neighbours | 104 | 37 | kahitude drawn once a process for each calling (Kept.drawn), resumed for each case | still |
| debt-first-errand | 105 | 52 | the same, once for the debtor and once for each calling | still |
| troubles | 96 | 31 | the same, and the assembled country's text read once | still |
| deep-argument | 104 | 90 | the shrine made once (Kept.of); the case that adds a way of arguing still makes its own, and the bane case still assembles four countries | still |
| bound-howe | 149 | 171 | the cleric's rite case taken in (22 s) | still |

Locally, on this machine, the four first files took 71, 80, 82 and 135 s before (main's), and 37, 52, 31 and 44 after.
Every assertion is unchanged; the feature files cite these specs by path, and no test's name changed.

Kept minutes: 692.5 s of these six files to 424.6 s. World-starters: 700 to 694 (the census fix above counts five; the
howe's people one).

## Kept prefixes in the adventure suites (monolith-1221, 22 December)

`Kept.journey` (test/support/kept.ts) is the journey a spec holds, its plays going through the kept steps by
themselves, so that a spec keeps its every line: no assertion changed and no test was renamed. SpecPlay takes it as
its start (SpecGround.start), so every adventure's dialect specs use it; a TypeScript suite takes it in its helper's
start (`City.kept`, `Hollins.kept`) or its own. What a case does after a resume reaches no other case: each resume is
a fresh session from the checkpoint, and a journey changed by anything but its steps (a fact given, someone put, a
check forced, a field set) is no longer kept or resumed (test/kept-journey).

**The census's premise was wrong, and the saving is a sixth, not most.** Measured on this machine:

- A campaign's second start in a process is about 20 ms (the first 1.2 s): starting afresh in every case cost almost
  nothing. A checkpoint is about 100 ms to take and 100 to 200 to resume, and the first step after a resume is
  about 250 ms slower than on a live session (its caches cold), so a resume pays only where the prefix it skips took
  more than about a second (Kept.worth, 1 s; resumed trusted and settled, as StartSnapshots resumes a start).
- Quittance's 212 dialect specs share half their leading steps, but most are short: 346 s afresh, 312 to 319 kept.
- Twelve suites were converted and measured before and after. Five were kept, measured twice each in pairs (main's
  tree, then this branch's, file by file):

| file | before (s, two runs) | after (s) | kept time (CI's, scaled by the pair) |
|---|---|---|---|
| sallowfield | 128.8, 90.0 | 89.8, 62.7 | 257.6 -> 179.4 |
| hollins | 84.4, 44.7 | 72.0, 43.1 | 133.5 -> 118.9 |
| quittance-coldlamp | 46.5, 40.3 | 35.6, 28.6 | 129.1 -> 95.3 |
| quittance-lamplighter | 34.3, 28.6 | 29.0, 21.4 | 99.5 -> 79.7 |
| quittance's dialect specs | 339.0, 331.1 | 289.9, 296.2 | 400.0 -> 349.9 |

  583.9 s to 484.3 s locally (a sixth); kept minutes 17.0 to 13.7. World-starters unchanged (none of these starts a
  world).
- Seven came out slower or no faster, and were left as they were: circus (81 -> 147, 123), what-tessary-owes
  (89 -> 166, 115), the-third-night (79 -> 101, 98), patient-star (66 -> 86, 88), muster-played (105 -> 131, 99),
  hessel (181 -> 166, 214) and skerrow (92 -> 82, 91); low-water and low-water-beyond start each case on a seed of
  its own, so nothing is shared. Their cases play short, varied prefixes; their cost is the steps themselves.

So the adventure suites' 127 minutes are mostly steps no other case plays. What lowers them is cheaper steps (the
engine's own work, OR-9508's direction) and fewer cases at the world's scale (the ladder above), not keeping.

## The three merges (merge-1222, 22 December)

**The census's estimate was wrong again: the groups share one walk each, not all their walks.** About 1,150 s had
been read off the files' names; what the files play, measured on this machine (paired runs, main's tree then this
branch's, file by file, under the other helpers' load; seconds):

- **The differential walks.** rule-wakes-watches, rule-wakeups and quiet-watches share only the warrior's golden walk.
  rule-wakeups' seeded worlds are played by the mixed temper, quiet-watches' by the expedition's and the gold's, and
  the reach walks and the mage's and the gold-follower's walks are each one file's own. The golden walk is now played
  three times, not six: kept once (every check of the kept side read off it), with every rule afresh once, and with
  every watch whole once (test/rule-wakes-watches, each check its own case under its own name; rule-wakeups and
  quiet-watches keep their seeded and reach cases). The kept play is held against the fresh one as it plays, each
  fresh entry let go once compared, so that a walk's two plays are never held whole at once: the first fold, holding
  both, was killed at heavy.sh's 5 GB ceiling (the file had peaked at 4.2 GB alone). The golden walk's cases: 34.1 +
  23.8 + 24.7 = 82.6 on main against 51.1 here (44.5 + 34.2 + 26.6 = 105.3 against 51.9 in the second pair). The three
  files: 298.5, 358.7 on main; 293.5, 282.7 and 270.7 here: about 35 s a run, a tenth, the seeded worlds' noise
  aside. Kept: 515.5 -> 480.1.
- **The page censuses.** marked-left played exactly one-menu-census's three census walks, and is read off them now
  (MarkedLeft.page, its case 'fall, over the census walks' in test/one-menu-census). one-menu-census and
  marked-left: 131.9, 128.5 and 153.7 on main; 106.3, 107.6 and 99.0 here: the whole of marked-left, about 27 s.
  Folding it found the measure had read two walks of three: the gold-follower's walk is played by the honest player
  and marked-left read each page off a runner never asked (OR-9564). The ratchet is held over the two it always held
  (4: the same reasons, talking 2 and held 2); the gold walk's 4 are printed, not yet held. mark-truth-walk is not
  the census's walk: it plays the golden walk in its opening, earned (as test/rule-wakes-watches does), and tries
  each person's talk on a copy whose rules would fire into the differential's witness; left as it is.
- **The gold walks and adventures-entered.** They share the helper (GoldRounds.walk), and one life of sixteen: life 0
  of gold-rounds (she, a hero warrior, s0) is the first 80 moves of adventures-entered's s0 hero warrior (the same
  places; 34.6 s for the 80 moves, 57.1 for the 200). gold-rounds is CI's suite and adventures-entered the night's
  alone: folded either way, CI pays 120 moves more each run or loses a life of its census. Not merged.

World-starters: 694 -> 693 (marked-left gone). rule-wakeups and quiet-watches fall out of the census's count too,
but only because it does not see a world begun by AutoplayRun.run or ReachTool.run (OR-9565: five files uncounted),
so the ratchet is lowered by one, not three.

## Lowered to a tiny world (lower-1222, 22 December)

The census first read correctly (OR-9565: a world begun by AutoplayRun.run or ReachTool.run counted; 691 -> 696,
the lead's re-pin). scripts/spec-audit.ts calls 2,409 of 2,943 expensive cases local semantics, but it is a keyword
reading: most of the world-starting files it calls all-local assert of generated content (a country's first town, a
placement, a drawn route, a seed's people), which only a world proves. Read file by file, three were rules standing
in a drawn world for want of a fragment, and each is now a tiny world of a few lines, every case kept under its name,
each checked to fail under the regression it guards (the code broken on purpose, then put back):

| file | before (s, two runs) | after (s) | kept (CI's, scaled) | broken on purpose |
|---|---|---|---|---|
| fight-held | 42.1, 41.8 | 3.3, 3.2 | 126.3 -> 9.8 | the host not holding an ended fight: two of three fail |
| interrupted-search | 9.9, 9.8 | 1.2, 1.2 | 24.1 -> 2.9 | a search broken off by its light given its finds: fails, as the old one did |
| inn-work | 10.2, 8.4 | 1.0, 0.9 | 21.2 -> 2.2 | the song checked as persuasion (the feature file's "the old rule fails it"): fails |

Kept: 171.6 s to 14.9. World-starters 696 -> 693; specs on a horizon 460 -> 462. fight-held's hounds are a hall's
own (the hound, three at the third level), so its names are "the hound" and "Hound 1", where a1's embalmers' were
"the skeletal hound": the property held (named by kind, told apart only as targets) is the same.

## Where an adventure spec's step goes (due-1222, 22 December)

The adventure suites' minutes are steps no other case plays (above), so the lever is the step. Two suites were played
whole on this machine with a preload that times each layer a journey's step passes through, each exclusive of the
layers within it (the engine's leg, its watch loop and its world rules; the legal acts, Campaign.offered; the
player's observation, PlayerView.observe; the frame, ScreenModel.build and Itineraries.charted; the telling,
Narrator.leaf, the glance within it; the journey's own row matching), beside the engine's own Costs, and then a CPU
profile of a few of each suite's journeys (bun --cpu-prof), read by inclusive time. The probes were scratch scripts,
not kept; the numbers are here.

| layer (exclusive) | skerrow (its own campaign): s, share | circus (a host of three towns): s, share |
|---|---|---|
| the frame: the screen built for the step's page (ScreenModel.build) | 17.9, 37% | 5.1, 12% |
| the telling: the leaf, the glance within it (Narrator.leaf) | 12.7, 26% | 3.5, 8% |
| the engine: the command's own work (resolve, tell, aims, commit, the projection) | 3.7, 8% | 6.4, 15% |
| the engine: the watch loop, less its rules (WatchLoop.pass: Interruption, the watch's bookkeeping) | 2.4, 5% | 9.4, 21% |
| the engine: the world's rules (CampaignTick.rules) | 1.7, 4% | 8.3, 19% |
| the decision: the legal acts (Campaign.offered, the kept groundings) | 3.6, 7% | 6.3, 14% |
| the player: what the company perceives (PlayerView.observe) | 2.2, 4% | 5.1, 12% |
| the journey: its rows matched to a label (Journey.choices, matches) | 4.6, 9% | 1.4, 3% |
| steps, and a step | 1,106 steps, 49.1 s: 44 ms | 301 steps, 44.1 s: 146 ms (each a wait of many hours) |

Two shapes, and the top costs of each:

1. **An adventure on its own campaign (skerrow, and the dialect specs' SpecPlay): the page, not the rules.** Three
   fifths of a step is the page a journey builds after every command it offers (Journey.paged: the screen, then the
   leaf and its glance), whether or not the spec reads it: the CPU profile has paged at 64% of the journeys' time,
   the screen 42% (ScreenModel.built 29%: ChoiceGrouping.group 9%, the chart's parts 3%, the character sheet 2%), the
   leaf 23% (the glance 17%). The rules are 4%. The kept groundings behind the legal acts are 7% (KeptGroundings.all).
2. **An adventure placed in a world (circus, and every suite on a drawn country): the watches.** Long waits are most
   of its steps (an hour a leg, untold: Journey.untold builds no page), so the engine is over half: the watch loop
   and its rules 40%, the command's own work 15%, the legal acts 14% (asked again after every watch's world), the
   observation before each hour 12% (kept for the hour's page, should it be paged). Interruption.begin is 6% of the
   profile, most of it Interruption.present.

**The next lever, in order:**

- **A journey's page built only when it is read.** Most steps' pages are never read: a spec reads `j.page` (the last
  step's) or a few labels' pages. A page built lazily must be built against the world it tells of, so the leaf has to
  be taken before the next step moves the world: a journey could keep the screen's inputs (the reading revision it is
  keyed by is already kept: CampaignReading) and build the leaf only when `page` or `taken[i].page` is asked, building
  it eagerly only while the world is still the one it tells. Specs that read an earlier step's page (the circus's
  `page` reads every step's) would then pay as now. Not small: every spec that reads `taken` is its proof, so it is
  left as OR-9510's next step (worth up to three fifths of the own-campaign suites, the dialect's 400 s among them).
- **The screen's choice grouping and the glance,** the two largest single parts of a page, for the page in play as
  much as for specs (the browser's frame is the same build).
- **The watch loop's own bookkeeping and the legal acts after every watch** for the world-placed suites: the
  incremental computation the owner's direction names (OR-9508), measured by the same preload.

Nothing was optimized on this branch: no single cost was both plainly wasteful and small to prove.

## What comes next, in order

1. **Kept prefixes in the adventure suites** (rung c): done where it pays (above), a sixth of the five files kept; the
   ombra seed searches remain (forced rolls in place of seed loops).
2. **The three merges** (rung e): done where they pay (above): the golden walk's six plays three, marked-left read off
   the census walks; about 60 s a run of 1,150 hoped for. The gold walks not merged.
3. **The standing scenarios' rule cases to their own modules** (rung a): the howe's seven, the lord's talk, the walk's
   danger and endings, the goings-on. These lower world-starters.
4. **The two layer folders** and their lint, then the rule and projection cases into them as they are lowered.
5. **Seeds cut where a walk is a fuzz** (generated-ir, no-lead-round, standing-modules-found), each with why.
