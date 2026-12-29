# Lazy activation: the start's fall by deferral (OR-7850, 19 December)

Maturity-order step 5. The owner's ruling of 18 December: under 1 s is a direction and a forcing function, "ideally a
forcing function for things like deferred generation under the constraints of compactification"; the row closes when
the dominant start stage is deferred and the fall is measured by the quality gate's startRatio.

## What the start costs (the golden walk's life, Iscoed, the warrior Wenna)

`start-stages.ts`, local, three runs, p50, the parse store warm: to the first frame 3167 ms. Asking where it begins
131; **drawing the country 825** (the kits placed 214, their placing 215, the drawing 127, the region 89); **composing
the world 1819** (who comes after the country, `company`, 1044: 34 installs; the canon and the country's own module
about 700; settling and the joined check 72); the first frame 289.

CI's quality job keeps no parse store, so its start parses every module's Kyr: run here with `KYRIE_PARSE_STORE=0`,
the start is 6.6 s and installs 3.3 s (parse 1.5 s of it), which is CI's 4.7 s shape on a faster runner. The installs
are a long tail. Cold, each install timed whole (Campaign.install, its staged modules in it):

| Install | Cold ms | Warm ms | Nearest place it binds (hexes from the start) |
|---|---|---|---|
| region-company (who comes) | 401 | 220 | 0 |
| howe | 300 | 50 | 0 (the first green, taproom, keeper: its hiring-man on day 2) |
| arcology | 272 | 39 | 0 (the first green, shrine, taproom: the carters' tale on day 3) |
| tinker4Resident (the last: everyone projected) | 184 | 141 | 0 |
| factors | 131 | 41 | 0 |
| gate, drove, raidersFolk, adit, den, pans | 101 to 52 each | 32 to 17 | 0 |
| tollKeepers | 51 | 17 | 18 |
| tinker3Master, tinker2Apprentice, tinker1Travelling, tinker5Resident | 42, 31, 24, 23 | 12 to 17 | 19, 6, 21, 14 |
| twenty more (the word modules, the raiders' word, career, aims, arrival) | 16 to 36 each | 12 to 26 | mostly 0 |

Held back already (PendingPlacements, lazy-provinces.md): only the tower (19 hexes) and the second den (6).

## What the first hour reaches

The golden walk with the map earned (58 lines, 225 watches; namespaced ids in what the runner tells each turn, and where
the company stands): the region and the adit from the first frame; the drove, the origin, the shore, the pans and the
gate from the green (line 14); the factors at 27; s5 (6 hexes) at 34, where the second den is taken up; s4 (19 hexes)
at 48, where the tower is taken up and the howe's town is entered. Never reached by id: the arcology, the den, the
raiders and their price, the toll, the five tinkers, the eleven word modules. The ids are a proxy: a word module's
topics are read in talk, and a module whose rule writes a fact anywhere (the tinkers' `closedUp` at five in the
afternoon) is read by the world without the company.

## The design

**Hold a placement by what it binds, not by where its scenario stands.** The mechanism exists (PendingPlacements: held
where every place a placement binds lies two hexes or more from the start and nothing installed imports it; taken up
after the command that comes within a hex, between frames within two, or when an instrument shows its place; installed
then as at the world's start, `begun: 0`, and caught up through the watches it waited; a game kept holds what it still
holds back). What it lacked is a way for the composer's kits to say they may wait: only a scenario's manifest did.
Built on this branch: `KitManifest.lazy`, carried by the composition as `Realised.lazy` (the runtime reads no placement
of the setting's), and `PendingPlacements.offered` merging it with the scenarios' units in the world's order, for the
hold and for the country's cache key.

**Identities independent of activation.** Draws are keyed by the module's own id (ModuleBundle.seeded: the seed, the
id, its random identity), never by install order; a held placement's names are drawn apart with the world's at the
start (StoryCasts.drawApart); its entities are namespaced by its id. That holds for the tinkers and the toll.

**One identity does not hold: the paintings.** Sittings paints a country's people in one pass: placed people (their
words name a work) before unplaced ones, then the order the world holds them, each taking from what is left. A
placement taken up is appended to the world, but its placed people still rank before every unplaced one. Marked
lazy, the five far kits were held (the start fell; see below) and the walk was the same act for act, its rows and its
words, except that the traveller recruited in the taproom (unplaced) was painted as the encyclopedist from line 27
and became the medium at line 48, when the toll and two tinkers were taken up: the same person's face changed when a
far placement woke. That was the stop rule's case (OR-8742, built below before any kit was marked). It is also latent on main:
any held scenario whose people are placed can reshuffle an unplaced person's painting when it is taken up (the tower
and the second den happen to take nothing the traveller wanted).

**The precondition, before any deferral is marked:** paint a deferrable placement's people (every placement the
manifest offers to hold, held or not) after the eager world's people, each placement by its own id, from what the
eager world leaves; so that whether and when it is taken up changes no face it does not own, in the lazy life and the
eager world alike. Its cost: the eager world's faces move once (variety over pins), the golden walk's digest moves
once, then holds through every activation. Spec: the golden walk's every face the same whether the far kits are held
or installed whole.

**Triggers.** Entered or neared (a hex, Frontier.expand), shown (an earned instrument, `witnessed`/`readIn`), asked
(something installed imports it: PendingPlacements.needed). Under compactification the hex is too coarse for the first
hex's own depth; the next grain is the place: a site's module held until its approach is entered, its word installed
eagerly. That needs a site's word to be separable from its body: today the howe and the arcology write their hooks
into the first town themselves (the hiring-man on the green on day 2; the carters' tale on day 3), and their word
modules import the site's exports, so neither can wait as written.

## Risks

- **A deferred module's rules that should already have run.** A rule heard anywhere, a pressure falling due, or a
  person acting on the company makes a placement unfit (PendingPlacements.unfit; the raiders are unfit: their folk act
  on the company). What remains is a fact written far off before its take-up, which the catch-up writes later: the
  walk's line 37 listed `tinker3Master__closedUp(party)` among its changes in the eager world and not in the lazy one;
  nothing the company is told or offered differed, and the world was the same from its take-up on.
- **Save and restore of a partly activated world.** Kept already: the state's `held` and `neared` (a game kept holds
  what it still holds back, and its transcript replays the take-ups by `take-up:<ids>`). A kept country made before a
  kit was marked holds nothing of it: harmless, and the cache key now carries the offered units.
- **Prices and stock read across the country.** The toll raises the meal where its road runs; a reading of prices
  country-wide would differ before its take-up. Not checked here beyond the walk (whose rows and words held); a spec
  should hold it once the toll is marked.

## First measured (the five far kits marked, before OR-8742; a loaded machine; four of each side, p50)

The machine was loaded (the warm start read 4.4 s, not 3.2), so read the differences:

| Reading | main | kits held | Fall |
|---|---|---|---|
| To the first frame, warm | 4372 | 4178 | 194 (4%) |
| Composing the world, warm | 2527 | 2375 | 152 |
| To the first frame, cold (CI's shape) | 7323 | 6603 | 720 (10%) |
| Composing the world, cold | 3896 | 3501 | 395 |
| Installs, cold | 2619 | 2330 | 289 |

## Built (19 December, the same branch)

1. **The paintings independent of activation (OR-8742).** Which placements may wait is read once, the country
   installed, the same in a life that holds them back and in a world installed whole (PendingPlacements.mayWait, the
   state's `waits`); Sittings paints their people after everyone else, from what the rest leave, each placement apart
   from the others (two far placements may share a painting where it is the best fit for both: the price of no face
   depending on which woke first). The golden walk's digest stayed main's byte for byte (only the tower and the
   second den may wait there yet). OR-8742's acceptance is met by the spec below.
2. **The tinker and toll-road kits marked lazy (OR-7850).** Held from the golden walk's life: the toll and tinkers 1,
   2, 3 and 5; taken up on the way at s5 (line 34) and s4 (line 48); tinker 1 (21 hexes) still held at the end. Proved
   beside s0's spec (test/lazy-placements-s0.test.ts, CI's suite: no new file starts a whole world), against Iscoed
   installed whole: each held placement fit to wait (unfit: none); at every step the same rows, words, place, hour and
   company (LazyProof.seen, and what the runner tells but the agents' `changed` list); every face one all the way and
   the same as whole; each placement taken up holding at the end what the whole world holds of it (LazyProof.owned).
   Against main, the golden walk moves in two places only: the traveller's face, once, for the whole walk (the medium
   becomes the encyclopedist, as in the world installed whole), and line 37's `changed`, which no longer lists the
   master tinker's shutting up shop 19 hexes off (written at her take-up, line 48).

   The start, interleaved, four of each side, one process a start, a quiet machine (p50, every run of a side inside
   the other's range):

   | Reading | main | kits held | Fall |
   |---|---|---|---|
   | To the first frame, warm | 3078 | 2967 | 111 (3.6%) |
   | Composing the world, warm | 1764 | 1658 | 106 |
   | To the first frame, cold (CI's shape) | 5936 | 5672 | 264 (4.4%) |
   | Composing the world, cold | 3191 | 2973 | 218 |
   | Installs, cold | 2152 | 1978 | 174 |

## Built (19 December, lazy2-1219)

3. **A placement's word held apart from its body.** Those who tell of a kit's placement in its inns (KitWord's
   tellers, `Placement.tellers`) are offered to wait each on its own (a `LazyUnit` marked `word`), whether or not
   their placement may: they hold no one, and what they say is read only in their own inn. Their lead (`leadsTo`) and
   the place's name stay installed, since they are read wherever the company learns of the placement. A word unit is
   not among those that may wait for the paintings (`PendingPlacements.mayWait`): counted among them, it moved the
   tinkers' apprentice's face (journalist to navigator) by the shares' count. The golden walk's life holds the raiders'
   two tellers (s5 and s4, 14 and 19 hexes) and takes them up at s5 and s4; s0 holds the same two.
   The oracle: every command's record (`campaign.history`, one line a command) over the golden walk lazy and whole and
   the lazy placements' fixture lazy and eager, byte for byte main's; WalkedFaces' every face and step the same, lazy
   and whole. The start: within the machine's noise (two word modules, about 16 to 36 ms cold each; interleaved six a
   side on a loaded machine, warm 3619 -> 3576 ms, cold 7058 -> 7103, installs cold 2560 -> 2454).
4. **A placement held back contributes nothing** (the reframe's fifth step): `LazyProof.contributed` (its people
   acting, its rules, its entities, facts and measures, any row offered that names it), held empty by
   test/lazy-placements while the fever, the bell and the fold wait, and not empty in the world installed whole.

## What the howe and the arcology need (found 19 December)

Their first-town hooks are not word alone: they read the body's running state. The howe's hiring-man arrives on the
first green on day 2 (an actor of the body), and the green and the taproom then follow its raid (`raid_done`,
`howe_overrun`, the crew's `stirDay`); the arcology's carters' tale (day 3) teaches the body's own rumour, its bill on
the first taproom waits on `rivalStage(house) >= 8`, and its scenario word (word10, at the first town) imports the
body's facts and asserts `leadsTo` and `revealedBy`, known from the first frame. So neither site can wait for its
approach: only until its first hook could fire, which is a time, not a place. A split into word modules that import
nothing of the site would change what the first town says (an authoring and design call), not only where it is
installed.

**Tried and taken back: every offered placement held through the first frame.** With the hold's distance at zero, the
golden walk's life held the factors, the den, the arcology, the howe and the fourth tinker too, and took them up
between frames before the first command (`PlaySession.takeUp`, as the page's host does) or after it (the runner).
The start (start-stages, four a side, interleaved on one tree): to the first frame 3410 -> 3103 ms warm, 6532 -> 5771
cold (installs 2262 -> 1576); but the first act, in a client that takes nothing up between frames, 216 -> 701 warm and
214 -> 1435 cold, more than the start saved, since each placement taken up projects everyone again (five projections
against one). The record was the same over all 65 entries modulo order, never byte for byte: a placement taken up is
appended to the world, so the first command's changes listed `withheld(arcology__bronze_ring_set_mirror)` after the
adit's seam, not before it. Not landed.

## Built (19 December, takeup-1219)

5. **Take-up in the world's order.** Each module held back keeps its slot as the world is assembled (JoinOrder: the
   module, definition, world and creatures as they stood where it would have been installed, and its rank in the
   installation's order). Taken up, what it brings is set after what the world held at its slot and holds still, and
   after what was placed before it from an earlier slot, not after everything: its installation, entities,
   relations, rules, acts, observations, kinds, actors, creatures, facts and measures (World.placed, WorldPlacing);
   and what it declares that a module after its slot brought first (the wand a part's cache holds, which the den
   declares: the world whole had it where the den joined). The names the world held stand where they stood after a
   catch-up (the clock wound back to catch a placement up had moved the watch after every name written since). Where
   the last module of all is held back, everyone is projected and settled after the loop, as after what would have
   come before it. A game opened again keeps no slots, and takes up after everything, as before (the next step below):
   so a world made ahead, taken up in a new process, now differs from the world drawn from the first take-up on (the
   golden walk from line 33: test/start-snapshot-world, red on CI 49615449030). Not landable until slots are kept.
6. **One projection per take-up.** Placements taken up together are installed in the world's order and projected and
   settled once, as the last is in, then each caught up (each had projected everyone again).

   The oracle (every command's `campaign.history`, one line a command, before and after): the golden walk whole and the
   lazy placements' fixture lazy and eager byte for byte as before. The golden walk's life moved toward the walk
   installed whole: every order difference of its take-ups (s5 at 34, s4 at 200: the order of `resolution.world` in
   15 commands) is gone; what remains is where a far placement is caught up (the cell key the master tinker's catalog
   brings, the tinkers' people at their greens, the order of what a catch-up wrote: one command). And the five near
   placements held at the start and taken up before its first command, between frames or within it (tried below),
   give that life's record byte for byte, all 65 commands.

   Its cost (one process, warm, the five near placements taken up at once between frames): 552 ms, of which the
   installs 256 (load 156, prepare and populate 100), one projection 51, the rules settled 39, what is perceived 29,
   placing them 81 (the lists 38, the world 34). Read by identity where a join appends, by key only where a part set
   its own among its host's (the first cut read every list by key: placing 295 ms, the take-up 807).

**Tried again and taken back (takeup-soon-1219): every offered placement held through the first frame.** Those nearer
than two hexes held too (`soon`), taken up between frames where the page's host takes up what is due, or before the
first command where nothing took them up between (PlaySession, no step of its own). The golden walk's record was its
life's byte for byte, its first frame and the frames of its first twenty lines the walk installed whole's, s0's first
frame and first watch its eager life's. The start fell on CI (the quality job on 037256b8b: to the first frame 4240 ms,
main's nightlies 5161 and 5497; startRatio 1073, main's 1500 and 1374, the baseline 1363; the first act answered 4408,
main's 5299 and 5654); locally, interleaved six a side on a loaded machine, to the first frame 4758 -> 4449 ms warm and
8802 -> 7368 cold, the take-up between frames 836 warm and 1923 cold, the first act after it 286 -> 363 warm and
304 -> 347 cold (without a take-up between, 1084 and 2032). But the world before the first command lacks them, and
much reads it there: the lazy fixture's drover, on the green the company begins on, missing from its first frame; the
notice by Gatesend's well and Hesper Lowe at the old pump likewise; the weir mage's bands of the first hour reckoned
without the drowned crew, and the fights that cost; the page and the terminal no longer alike (the page's take-up a
step of its own, the terminal's within its first command: travel as an engine question, the browser and the terminal
from one checkpoint); and a world made ahead or a country kept on disk, opened again with them held and no slots
(Set out now on a world made ahead, a life begun into a country kept; its first act 465 -> 1720 ms locally). Fourteen
specs red on CI 49608200192. Not landed. What it needs: a placement held through the first frame only where nothing
before the first command reads it (none of its places where the company begins or seen from there, no band of its in
the first hour's reckoning), the take-up a step in every client alike, and slots kept with a game.

## Built (19 December, takeup-1219, the fifth batch)

7. **Slots kept with a game.** JoinOrder's slots are kept with the save (`joins`, KeptJoins), each list and each
   name of the world by what it held at the slot and holds still: runs of places among the game's own entries
   (WorldSlots: read in step while the two are the same), an entry no longer held by its key's fields, and the ranks
   of what was placed before by key (an entry of the world by its name and key, an initial fact by its place; a
   semantic record never, since no game keeps one). Opened again, each slot is found among the game's own entries, so
   a world made ahead taken up in a new process, a country kept on disk or a game kept in the page takes up what it
   holds back where the game never kept would: the golden walk drawn and taken up from its world made ahead answer all
   58 lines with the same digests (test/start-snapshot-world's walk, red before), and a game kept, opened and kept
   again is the same save (test/country-lives, test/save-restore-loop). A slot taken up is let go, and a game keeps
   nothing once it holds none. Its cost: about 80 KB of the golden walk's 12.7 MB world made ahead; a save 1.5 to 10
   ms more (5 on the mean; the first, 45), what was read of a slot held with the slot until its lists and names move.
8. **What is near held through the first frame, where a life asks it** (`Assembly.lazy` 'frame': the page's lives,
   and the terminal's, which begin through the page's host; PlayTool's `--frame`, the quality gate's start). Every
   placement offered to wait that lies nearer than two hexes is held too (PendingPlacements.soon), and its people are
   painted after everyone else, as a far placement's are (mayWait), so that no face changes as it is taken up. Those
   the first frame reads (any of whose places is where the company begins, or where a way offered there goes) are taken
   up before it, at the end of the world's assembly (PendingPlacements.framed: the lazy fixture's drover on the green
   the company begins on); the rest by the session's own step, `take-up:<ids>`, taken once whoever asks first and never
   within a command (PlaySession.soon): by the page's host at once after the first frame, as what is being taken up
   (EngineTakeUp.soon: a command, a keep or a grant waits for it, and the country beyond a journey's march-stone is
   drawn only after it), else before the first step asked of the session, whatever the client (the terminal, the
   runner, a hand pressing at once, or a game resumed from a checkpoint with no frontier of its own, which takes them
   up from where its world was drawn in this process: PendingPlacements.assembled). Every client's transcript and
   world are the same. A world made ahead keeps them as made, with its slots, and is taken up between frames after its
   first frame. Lives begun without asking it (the specs', the instruments' and the world gate's PlayTool starts) hold
   as before: the first hour's bands, a first frame on a placement's green and the like are read of a world whole near
   its start, as ever.

   The oracle: the golden walk with `--frame` holds the factors, the den, the arcology, the howe and the fourth tinker
   through its first frame (none is read by it: the company begins in the adit), takes them up by its first step, and
   is the same life: its first frame and first twenty lines' frames, its faces, and the record after every command
   byte for byte the walk held back as before (test/lazy-placements-s0). The golden walk whole and lazy and the lazy
   placements' fixture lazy and eager are byte for byte as before; the golden walk lazy still differs from the walk
   installed whole in one command's order (59, `wait_for_dark`: the risen at the tower's hall and the household at the
   howe's gallery, where a far placement's catch-up writes after what the world wrote since the watch it caught up).

   The start (out/oracle/stages.ts, a process a start, interleaved with main, six a side, p50): to the first frame
   3263 -> 3036 ms warm and 6382 -> 5489 cold; taken up between frames 595 warm and 1275 cold; the first act after it
   224 -> 225 warm and 209 -> 231 cold (without a take-up between, 784 and 1759, five a side). On CI, the quality job
   (49630612344, 49635204768): to the first frame 4386 and 5319 ms (main's nightlies 5161 and 5497), startRatio 1102
   and 1139 (main's 1500 and 1374, the baseline 1363), the first act 4485 and 5542 (5299, 5654); a world made ahead to
   its first frame 385 and 411, its first act 613 and 666 (main's 388 and 347, 603 and 561), what it holds through
   the first frame taken up between (717). Its p95 journey leg read 202 and 232 against main's 62 and 110 (the
   baseline 91), where the walk's legs locally are main's (p95 266-346 against 280-343): not yet explained.

## Built (19 December, cold-1219: the cold start measured and cut)

The owner, 19 December: "cold start is still at 7s?" (main's quality job 49646981495: to the first frame 7310 ms;
the country drawn 2769, the campaign composed 3827, of which installs 2676; other runs 5.2 to 5.5 s).

**Measured first** (out/oracle/parts.ts: one start as the quality gate's, `--frame`, every Costs note by stage and id;
cold is an empty parse store, as CI's quality job has, not `KYRIE_PARSE_STORE=0`, which keeps clones in the process
instead of writing; CPU profiles beside). Locally, on a loaded machine (read the shares, not the times):

- The country drawn: the country's module written (RegionWriter: its lines 510 ms warm, the company's part 183, laid
  out and parted; written once, not twice), the kits placed (Composition.expand, 0.6 s warm, 1.3 to 1.9 s cold: their
  Kyr parsed), the drawing 0.3 to 0.5 s. Cold, the writing's template shapes are parsed afresh (1.5 s of ohm). Every
  line the country writes is installed as the one `region` module the first frame stands in; none of it can wait
  without splitting that module (not done here).
- The installs: canon, region, region-company (who comes), and of the placements drove 389 ms cold, gate 333, pans
  147, raidersFolk 141, shore 79, the words 30 to 75 each. Only the adit (where the company begins) and the life's own
  modules are read by the first frame; the drove cannot wait (the origin imports it).
- Not parsing at all: an empty store's writes. Every parse, shape and check written to disk within the start (some
  3,200 files: 1.0 to 1.3 s locally), and the checks' table written whole at each turn of the loop (16 times, 507 ms).

**Cut:**

9. **The store written once writing rests** (ChecksKept.rest, ParseStore.rest: 250 ms after the last given, or at the
   process's exit), never within the start: the checks' table twice, not sixteen times; each parse still copied as it
   is given (its serialization), only its file waits.
10. **What waits only through the first frame** (`LazyUnit.frame`; a scenario's or kit's `lazy: 'frame'`): held where
   a life holds through the first frame and never until neared, so the lives that do not (the specs', the
   instruments') are as before. Marked: the first town's goings-on (iscoed-pans, -gate, -evening, -shore) and the
   raiders' hold and the price on them (the raider-hold and bounty kits), the raiders' tellers waiting apart as before.
   Taken up with the rest before the first command, in the world's order, so painted where the world installed whole
   paints them (not among `waits`: painted after everyone, the walk's frame life gave a hobb under the first town a
   face the life held back never showed). The golden walk's life installs at its start only the canon, the country,
   the drove and its word, the adit, the life's own and who comes (10 installs, main's 21).
11. **The terminal's play on a world named** takes up a world made ahead where one is (TerminalAhead.open), as its
   title does. The page (EngineAhead: a world made ahead for the choices, else the seed's country made ahead) and the
   terminal's title already did; PlayTool's named lives and the runner keep their fixed starts.

The oracle: the record after every command (`campaign.history`) byte for byte main's over the golden walk lazy, whole
and `--frame` and the lazy placements' fixture lazy and eager; the first frame and the first twenty lines' frames of
each the same; LazyProof.contributed empty at the first frame for every unit held (and not for the world whole).

The start, interleaved with main (five a side, a process a start, p50, a loaded machine): to the first frame warm
4189 -> 3716 ms and cold 9137 -> 7109; installs cold 2812 -> 1729; the campaign composed cold 4237 -> 3133; the first
act 305 -> 288 warm, 303 -> 284 cold; the take-up between frames 727 -> 1254 warm, 2515 both cold. On CI's quality job,
two pairs dispatched together: to the first frame 3678 and 4035 ms against main's 4616 and 4957 (installs 10 over the
start, 885 and 880 ms, against 21, 1351 and 1397; the country 1745 and 1994 against 2058 and 2241); startRatio 1013 and
982 against 1181 and 1203; the first act 3788 and 4143 against 4723 and 5078; a world made ahead 342-374 to its first
frame, as before. (The heap kept a turn fails its band on main and the branch alike.)

## Measured (19 December, split-1219: the start as the page ships it, and the country's module)

12. **The gate's start read with the parses the page ships** (the lead's call; scripts/quality/shipped-parses.ts). The
   page's build parses what every new world asks (ParsePack: the seeds of its pool drawn a process each, what two or
   more parsed alike) and the page asks it after the browser's own store, so a player's first start never parses the
   shared rules, the kits and situations or their templates' shapes. The gate's start and first act are now read so:
   the pack made as the build makes it (scripts/site-snapshots.ts whole, its processes from nothing parsed, a store of
   their own, KYRIE_PARSE_DIR), kept by the engine's content hash, given to the walk's process after what it keeps.
   The start with no pack and nothing parsed kept (a process of its own) is read beside it as `packless` and
   `packlessFirst`, reported, never a gate nor in the baseline (QualityBands.reported). Measured, from nothing parsed:
   locally 5264 and 5290 ms without the pack, 4403 and 4475 with it (parses within the start 121, 1.55 s, against 85,
   1.04 s); on CI's quality job (49692412084) 4670 without and 4100 with, in one job. The pack takes about a sixth
   of a cold start, not the three seconds supposed: what it leaves parsed is the country's own module (its 26 files,
   seed-made, which no pack can hold), the dominant parse that remains. The record and every frame are as before
   (the oracle below: no engine change).

13. **The country's module, measured** (the golden walk's Iscoed; out/split: the module's files dumped, each
   declaration's section by its provenance, every reference between sections by the ids it names). 5,630 of the
   world's 7,660 entities, 811 of its 974 rules, 958 of its 1,103 acts; installed in 251 ms warm, 538 cold with the
   pack (region-company 151 and 261 beside it); its 26 files some 1.1 MB as Kyr. By share of the module's text:

   | Section | Declarations | Share | Referenced by an earlier line |
   |---|---|---|---|
   | region-growth (what grows on the land) | 2,091 | 21.9% | none |
   | region-tracts (the open country's cells and ways) | 1,499 | 14.2% | none (rovers, meetings and animals after it) |
   | deep (the deep sites' rooms) | 570 | 12.2% | marvels |
   | work (the makers' works) | 352 | 6.2% | marvels, renewal, stock |
   | borders | 119 | 5.7% | sights (forward), tracts |
   | community (the towns' people) | 325 | 5.2% | quarters, errands |
   | region-weather | 322 | 4.2% | none (the sky it moves is read by growth, works, sights, borders) |
   | the rest (settlements, roads, zones, sites, fellows, traffic, meetings, rovers, quarters…) | | 30.4% | |

   What the first frame and the first act show name only the company's part (the adit's rooms, the torch: 4 and 5 of
   the country's ids, none of its own sections'); the company's part names 62 of the country's ids (the towns and
   their people, sites and works, the sky, a quarter), none of growth, tracts, the deep or weather's rules. What the
   rules settled before the first frame read of those is for the oracle to say, a split's proof.

   **Why it was not cut here.** Three things the split must answer, each found by trying it against the oracle:
   - *The module refers forward.* A part installed under the country (ModuleExtension) is compiled against what the
     country declares, never the reverse, and the country's earlier lines name what later ones declare: the towns
     name the roads' ways (`at(s3_r2_goat, s4_s3_way)`), growth, works and borders the sky the weather declares, the
     shops and the stores the quarters laid out last (`connects(s1_shop_door, s1_shop, s1_q_market_way)`), the
     quarters the general store. So no run of the files is a part as written; what can wait is the sections nothing
     earlier names (growth, tracts and what follows them to the economy, weather's rules), which lie apart in the
     module's order.
   - *The record reads the module's order.* Moving the country's far-only lines after the rest, in one module,
     changed three commands' record (the order of the kinds a recruit is proficient in: the kinds first named by the
     stores). Moving the block from the tracts to the economy after the stores and quarters, in one module, left the
     golden walk's record byte for byte. So a part held must join where its lines stood, entry by entry, or the
     writer must write the parts that may wait last in every life (a change of order whose record is the oracle's).
   - *A part is not yet its host's own files.* That block installed eagerly as a part under the country, after it,
     gave the same facts in another order in 14 commands: the kinds it names joined before the kits' (`bell`,
     `toll_silver` ahead of `bell_teeth`), and a kit's sight perceived before the drove's. ModuleExtension holds what
     a part declares and draws to its host's; the order it joins in is not yet the host's.

   The cut, in order: (a) the writer writes what may wait (growth, tracts and after, weather's rules) as its last
   lines in every life, the oracle holding the record; (b) a part joins its host in the order its lines would have
   (its kinds and observations where the host's own files would put them), proved eagerly first; (c) that part
   offered to wait through the first frame (LazyUnit.frame: taken up between frames, its rules unrun until the first
   command), and only then until neared, for the sections whose rules are not heard anywhere (weather, traffic and
   rovers are). The saving is bounded by the module's install: about half of it, some 130 ms warm and 270 cold with
   the pack; the country's writing (510 ms warm) stays within the start while the kits' placing reads every line of
   it (Composition.region).

## Taken in the owner's order (21 December, start-1221)

The owner's review of 21 December (asks/2026-12-16-arch-review-and-hang.md, item 5): "1. Activate deferred placements
in canonical world order. 2. Batch all placements due at the same boundary. 3. Project once after the batch. 4. Add
declared time-based activation for early hooks. 5. Split local hooks from distant bodies where authorially honest.
6. Reuse the prepared country in the browser worker. 7. Measure first frame and first act together."

14. **1 to 3 stand built** (5 and 6 above: JoinOrder; a take-up's placements installed in the world's order and
   everyone projected and settled once, after the last). Nothing held the batch to one projection; now
   test/lazy-placements does (OR-9362): every take-up between frames in the fixture projects once (Costs' project),
   one of them several placements together. The golden walk's first take-up is twenty modules and one projection.
15. **4, built and refuted** (OR-9360; the branch start-1221-due, not to land). A scenario says the day its first hook
   in a first town may fire (`ScenarioManifest.due`: the howe 2, the hiring-man on the green; the arcology 3, the
   carters' tale), and where the life holds what is near through the first frame, that placement waits past the first
   act (PendingPlacement.due): taken up between frames once the day is six hours off, or a place it binds is where the
   company stands or where an offered act goes, else after the command that brings either. The golden walk's life takes
   them up between frames before its line 14 (the green offered at the adit's mouth). Interleaved with main, three a
   side, warm, the machine quiet (quickest): the first frame 2494 -> 2498 ms, the take-up before the first act 791 ->
   566, the first act after it 258 -> 228, the first act pressed at once 3553 -> 3312. The record oracle (every
   command's `campaign.history`, the walk as the page plays it, what is due taken up between turns) refutes it: three
   commands differ from the walk installed whole, each a projection over what the held modules declare, not anything
   their rules did. At command 0 the torch lit retracts `withheld(arcology__bronze_ring_set_mirror)` (a sight of the
   arcology's, far off at its ruin, retracted as the company's torch is lit in the adit); at command 4 Dai joins
   proficient in every item kind of the world, the howe's eleven among them (`howe_salt_kind` to `paykey_kind`, and
   `holy_water`, which its priest gives), and at 11 leaves so. Taken up, everyone is projected and the world converges;
   the record of the commands between does not. The howe alone differs at 4 and 11 only. So the precondition comes
   first: what a held placement declares read by nothing before it is taken up (proficient written for the kinds a
   member owns, its one reader being equip_item; the mirror's sight read where the company stands).
16. **5 and 6 not begun here.** 5 is the precondition of 15 for the howe (its kinds are not a hook, and a module of
   kinds alone would carry `holy_water` only by naming it, which is not authorially honest); 6 is the page's worker,
   which this machine cannot measure (no browser runs locally).
17. **7, built** (OR-9361). The gate's first act had left what the world held through the first frame to the reading
   between (counted with the reading, not the turn), which a press at once waits for (EngineTakeUp.soon). The gate
   now reads `atOnce` beside `start` and `first`: the start, that take-up and the first act (StartTogether; held from
   its first CI baseline, and on the health page against the first act's 1.5 s). start-stages `--frame` reads the
   same in a process a run, and fresh-start reads the first frame, the take-up (`--frame`) and the first row's act in
   one process. Locally, warm, quiet: to the first frame 2494 ms, the first act read first 2752, pressed at once 3553.

   Read so, what the page holds through the first frame is not yet a gain for a press at once (OR-9363). A process a
   start, quickest of three, held (PlayTool's --frame) against none: the golden walk warm, to the first frame 3010 ->
   2473 ms, to the first act pressed at once 3168 -> 3684; s0 drawn fresh (fresh-start.ts), the first frame 4633 ->
   4074, the first act 4829 -> 5190. The take-up costs nearly twice what the same twenty installs cost within the start
   (its placing by JoinOrder 170-250 ms, a second projection and settling 90-110, the installs one at a time), and the
   start saves less than it holds. The next cut is the take-up's own cost, before any further deferral.

## The take-up's own cost (21 December, takeup-1221)

18. **Measured by part first** (start-stages `--frame` now reads the take-up by its Costs: `take-up: install`,
   `prepare`, `populate`, `join`, `project`, `rules settled`, `caught up`, `names placed`, `screen`; `join` is
   JoinOrder.place, `caught up` and `names placed` PendingPlacements' own). Against what the same twenty modules cost
   within the start (the eager start's stages less the held start's, interleaved): their loads alike (some 260 ms
   either way, module by module), and populating alike; what the take-up pays beside them is JoinOrder's placing
   (160-200 ms), the joins after a placement indexed afresh (prepare 85-100 against some 55), and the next frame read
   between (the screen, what is perceived, the attention: some 150 ms, which the first act pays back in part: 120-170
   against 165-185 whole; skipped, the act costs 280, measured, so it stays).
19. **Cut.** A list a placement reorders keeps its index (KeyedList.moved: the next install's union and admission had
   indexed the world's entities, rules and acts afresh, each placement); what JoinOrder reads of the lists it places is
   kept from one placement to the next (JoinLookups: each entry's key made once; the entries a module declares that
   stood before it found by key in an index caught up with what was appended, not by reading the list whole; a slot's
   list read where the longest list it begins has each key, not made a set); the facts a placement writes read from
   what was written over the base its world shares with the one before (SharedFacts.written: 4,900 keys of the 126,000
   facts of the names a take-up touches), and those names read whole once, not through their iterator. The oracle
   (out/oracle/record.ts: every command's `campaign.history` of the golden walk whole, lazy, `--frame` as the runner
   takes it up and as the page does, between frames) is byte for byte as before in all four, and the lazy fixture's
   spec holds. Each shortcut answers as the whole reading does, held over seeded draws (test/small/join-lookups,
   test/small/keyed-list, packages/kyr-lang/test/shared-facts).

   Interleaved with start-1221, a process a start, warm, quickest of four, the machine quiet: JoinOrder's placing
   160 -> 133 ms, prepare 85 -> 59, the take-up's parts together 652 -> 595; the take-up between frames 881 -> 874, the
   first act pressed at once 3520 -> 3479 (the walk whole, to its first act, 3139-3170). Not yet the installs' cost
   within the start: what remains is the placing itself, which writes every list and every name a module touches
   afresh (lists of 11,000 entities and 24,000 initial facts, names of 24,000 `at` facts), once a module, twenty times a
   take-up. Placing once a take-up asks the installs after the first to read unplaced lists, and what they write
   follows what they read (a recruit's proficiencies in the catalog's order, OR-9360): not tried here.
20. **15's precondition, built** (OR-9360). What a member could wield is said of the kinds they carry (CreatureFacts:
   belongings.kyr's equip_item, its one reader, equips what a member owns), not of every kind the world holds; and the
   Numbered House's mirror is withheld only where the company stands at its ring (`when capable(party, light) and
   at(party, reckoning)`), not wherever its torch is lit. Every world's record moves once (the kept trace re-pinned:
   it comes where it came). The oracle over the golden walk: held through the first frame (`--frame`), its record now
   differs from the walk installed whole only where a far placement's catch-up writes (the walk's lines 36, 37, 46, 47
   and 51, counted from 0, as before), no longer at 4, 12 and 29 (a recruit's proficiencies). With start-1221-due's commit (d67bb9aaf)
   applied over it, the howe and the arcology held to their day and taken up between turns as the page takes them up,
   the record is the same: the three commands that refuted 15 (0, 4 and 11) are the walk installed whole's. That
   experiment, measured over this (interleaved, warm, quickest of three): the take-up between frames 876 -> 621 ms, the
   first act pressed at once 3567 -> 3323 (the walk whole, 3139-3170).
21. **15, landed** (the lead's call; start-1221-due's commit over 20, takeup-1221 rebased on main). The runner and the
   terminal, which take nothing up between frames, take what is due by the session's own step before the next
   (PlaySession: PendingPlacements.dueNow, as between frames, six hours ahead), not after the command that brings it,
   whose own record had lacked it (the arcology's spring at the green, line 13). The oracle in all four ways (whole,
   lazy, `--frame` as the runner and as the page play it, what is due taken up between turns): only lines 36, 37, 46,
   47 and 51 differ from the walk installed whole, as before. Against main (interleaved, warm, quickest of three): to
   the first frame 3017 -> 2991 ms, taken up between frames 1210 -> 680, the first act pressed at once 4390 -> 3808
   (the walk whole, to its first act, 3400-3531).
22. **The press before the batch** (26 December, press-1226; OR-9363). What waited through the first frame need not be
   taken up before a command that asks nothing of it. PendingPlacements.first says which: an act done where the company
   stands, none of the batch there, over within the life's first hour. TakingUp.before lets it through, in every client
   alike, and the batch is then taken up as one taken up late is, caught up through the watches it waited. It stays one
   batch: split by where its stories stand, a press into the green took 8 of a1's 11 and paid 0.3 to 0.5 s more after
   it. Two bounds were found by trying. A wait for the dark comes out otherwise (who travels the roads by then), so the
   first hour is the limit; and a way gone by met someone in the adit whose painting changed once the town's people were
   in the world (test/lazy-placements-s0), since a story that waits only through the first frame is painted in the
   world's order, not after everyone (PendingPlacements.mayWait). Painted last, a way could go first as well, at the
   price of the town's people being painted from a share of the paintings. On a1 a toll's price in two towns further on
   is written a watch later than with the batch first, and the world is then the same.
   The page gives the batch up at its next module for such a press, and has to turn its loop to hear one at all.
23. **The checks after the first page** (26 December, frame-1226; OR-12320). Each part of a start was asked how much
   of it the first page reads. Of what is made, the checks were the largest part that nothing reads, 434 ms (297 to
   837), and the only one that could leave the wait without coming back at a press. They are made after it in 38 to 66
   steps, 0.4 to 0.75 s in all, the longest 138 to 200 ms: the country's own module, which is one pass, and a press
   that lands in it waits for the rest of it, once a life. Next largest, by the same question: 392 to 505 bodies made
   for the 2 the page tells of, with their facts some 0.25 to 0.4 s, which every command then reads (25); and the
   country's own text, whose growth and open tracts are 36% of it (13 above) and are read, before the first page, only
   as the map of ways and distances (tried, and not built: 24).
24. **The far country after the first page: measured, and not built** (27 December, country-1227; OR-12322). The bar set
   beforehand was 300 ms or more off the first frame at the median, and no press median worse by more than 50 ms.

   *Reads, counted over a1, kite, s0 and a new prince.* The country's module declares 5,600 to 6,100 things with
   28,000 to 34,600 facts, and the first page reads them 227,000 to 294,000 times. The figures by reader are estimates,
   the asker being noted at one read in 500.

   | Written by | Reads | Read by |
   |---|---|---|
   | region-gates | 35,600 to 43,100 | what may be done and what refuses it: the needs of every act |
   | region-tracts | 25,600 to 44,100 | the outsides of sites (11,000 to 18,500), the chart (2,500 to 6,500), the ways |
   | settlement-writer | 30,700 to 42,300 | the same acts' needs, the company's page, the paintings |
   | region-growth | 11,000 to 15,100 | lists of everything by its type, its name and its place; none of it is shown |

   *What each part costs, by never making it* (a process a start, the two sides in turn, pair by pair). This is more
   than holding it could save.

   | Never made | First frame sooner, median (range) | Pairs | The first page |
   |---|---|---|---|
   | growth | 114 ms (-1877 to 3579) | 13 | the same |
   | what the four other towns' keepers tell of the countries beyond | 78 ms (-785 to 817) | 24 | the same |
   | every stretch of open country, with whoever is met there | 310 ms (-3267 to 4365) | 13 | marks and ways missing |
   | the first two, and the stretches over 5 hexes from the first town | 530 ms (44 to 3550) | 24 | the same |

   The last is not a saving to be had. The kits are placed against the country's lines, and with the far stretches
   unwritten a1's raiders hold another road. So the lines must be written first, about 100 ms of it, and only their
   filing, reading and installing can wait.

   *The trial, by hand.* The country written whole and filed without the growth and the stretches over 5 hexes away
   (2,554 to 3,110 of its 8,282 to 9,006 lines), those installed as a part under it (ModuleExtension) once the page
   had nothing else to take up. The first frame came 245 ms sooner at the median (69 to 1344), 4128 ms to 3898, sooner
   in all 8 pairs, two a life, at load 6 to 9; in four of the pairs the held side always went first. The way into the
   town pressed at once was 101 ms quicker (384 quicker to 23 slower, 4 pairs). The other presses were not timed: the
   trial was stopped here, since it fails without them.
   - *The join is one pass of 201 to 567 ms.* Made with the held stories, the way into the town waits for it, at
     several times the 50 ms allowed. Made after them, only a press that lands in it waits.
   - *Made after them, the pages change under a hand that presses on.* From kite's second page someone wears another
     portrait, the paintings being shared among everyone the world holds, and one mark is missing from the map. The
     ten pages of a1, s0 and the prince read the same. The digests cannot agree while some 5,400 to 6,400 facts are out.
   - *At rest the world is the same, in another order.* Every entity, act, rule, observation and fact of the whole
     world is there in all four lives. The digest agrees but for its last part, the creatures in their order: a part
     joined under its host has no slot of its own (JoinOrder), the third obstacle of 13.

   It would take a slot for a part under its host, paintings shared among people not yet made, the map's far marks
   drawn before their stretches, and a join in more than one step: four changes for about a quarter of a second.
25. **Creatures' bodies made as they are first read: not built, since every command reads them all** (27 December,
   country-1227). Making them takes 184 ms of a start and projecting their facts 114, the two together 292 (222 to 898;
   medians of 61 starts over a1, kite, s0 and a new prince). The page tells of two of them, so they looked like work
   that could wait. Whose health or level is asked was then counted, by reader:

   | Asked by | a1, of 392 | s0, of 506 |
   |---|---|---|
   | to the first frame: their facts projected (CreatureFacts) | 392 | 506 |
   | an hour waited: the digest of its step (Digest.of) | 392 | 506 |
   | an hour waited: whose condition runs on with the watch (FieldUse) | 392 | 506 |
   | an hour waited: every other reader | 1 to 6 | 1 to 6 |

   FieldUse asks everyone again only once some creature's record has changed. The digest is taken as every command
   closes, and reads each creature's health, level and experience each time. The world's key in it is summed over every
   fact too, those projected of a body among them, so no body can be missing when it is taken. Bodies left for later
   would all be made by the first press: some 0.3 s on an hour waited, which takes 0.15 to 0.18 now, against the 50 ms
   allowed. The digest would have to change first, and a replay and a game opened again are checked by it.
   Since 28 December (OR-12938) the digest, the clock's conditions and a commit's owners of things each read again only
   the creatures written since they last asked (EachCreature, ItemOwners), and an hour waited reads those it moves. The
   digest's words are what they were, so no record changed. What still needs every body is its facts, projected at the
   start and summed in the world's key.

## Restoring the lists of deferred placements (r5, OR-7850)

When several placements wait at the same point in a declaration list, their slots
can share one copy of that prefix. KeptJoins uses the source array and end index
as the key for a single opening. It copies the prefix even when it spans the
entire array, so the live list stays separate. Disjoint runs and removed entries
still use the full reconstruction. test/small/join-lookups checks those boundaries.

[Job 156756061628](https://github.com/jweissman/kyrie/actions/runs/50795452033/job/156756061628)
opened one golden snapshot with near placements held through the first frame.
The diagnostic alternated the prior flatMap and the new reader in one Bun process
with collection before each opening. The first frame, first answer and history
matched on every run. The independent full walk in test/start-snapshot-world and
the nine test/lazy-placements cases also passed.

| Reader | JoinOrder.restored ms | Open through first frame ms | First act pressed immediately ms |
|---|---:|---:|---:|
| Prior | 14.90 | 317 | 1336 |
| Shared | 4.22 | 161 | 908 |
| Shared | 4.39 | 161 | 817 |
| Prior | 10.68 | 171 | 859 |
| Shared | 3.98 | 162 | 858 |
| Prior | 9.68 | 171 | 912 |
| Prior | 12.44 | 176 | 850 |
| Shared | 3.85 | 171 | 831 |

The 31 slots reference 801,043 entries in their module, definition and creature
lists. Counting each array once gave 801,043 before and 349,932 after. This
counts references, with no estimate of heap bytes. The first run includes warmup
and the first-act ranges overlap. Browser startup and the quality baseline stand
on their own measurements.

## The next deferrals, in order

1. A far placement's catch-up written where the world installed whole wrote it (the order of command 59 above): what
   its rules write at a watch set before what the world wrote after that watch, which asks each entry's last write.
2. What is near held through the first frame in the lives the instruments begin too (PlayTool's default), once the
   instruments that read the first hour's world (FirstHourBands, the world gate) read it as played: after the
   session's step.
3. A placement due by the hour its first hook may fire (the howe by day 2, the arcology by day 3), declared by its
   scenario beside `lazy` and checked by the oracle, taken up between frames as it nears that hour.
4. The drawing of the country (825 ms warm: the kits placed and placing 430 of it) is the other dominant stage; it is
   kept by a country made ahead (CountryCache), which the page's worker does not keep yet (the reframe's seventh
   step, not begun).
5. The country's own module split as 13 above sets out: what may wait written last, a part joined in its host's
   order, then held through the first frame.
