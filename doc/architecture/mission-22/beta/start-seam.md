# The start's seam: the country, and the company's own (OR-4543, OR-4544)

perf7-1130, 30 November. Research for splitting a new life's assembly so that the country is made once a seed and
only the company's own part is made per life. No code changed by this document.

## What a built character waits on

Three lives started one after another in one process, on the golden walk's seed (iscoed, warm parse store, load
about 3; `PlayTool.start` and the runner's first frame, Costs stages):

| Life | Start | First frame | world | campaign (installs) |
|---|---|---|---|---|
| human warrior (the first) | 4,228 ms | 4,521 | 1,166 | 2,460 (1,014, 36) |
| human mage (the same seed again) | 3,330 | 3,485 | 858 | 2,207 (971, 36) |
| dwarf cleric (again) | 3,207 | 3,344 | 841 | 2,145 (925, 36) |

The caches a process already keeps (the country drawn, WorldDrawings; the compiled modules, 36 kept) take about 0.9 s
off a second life. What is left is written and installed for the company. A world made ahead (StartSnapshots) restores
the whole session in about 350 ms to the first frame, but only for the life it was made with. Joining a country to a
running game costs about 300 ms (a journey's `expand`, two installs: Frontier). So a country made ahead without a
company, with the company's module installed into it, would put a built character at about 0.7 to 0.9 s. That is
reckoned from those two measures, not measured.

## Where the company crosses into the country

These are the places in `WorldAssembler.built` where what the country holds is written from who comes. Each one is
in a module the country installs, or decides one:

1. **The region module's `company.kyr`** (`RegionWriter.company`): the company's declaration, its size and where it
   starts; its contacts' ties; the approach and a stock opening's lines; and the home town's practitioners. It also
   holds content placed in the country by the start: the undertown under the home town and the outskirts
   (`RegionUndertown.lines(region, home, company.size)`, sized by the company), a room in the home town, the notice of
   its troubles, and its workings. It is written into the region's own module, so its entities are the region's
   (`region__…`) and draw on the region's random identity.
2. **`region.letter` and `region.origin`** are set on the drawn region by `Origins.protagonist` (`RegionLetters.give`),
   and read when the region is written.
3. **The family**, passed to `spread`. The protagonist's own name is put among the names a placement's people may not
   take (`StoryPeople.folk`: `taken`). For a kin origin, the drover's household is of the protagonist's people. So
   names drawn in the scenarios' modules turn on the protagonist's name and race.
4. **Contacts**, for a company with no origin: drawn from the party (`WorldAssembler.contacts`), and read by each
   placement's word (`ScenarioWord.of`, `contacts`).
5. **What the inn's count says** (`RegionHeld.of`): it reads the modules, the start's included, and writes
   `region.told`. Where it says anything, the region module is written again.
6. **The protagonist's name** for a kin origin is the drover household's (`FamilyNames.household`, keyed by the town
   and the name given).
7. **The campaign file** lists the country's modules and then the start's (origin, opening, career, first aims,
   standing, arrival), and the party.

Already apart: the origin, opening, career, first aims, standing and arrival are modules of their own, installed
after the country's (`WorldStart.begun`). The calendar is keyed by the seed alone.

## Why the first step cannot be proved equal as it stands

Moving item 1 out of the region module renames every entity declared there (`region__…` to the new module's
namespace) and moves its draws to another random identity. Items 3 and 4 change the names the scenarios draw. Each
changes the first frame's digest and every golden walk's ids. So "the split equals the whole" holds only after the
whole assembly is itself split the same way, with the moved draws re-keyed by stable identity. The order that keeps
each step provable:

1. Re-key the draws that items 3 and 4 move: names drawn apart from the protagonist's name by a check at the draw,
   not a different input to it. Prove it by digests equal on lives whose name collides with none, and file the
   collisions found.
2. Write item 1's company content as a module of its own, installed with the region's namespace and random identity
   (the way `beyond` imports `region.party`), so its ids and draws are unchanged. Prove it by the first frame's
   digest and the golden walk's equal for each origin on s0 and s4 and for a custom build.
3. Move items 2, 5 and 6 into the company's module, each read through it.
4. Then the cache: the country made ahead once a seed (StartSnapshots, with no company), the company's module
   installed into it at Play. Prove the save and its replay equal to a whole assembly.

## Step 1, first finding (perf8-1130, 30 November)

The protagonist's name taken out of what a placement's people are drawn apart from (`StoryPeople.folk`'s `taken`,
for any origin but kin): the golden walk is unchanged in everything compared. Its 72 step digests, 630 rules fired,
60 turns said (the first frame among them) and 59 screens' marks are identical. So Deem's `taken` only refuses a
name that collides. It does not shift the draws, and the draws are already keyed by identity, not by sequence.

What the name in `taken` buys is a rule about the company: no one in a story is called by the protagonist's own name
(the fresh playtests of 7 November: a dwarf Rangrim met a Rangrim). Kept in the country, it makes the country
depend on the company. Moved, it must become the company module's: where a person of the country shares the
protagonist's name, they are known by another name for this life (an alias the company's module declares). That
needs one decision before code: whether an alias may rename a country's person for one life, or whether the
protagonist's chosen name is refused in creation when the country already holds it.
The second needs no change to the country and is the cheaper one.

Not yet changed in code: dropped alone, the check is lost for the lives whose name collides.

## Step 2: the company's part, a module installed under the country's (seam-1130, 30 November)

The runtime now installs a module as a part of another (`BundleRequest.under`, ModuleExtension): named under its host's
namespace, drawing on its host's random identity (the host's installation's seed), compiled against a header of what the
host declares (the host's own entities, kinds, relations, measures and queries, named as its files named them), and
joined to the host's installation (its exports become the host's: the origin imports the approach as `region.…` still).
What compiling it with the header derived of the header's own (a passage's escort, the worth the engine declares of a
kind) is the host's already, and is taken out as it joins. The country's `company.kyr` is that module: `company.json`
beside the country's manifest, requested as `region-company` under `region`, installed before the campaign is made, since
the company is in it. Where the country names its company, it stands in for it (`Entity party: group`, as a country
beyond does), and the part's `Company party` completes it.

Three things the whole had done implicitly, made explicit:

- **The company first.** Compiled as one module, the company came before the country's people (ModuleAssembly) and its
  members' gear before theirs (Overlays.declareGear, by creature). A part that brings the player puts its actor, its
  creatures, their member entities and their gear before the host's own of each sort (CompanyFirst). Without it, the
  golden walk's 29th turn lit the traveller's candle, not Wenna's.
- **The deep under the reference woods is the country's.** The country's own lines name it (the shrine's lost bell lies
  in it; the merchant asks after it), so it cannot be the company's: RegionUndertown's catacombs for the reference town,
  sized by no company, are now written in the country (`deep.kyr`, before the stand-in), and the company's part writes
  only a non-reference home's undertown. It was the one crossing in the other direction: of s0, s4 and iscoed, nothing
  else the country names is declared by the company.
- **Dice.** A module's `(2d6)` are settled in one stream in order (Settling), not keyed by identity. The country settles
  none, so the part's stream is the one its lines had as the country's file. A part that would settle dice after its host
  has is refused rather than drawn otherwise (InstalledModule.rolled; filed as OR-4600).

Not the same as the whole, and not observable on any walk below: the part's entities come after what the host's
compiling made of its own (as one module's, before it). Its facts, ids, draws, creatures and their order are the whole's.

**Proved equal**, base (perf8-1130 at 3c781ed0e) against this branch, the lives one after another in one process on
each side:

- the golden walk: the first frame, all 59 lines' answers (turns said, with every screen's rows and marks), the digest
  after each, the rules fired (630) and the installs (40), identical;
- every origin creation offers on s0 and s4 (order, debt, wanderer, map, lost) and a custom build on each (a dwarf
  cleric acolyte) and on iscoed (an elf mage apprentice): the first frame and its digest identical, and then fifteen
  steps of the gold-follower (HonestPlayer), each step's line and digest identical;
- wider, every origin offered and a custom build on a1, thorn, wren, kite, d4 and cov7 (39 lives, kin, herbs and courier
  among them): the first frame, its digest and eight gold-follower steps identical.

A crossing the s0, s4 and iscoed lives did not show, found by test/journey-kept-once: the company's room (RegionRoom) tells
a letter sent up `instead of` the country's letter waiting under the stone (Superseded). A part's lines told instead of
its host's are now lowered on the host's line as the part joins, as they were across one module's files.

On a fragment (test/small/module-extension): a host and its part installed one after the other are the host's and the
part's lines installed as one module (facts, digest, actors and creatures in order, the same declarations, the seeds and
the dice); a part joins a running campaign the same way (Campaign.install with `under`); a part is refused without its
host, and where it would settle dice after its host.

**Time** (three lives in one process on the golden walk's seed; start, first frame, world written, campaign assembled
with its installs; ms, the first of two runs each, the second within 150 ms of it):

| Life | base | step 2 |
|---|---|---|
| human warrior (the first) | 3,779 · 4,029 · 939 · 2,254 (36) | 3,963 · 4,224 · 1,034 · 2,395 (37) |
| human mage (again) | 2,945 · 3,103 · 802 · 1,927 (36) | 3,141 · 3,342 · 868 · 2,061 (37) |
| dwarf cleric (again) | 2,844 · 2,970 · 735 · 1,911 (36) | 3,195 · 3,359 · 875 · 2,136 (37) |

Step 2 costs about 150 to 250 ms: the part compiled against its header (the country's declarations) and joined, a
37th install. Step 4 is where time moves: the country made once a seed, and only the part installed at Play.

Next, step 3: the letter, the origin, contacts, the inn's count, a kin origin's name and the campaign file read through
the company's part, digests equal; and the protagonist's name in `taken` (StoryPeople.folk), held there until step 4's
cached country, when creation checks a name against the cached country's list.

## The keeping made safe, and the start measured (seam2-1130, 30 November)

CI's whole lane had failed seven specs. Four were the keeping living for the whole process (run together, as CI runs
them): a country, and the country's own lines (RegionWriter.body), kept by one spec and taken up by the next. The
lines were kept without the paintings their people hung, so the company's scrivener (wren's Gunnvor, painted after
them) was painted otherwise on a life whose lines were taken up (a first expedition's replay, a country drawn once,
Set out now); and kept by a key that could not hold what a spec changes in place (the argument's public content: the
shrine bell) nor how the lines were written (as their Kyr or as values: the drawn country's declarations, the riot's
lint).

- **Kept by one player's starts, never by the process.** CountryCache is an instance a page's engine owns
  (EngineStarts.countries), given to the world's writing (WorldAssembler's `countries`, the lines kept by it) and to the
  campaign's assembly (Assembly.countries). A start given none is made whole, as every spec, tool and the golden walk
  makes it. The lines kept are keyed too by the words they are written in and how (ModuleSource.mode), and kept with
  the paintings hung (CommunityWriter.hung, hang).
- **Proved** (test/country-kept): wren, then kite, under one keeping, then wren again for another: only who comes
  installed (no `region`), and its files, digest and checkpoint the very life begun whole; without the paintings kept,
  it fails on wren's scrivener. test/small/module-extension: a start given no keeping, or another, makes the country
  again. test/country-lives, through one engine: a second life is a fresh company over the same country, nothing of
  the first's acts, and the life begun whole; a restart as the first protagonist the same; a game resumed loads
  nothing and takes nothing kept, and a later life still takes the country up; a game saved and opened elsewhere plays
  on to the digest of the one never put down.

Two were the order the split holds who comes in, not the keeping (they fail with nothing kept): the company's part is
installed after the country's other modules, so its places, facts and declarations are held after theirs, where one
module whole had held them among the region's. The same things, in another order:

- test/journey-receipt picked every eleventh place by the map's listing, which lists places as the world came to hold
  them: four of the company's own places (the home town's outskirts and undertown) listed after the circus', the
  fellowship's and the walk's, and the journeys met nothing but arrivals. The sets offered are the same; picked by id,
  the journeys on main and on the seam are the same, stop for stop. The pin had encoded the entanglement (said in the
  spec).
- the reads census: rules 4,134 -> 4,143, thirteen rules asked once more or less as who comes joins after the country,
  what is woken and asked again only for the part held on 8,525 -> 7,379 (the reason, in the spec).

The order of the joined module (a part's entities after the country's derived ones and the other modules' facts) is
not the whole's; making it so needs the world's facts held at their host's place, relation by relation. Not done.

**The crossings counted** (test/small/start-crossings, a ratchet that only falls): of perf7's seven, the letter and
the origin counted apart, eight; closed, the company's own lines (step 2), the campaign file (step 4) and the letter
read at a market town's scrivener's (step 3, the scrivener's letter of seam-letter-1130 brought back with the keeping
safe: the specs CI had failed on it pass together); open, five: the origin choosing the undertown's sections, a kin
origin's household, contacts, the inn's count and a kin origin's name.

**Time** (headless through the page's engine, the host idle before each Play, a created character with the wanderer's
origin; the machine at a load of 5 to 6, two other builders running; ms):

| | iscoed | kite |
|---|---|---|
| a cold country prepared on its own (a fresh process, the first life) | 8,614 | 11,907 |
| the world written for who comes (Play's first stage) | 569 · 611 | 1,199 · 1,206 |
| prepared country → company installed (aim < 500) | 1,443 · 1,215 | 1,440 · 1,618 |
| company installed → first frame (aim < 300) | 661 · 435 | 496 · 497 |
| Play → first frame | 2,673 · 2,261 | 3,135 · 3,322 |
| Play → first act (aim < 1,500) | 2,989 · 2,528 | 3,653 · 3,800 |

(each: the first created life after the prepared country, then a second.) Unmet. What is left after the country is
taken up: sixteen installs (the company's part 300 to 400, the start's, and the kits, the tinker's master 220), the
world written again for who comes (its lines taken up, its files hashed and the inn's count read), and the first
frame's screen.

## Who comes, installed after the country taken up (start2-1201, 1 December)

**Measured first.** Headless through the page's engine, a created character with the wanderer's origin, the host idle
before each Play, CPU-profiled over four lives after the country was prepared (iscoed, at seam2's head). Of a second
life's Play to its first act (about 2.3 s busy), the three largest costs were:

1. **The installs at Play,** 1.0 to 1.2 s: sixteen, of which thirteen were the frontier's kits (the raiders' four, the
   toll, the price, the tinkers'), none naming anything of who comes, each a whole `Campaign.install`.
2. **The world written again for who comes,** 0.5 s (kite 0.95): the company's part written again (the undertown
   under a home, its outskirts: 127 ms, twice where the inn's count writes the country again), every kit placed again
   against the country as written (every distance between its places: 164 ms), and the country's names drawn again
   for each placement's people (91 ms).
3. **The first frame,** 0.4 s: half of it who hangs in what painting (Sittings, the whole world's people once a world),
   a third of that finding each person's entity by going through all 7,785.

**Taken, largest first** (each its own commit, under a slice contract):

- **The kits installed with the country** (`Composition.country`). Placed exactly as before, against the country and
  its parts; installed with the country, before its first part, where their imports name nothing a part exports, nor
  a kit that does. One kit stays at Play on iscoed: the tinker bound to a home outskirts' own practitioner for a life
  begun in s1 (the outskirts are written for the home town alone, which the start decides). The CountryCache key holds
  the kits it keeps (the requests before its boundary).
- **The world written once for a country and a company like it** (`RegionWriter.written`, `RegionHeld`, through one
  `CountryWritings` with the country's own lines): the region module's files kept whole by the keeping, by the
  country as it stands and the company as written into it (size, contacts, coin, start; never who they are, which the
  part does not hold: two lives of one origin write the same 188 KB part, byte for byte), with the paintings hung after
  them; the kits' composition kept by those files' key, the seed and the entries (only the region and its part carry
  an assembly note); the country's names drawn once while its settlements and reserved names stand.
- **The first look at a world finds people by id** (`Sittings` through the module's `EntityIndex`), and a band's
  temperament too (`CreatureFacts.temperament`, at every whole projection).
- **A player's start is handed its campaign as assembled** (`LoadCache`'s `once`): the copy kept for a later load of
  the same source was never asked for, a page's world being drawn into a source of its own and taken once.

**Proved** against the seam's head (247ffdeeb), through one page engine: every origin on s0 and s4 and a custom build
on each, an elf mage on iscoed and kite's wanderer, each first frame and fifteen gold-follower steps, and the golden
walk's 59 lines: every frame, answer, world key and hour identical. What moves is the order the world holds the kits'
entities, creatures and rules in (after the country's, before who comes), so a digest's creature hash and a
checkpoint's order differ from the seam's; nothing played differs, and from the first slice on, every later one is
identical to it, checkpoints included. The one kept trace a replay holds to its digests (test/fixtures/traces'
wren-tower-climbed, kept from the browser) is kept anew for that order: replayed without them, each step's world key
and hour is the one kept (the seam's head replays it to the very digests kept). Every world file of every origin on s0, s4, iscoed and kite and a custom build
on each, written whole, under a keeping, and again under it (all kept): identical to the seam's, byte for byte.
test/country-kept now asserts that none of wren's kits is installed again and nothing is placed again for a life
whose company is like one kept.

**Time** (ms; the first created life after the prepared country, then a second; the machine shared with another
builder):

| Stage | Target | iscoed, seam | iscoed, now | kite, seam | kite, now |
|---|---|---|---|---|---|
| a cold country prepared on its own (a fresh process, its first life, to the first frame) | | 7,976 | 6,990 | 10,520 | 8,932 |
| the world written for who comes | | 584 · 483 | 49 · 50 | 1,026 · 917 | 105 · 124 |
| prepared country → company installed | < 500 | 1,151 · 1,035 | 654 · 575 | 1,299 · 1,197 | 737 · 682 |
| company installed → first frame | < 300 | 434 · 440 | 345 · 332 | 391 · 370 | 339 · 308 |
| Play → first act | < 1,500 | 2,379 · 2,189 | 1,200 · 1,099 | 3,112 · 2,822 | 1,460 · 1,337 |

Play to the first act is met on both. The other two are not:

- **The company installed** (575 to 737): the company's part compiled and joined again for every life (about 260 ms,
  the same text for a company like one before), every actor's facts projected again at the last install because the
  module grew (`Projection.dirty`: a module changed is all changed, 140 to 200 ms: incremental execution's, gate 2),
  the joined whole checked again (80 to 110 ms, the language's), and the country taken up copied once (40 to 56 ms,
  which keeping it whole requires). Filed as OR-4970.
- **The first frame** (308 to 345): the map's journeys charted for every frame (`Itineraries.charted`, 80 ms on kite)
  and the sittings themselves, which are a whole world's with the company's own cast first.

Between the first frame and the first act, the game is kept for the browser (`EngineHost.keep`: the world keyed and
packed, 130 to 200 ms) and the country beyond made ready to read; both run after the frame is sent, before an act
given at once. No animation hides them; a player reading the page does not wait on them.

Not moved: the five crossings (test/small/start-crossings) stand as seam2 counted them. The inn's count still reads
the company's part, now from a composition kept with the country.
