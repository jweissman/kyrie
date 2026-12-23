# Adventure heads: every adventure present from the start (OR-9541, OR-8125)

The World/maturity helper, 24 December (branch heads-1224). The owner asked today: "Maybe you could work on derisking
compactification or at least see what is blocking placing all adventures at the starting hex". The owner's acceptance
of 14 December (asks/2026-12-14-adventures-present.md): every adventure loaded at the start to "initial hooks and key
places/faces", placed topologically in the hex and fixed from then on; "all _places_ have to exist, but we don't have
to generate everything within them until the player approaches"; its social ties and adversaries live from the start.

The short answer: **the campaign could not begin an installation with a part of it and complete it later. It can on
this branch** (seven small changes in src/campaign, below). A head for every one of the 59 adventures is generated from
its own files, installs at the start and takes the census's `absent` from 59 to 0 on s0. Its whole joins it later and
leaves the same world as the whole installed alone, for all 59. **The heads are not yet drawn into the world**: at
today's footprint they would add 3 s to a warm start and about 47 MB to the heap the world keeps. Two maturity rows
shrink that first (OR-9820, OR-9821). The wiring is three lines (below). (28 December: **they are drawn**: the
next section.)

## 28 December · The first town tells of them, and a page's heap (heads-1228: OR-8125, OR-10681)

The heads waited until something a player meets read them. Now the innkeeper, the merchant and the priest of the first
town tell of the adventures in the country round (`AdventureHearsay`).

**What is told.** One row, the engine's own, "Ask Finnan for news": each asking tells of one adventure, the thing
everyone says of it (countries.json's `far`), the settlement it is at, and the track to it from the town's wild. "They
say … That is at Calamy, in …, by the north track off the old woods." It is told as hearsay and kept so (DR-045). Each of the
three has heard of two adventures on the first day and two more each day after, in the world's own order; one of the
two they tell unasked, to a company they know, as it leaves them or comes again. There is no new control, menu or
kind of row.

**What it does.** The way in stands on the map as heard of, in the town's own hex, and the ways to it from the green are
told with it. Going there takes the adventure up whole, as going by the town's lead does. No aim is given: the town
goes on leading to one adventure at a time, after the first return.

**What it does not do.** The first full lane read two ways it got in the way, both mended. The question had taken a
better one's place on a talk's page ("Ask what the old folk say", the torch a company without a light lacks): whatever
someone has heard is asked for after all else there is to say to them (`Choice.news`, `TalkFocus`), and bears no colour,
since everyone in the town has some each day and all their rows would be blue for a question on the second page. And the
page had led on to the place heard of: a warrior turned off the old ride to Calamy before seeing the barrow. A place
only heard of is offered where its track leaves, and the page never leads there (`CompanySenses.heardOnly`); led to by
the town, or its waymark found, it leads as before. It also met three faults main has: the gold stayed on a man named by
the aim with nothing left to say (OR-10721, closed), it led again and again to Ammerlin's empty Moot Hall, days before
the Hearing (OR-10722, closed), and a way passed over for one person after another kept its place in the four (OR-10723,
closed).

**A cold first hour.** HonestPlayer, 120 moves, which seeks out nobody for news. Adventures whose way in the company
has heard of, with this and as main has it:

| | main: warrior, ranger | now: warrior, ranger |
|---|---:|---:|
| s0 | 1, 1 | **3, 3** |
| s4 | 0, 0 | 0, **2** |
| s7 | 1, 0 (its walk ended at move 32) | **3**, 0 (its walk ended at move 32) |

Three in all on main, eleven now. The s4 warrior never came to know any of the three. A company that asks them hears of
six on its first day, where main's hears of none before its first return.

**The heap.** A world read back from a kept start held each of its facts three times (the state's list, the world's own,
the module's first facts), and a string of its own for every name in each. The list is now the world's, the first facts are
the world's (`CommittedWorld.holdOnce`), and a save read from its text holds each string once (`SharedStrings`). And a
page held every file of its country twice, as the country was drawn and as the life came into it: 18 MB of the same words.
A file the two say alike is held once (`CountryWritings.once`).

| a start made ahead taken up, the page's engine under Bun, seed pufopude (one of the site's own) | main | now |
|---|---:|---:|
| heap, caches let go, MB | 200.5 | **186.8** |
| heap with its caches, MB | 215.6 | 202.4 |
| the first frame, ms (three each) | 1,521 to 1,649 | 1,742 to 1,879 |

Of what is left the heads are some 3 MB, their text held for a country drawn in the page 2 to 4 (as it is counted), and
the hearsay 1. Without the 18 MB, which main could have too, the page would hold 205.0. Earlier readings here were of the
seed kite, whose first town is not the reference game's: there is no hearsay in it, and its page is some 6 MB lighter.

**Trade-offs, each of which can be taken back.**

- *The first town had heard of nothing out in the country* (OR-1074; the owner, 1 December, one lead at a time after the
  first return). The leads are as they were, and so is what the three say first. What is new is the question, open from
  the first day, and one telling each, unasked, once the company knows them. `each` and the `volunteered` lines are the
  two settings.
- *Most of a telling needs no head.* What it takes from one is the named settlement, and that the place told of stands
  in the world.
- *Followed from the map or the old woods.* While the map is hidden the town's rows offer no journey to a place heard
  of (the engine's rule: the aim's alone); the telling names the woods and the track instead.
- *An adventure already visited is still told as news* until it is heard (OR-10720).
- *A telling costs its turn some 45 ms, once.* It is the first way there laid over the country (`Itineraries.plan`), as
  for any place the company is told of. In the thirty acts of heads-start two are tellings, and the median act falls
  between two steps: 70 to 86 ms. Act by act against the same world without the hearsay, the other acts are 0 to 5 ms more.

## 28 December · The heads drawn into every world (OR-9541)

Every world a life begins in now holds the heads of its adventures: on s0 none of the 59 is absent, where all were.
They are made once, as the site and the bundles are built, and no page lowers an adventure.

**Made ahead.** `bun scripts/heads-build.ts` makes them and keeps them for the tree (`HeadsFile`, under
node_modules/.cache, by the content of the engine and data that made them). `HeadDrafts` reads them at each start and
gives them the world's own seed. The engine's build, the worlds made ahead for the site and the experience gate make them if they are
not made (`HeadsMade`); the engine holds them as text (web/heads.generated.json, `WorkerHeads`), so that a page opened
from a file has them too. A tree changed since makes
them again at its first world: some 3 s where the adventures' lowerings are kept, 20 to 28 s where nothing is. CI makes
them in a step of their own, before any spec's clock runs.

| | without | with | more |
|---|---:|---:|---:|
| cold start on s0, terminal, ms (2 each) | 8,415 | 8,812 | **397** (it was 17,500) |
| warm start on s0, terminal, ms (4 each) | 3,579 | 3,757 | 178 |
| a decision, ms | 213 | 226 | 13 |
| a turn, ms | 74 | 71 | none |
| thirty turns, ms | 2,239 | 2,388 | 149 |
| heap at the start, caches let go, MB | 141.0 | 147.0 | 6.0 (6.7 and 6.9 in two more) |
| heap after the thirty turns, MB | 200.8 | 208.6 | 7.9 |
| page's engine under Bun, a new country drawn from the site's parses, best of 3, ms | 9,708 | 9,548 | none seen above the noise |
| the same, a start made ahead taken up, best of 6, ms | 1,772 | 2,007 | 235 |
| the same, heap with caches let go, MB | 194.7 | 207.1 | **12.4** |
| the same, most memory held at once (new country, median), MB | 649 | 666 | 17 |
| engine.js, MB (gzip) | 26.0 (6.73) | 27.8 (6.96) | 1.8 (0.23) |
| a start made ahead, MB (gzip) | 14.2 (1.01) | 16.6 (1.25) | 2.4 (0.24) |

A page held 12 MB more, not 7 (no longer: the section above): a world read back from a kept start has a string of its own for each name in each fact,
where one made in the page shares them, and the page also keeps the heads' text (1.8 MB).

**What moved.** Nothing on any of 234 pages of four walks (s0, s1 and a1), with the heads against without. Three things
would have, and are mended where they are decided:

- *Faces.* An adventure's people are painted after everyone of the country's own (`Sittings`), so that they take no face
  from them. Against the page before, with no heads in either, two people's paintings changed, on 3 pages of a1, by
  that order: Absalom Gosse, of a story held back, is now painted before the adventure the company had come to, and
  Warden Sall, of that adventure, after him.
- *The order of what is known.* What is an adventure's comes after what is the country's, each adventure's in the order
  they were come to (`CompanyKnowledge`).
- *The order of the adventures begun.* An adventure whose whole joins its head is the last installed, wherever its head
  stood.

Two pins moved. The wren trace's step checksums are written again (scripts/trace-repin.ts): the world they are of holds
the heads now, and the trace comes to the same place, watch and words. test/page-paintings had read every person of the
world as of one country; with the heads some of an adventure's people hang in a painting someone of the country's hangs
in, as they did once come to, so it now holds the country's own people apart from each other, and each adventure's in
theirs.

CI found two readers more. The night sky's words took the first sky the world lists, which was an adventure's once the
country's had changed; the page's weather and they now ask for it by its country (`SkyOver`). The audit of a world's
stories asked where an adventure's own people would get what they want, before their adventure was there to sell it;
it waits for the whole. And `kyrie lint --world` draws its worlds without heads, each adventure being linted as itself.

**A decision, again.** On this branch's base the heads had cost a decision 36 ms, not none: two readers walked up from
both ends of every way of the world for the site each stands in, and every person of the world was painted before the
first page. A place's site is found once from what holds it (`HexBoundary.siteOf`), and an adventure's people are painted
when one of them is first asked after (`Sittings`). A decision takes 13 ms more with the heads, 226 against 213.

test/consequence-census holds the rest: on s0, with all 59 heads, the page is the page without them, and at each of the 59
ways in nothing of the adventure is on it. It holds too that no head's kind of thing has a name the country, its stories or
another adventure uses, since a head that had one would be left out of the world.

## 28 December · A decision with the heads drawn (OR-10620)

**A decision now costs about the same with the heads as without. The heap is still 6 to 8 MB more, over the 5 MB
allowed, so the heads are still not wired.** Every world was made lighter on the way: with the heads one now holds
less than one without them held before.

`scripts/machine/heavy.sh bun scripts/performance/heads-start.ts --runs 4` on s0, warm, medians. "Before" is the same
script on this branch's base, two runs of each. *A decision* is the first act on copies of the game: each copy is a
world nothing has read yet, as after a restore. *A turn* is thirty acts played one after another on one game, as a
player plays them: the same thirty with the heads and without.

| s0, warm | before: without → with | more | now: without → with | more |
|---|---:|---:|---:|---:|
| a decision, ms | 196 → 316 | 120 | 226 → 222 | **none** (9% in another four) |
| a turn, median ms | 72 → 111 | 40 | 69 → 71 | **2** (3%) |
| the thirty turns, ms | 2,589 → 4,521 | 1,931 | 2,270 → 2,357 | **86** (4%) |
| start, ms | 3,667 → 4,004 | 336 | 3,772 → 3,892 | 120 |
| heap at the start, caches let go, MB | 140.3 → 152.4 | 12.1 | 132.6 → 139.2 | **6.5** |
| heap after the thirty turns, MB | 203.5 → 231.0 | 27.5 | 192.4 → 200.0 | **7.6** |

A world without heads gains too: the thirty turns take 12% less, most of it in waits (a watch waited had taken 331 ms
and takes 99). It holds 7.7 MB less at the start and 11.1 MB less after the thirty turns. With the heads, a world in play
now holds 200.0 MB, where one without them held 203.5.

**Where the 120 ms went, by reader:**

- **The known ways and the journeys, the most of it.** Of the 567 ways the page took as known, 412 were the heads'
  roads. They were read again whenever an hour opened or shut anything. A head no longer brings what a journey reads of
  a way (`passageKind`, its hours and the like: `ModuleDrafts.walked`). Its whole brings them. Where the ways lead stays
  the head's.
- **The rules at each hour of a wait.** The heads' declarations had made 362 rules that open and shut their ways. A head
  now carries no rule, act or observation, as its description always said.
- **What could break a wait off** (`Interruption`) listed every fact of the world twice a watch. It now reads who
  stands where the company is. This was a third of a wait in every world.
- **The ways into a place** (`WaysInto`), and **a town's plan**, walked up from both ends of every way of the world. Each
  now begins from the place asked about.
- **Smaller:** how the story ended, and the outsides of sites an aim names, are worked out only where there are any.

**Where the heap went.** Four readers kept five more indexes of every entity of the world by its id. They now read the
one there is (`EntityIndex`). A campaign began in the world its modules were joined into (OR-9821), with the record of
when each fact was written as it was assembled; it now begins as if just built (`World.begun`), which saves 7.5 MB more.
That record had also cost a little work: a rule waits on whichever part of its condition was written longest ago, and
seven rules of the golden walk waited on another part, so five more rules were solved than test/reads-census allows. They
are back to what they were. What is left is what the heads declare, some 1 KB for each place and way. Their 3,919 facts
of where ways lead are the largest part: in one trial, leaving them out took 3.4 of 7.0 MB off, some of that indexes
that start then did not build. Those facts are what the owner asked a head for, so they stay.

**The page is what it was.** Every page of four walks (234 pages on s0, s1 and a1: the player's view, the screen, the
leaf, the chart and what is drawn) was the same, byte for byte, on this branch as on its base, without heads. With the heads
drawn against without, the same acts were offered at every step and three things differed:

- some people's paintings, on 11 pages of the 234: the heads' people are cast with the rest, and take some faces;
- the order of what the company knows, in one walk (a1);
- the list of adventures begun, which named all 59. This was a fault and is mended: it leaves out a head.

**What is left before wiring:** the lead's call on the heap (6 to 8 MB more than without, where about 5 was allowed); the draft's key at
each root (3, below); the first cold start of each edition, 17.5 s more; and which kept traces move, not yet listed.

## 28 December · Heads made once and joined at once (OR-9821)

**The heads are cheap to start with now, and are still not wired.** They add 0.45 s to a warm start, against 2.8 s
before on this tree. Two costs stop the wiring: 12 MB of heap, and 113 ms more for a decision, which is 60% more.

`scripts/machine/heavy.sh bun scripts/performance/heads-start.ts --runs 4` starts a human warrior on s0 with the heads
and without them, turn about, a process each. The numbers are medians of four. The heap is read after a full
collection. "Before" is the same script on this branch's base, with section 4's wiring. Its decision was read apart,
in two runs of each: the same act, the median of nine copies of the game.

| s0, warm | before: without → with | more | now: without → with | more |
|---|---:|---:|---:|---:|
| start, ms | 5,371 → 8,134 | 2,764 | 3,476 → 3,921 | **445** |
| · drawing the world | 2,020 → 2,776 | 756 | 1,293 → 1,424 | 130 |
| · loading modules | 1,204 → 2,067 | 863 | 771 → 830 | 59 |
| · preparing the join | 248 → 579 | 332 | 158 → 189 | 31 |
| · populating | 112 → 272 | 160 | 68 → 105 | 38 |
| heap, MB | 144.8 → 187.6 | 42.8 | 140.6 → 152.2 | 11.7 |
| heap with the caches let go, MB | 139.3 → 181.8 | 42.5 | 135.1 → 147.3 | **12.2** |
| entities | 7,961 → 13,498 | 5,537 | the same | |
| a decision, ms | 193–218 → 380–400 | some 185 | 186 → 299 | **113** |

The machine was busier for the "before" runs, so compare each column's "more" and not the two starts. Cold (`--cold`,
an empty parse store, one run of each), a start takes 7.4 s without the heads and 24.9 s with them: 14.7 s more in the
drawing, which lowers the 59 adventures' scripts, and 4.4 s more in loading. That is paid once for each edition of the
engine and its data. The cold heap is 158 MB without and 211 MB with, most of it the lowerings.

**What changed:**

- **Each head's files are kept** in the parse store by the content of the adventure's own texts, its mends and the
  language's edition (`AdventureHeads.kept`). A later drawing reads the 59 adventures' 1,365 files and lowers none.
  About 26 of the 43 MB had been those lowered scripts, held by the process.
- **The heads are one installation's work** (`HeadDrafts`, `BundleRequest.heads`). They are loaded once, joined into one
  draft without the shared rules' declarations, and kept by their texts and the engine's content. Each is still an
  installation by its own record. The draft is the same for s0, s4 and s7 but for the seeds, which are put in as it is
  taken. The row had asked for one compiled module for each adventure. One for them all saves 59 joins as well.
- **A start holds its facts once.** A campaign now begins in the world its modules were joined into, a copy shares the
  list of its facts, a module's first facts are the world's own calls, and a slot (`JoinOrder`) holds lists and not
  whole modules. This is some 4 to 6 MB less for every start, with heads or without (OR-9665).
- **Two readers no longer go through the whole world for each room or way.** `Ways.shut` matched every observation
  against each way that was shut, and `Itineraries.entrance` went through every way for each room of a site in a town.

**What stops the wiring:**

1. **A decision** (OR-10620, since mended: the section above). The page read places and ways far beyond the company. In a profile of the added time,
   the larger parts were the region's chart (the ways of the country's roads, and the walk up from each place to what
   holds it), the walks about the town, and the ways into each place told of.
2. **The heap.** 12 MB (6 to 8 since) is more than OR-9665 allows. It is the heads' own facts, entities and lists in the world.
3. **The page.** Nothing gives `HeadDrafts.content` in the browser, so each start there would make the draft again. When
   heads are wired, each root gives it: `StartSnapshotFiles.hash` on disk, `KYRIE_CONTENT` in the page.

The wiring is in `WorldAssembler.built`, behind `AdventureHeads.drawing`, which is off and which only the measuring
script and test/consequence-census turn on. Turning it on changes every generated world. No kept trace has been
moved or listed.

## R5 experiment · the carter's conversation

Installing all 59 heads makes the regional chart check roads far beyond the current scene.
With the same opening command on s0, finding the ways of the requested road kinds took
11 ms in both control trials and 77 and 74 ms with the heads. Drawing the region from
those ways took 1–3 ms. These timings include the work each function called.
[Road profile](https://github.com/jweissman/kyrie/actions/runs/50877762210)

The passage reader now checks whether anything occupies or guards the passage before
asking how it blocks or harms the company. It reads equipment requirements by passage id.
A comparison on one CI runner measured the median of seven carter conversations from
independent session copies, with the baseline process first. After each set the complete
screen and next choices agreed byte for byte.
[Paired comparison](https://github.com/jweissman/kyrie/actions/runs/50879621553)

| Installed heads | Offer and next choices, before → after | Screen in the median sample | Itinerary in the median sample |
|---:|---:|---:|---:|
| 0 | 220.1 → 179.9 ms | 49 → 44 ms | 70 → 38 ms |
| 59 | 392.8 → 297.6 ms | 140 → 118 ms | 81 → 52 ms |

The heads still added 117.7 ms to this command in the changed process. This reading
covers one command and seed. The default-start decision still needs startup and heap evidence.

## 1. What an installed province costs, by part

Measured headless on s0 (a human warrior's start, then Frontier's `author` for provinces, `checked` and `everyone`
false as the frontier installs them), through heavy.sh, on the lead's WSL. The probes are in this session's scratchpad.
They are not checked in.

**All 59 whole**, after a start of 3.0 s and 168 MB (heap after GC, bun:jsc heapSize):

| | cold (parses not on disk) | warm (compiled modules kept on disk) |
|---|---|---|
| time | 21.8 s (the lead's 36 s on a colder cache) | 5.2 s |
| heap | +402 MB (CompiledModules keeps up to 64 compiled modules in the process) | +270 MB (4.6 MB a province) |
| then projected and settled | +0.36 s and +0.52 s, +39 MB | +0.34 s and +0.49 s, +41 MB |

The warm 5.2 s by stage (Costs): the modules loaded from the store and cloned, 2.58 s for 76 loads (heralds' and staged
modules among them); populate 0.92 s, of which 2,066 creatures made took 0.62 s; prepare (the join) 0.70 s; JoinOrder
0.07 s; symbols bound 0.11 s. Cold, the parse is most of it. Quittance alone: 1.31 s to load, of which the parse is
0.55 s (grammar match 0.40, lowering 0.15, store 0.05). Its creatures took 0.05 s. Warm, Quittance loads in 0.13 s.

**What the 59 add to the world** (the JSON size of each part of the joined module, a proxy for its share):

| part | JSON | share | count |
|---|---|---|---|
| actions (acts, topics, a scene's beats) | 20.8 MB | 47% | |
| rules | 6.5 MB | 15% | 8,549 |
| initial facts | 6.3 MB | 14% | 58,557 changes; 58,904 facts in the world |
| entities | 3.6 MB | 8% | 32,104 |
| observations | 2.8 MB | 6% | |
| definition (actors, creatures) | 2.0 MB | 4% | 1,355 actors, 2,066 creatures |
| relations and measures | 0.9 MB | 2% | |
| queries | 0.3 MB | 1% | |

The heap holds about 6 bytes for each byte of the 44 MB of JSON. **Time:** the parse dominates a cold start; warm, it is
the loading and cloning of compiled modules, then the people. **Memory:** the acts (actions) are half of it, then rules
and first facts. Scenes, people and the projection are small beside them (the projection and settling of all 59, 41 MB).
A head that leaves out the acts and rules leaves out three quarters of a province.

**A finding in passing (OR-9820):** every installation copies the shared rules' own declarations under its namespace:
46 perks, 11 landkinds, 4 trade classes, 3 degrees and the temperaments' words as facts, about 110 entities a module.
An s0 start of 18 installations holds 3,496 perks. In the 59 heads, these copies are 2,714 perks, 649 landkinds, 236
trade classes and 177 degrees, about 3,800 of the 11,791 entities the heads add.

## 2. The head

**Definition:** an adventure's head is
- its places (every `Place`, its containment and its grid position);
- the ways between them (`Passage`);
- its key place or face (countries.json's `marker`, by whatever declares it);
- what those name of its declarations, to closure: a fact a place is hidden until, a thing at a place, a person a
  passage waits on, a query a passage opens by, a kind;
- all of it under the ids its whole installation gives them (`p<province>__…`).

It is read from the adventure's own files, with the scripts lowered as their loading lowers them (SceneModules), and
split at their declarations (DeclarationParses.split, with `all` now taking Route/Promise/Occasion apart too). Nothing is
written by an author: the head is generated, as "facets are inferred, authors write acts". It keeps no act, rule, topic,
observation, objective or pursuit. Its exports are its own declarations, never the company it imports.

**What the census counts:** `AdventureCensus.absent` reads a province as present when an entity whose id ends `__<marker>`
is in the world and its way in is in the reference hex. The markers are 35 scene PERSONs, 4 Kyr Persons, 10 Places,
3 Things, 2 Items, 2 Entities and 1 scene THING. So the key faces are mostly people a script declares, and a head has
to read the scripts. Reading Kyr alone left 29 absent.

**Fitting:** the closure takes in what the places name, and a few names are an act's own (a `Discovery`'s fact, a
person the head does not hold). `AdventureHeads.fit` installs the head and reads each refusal:
- a line of the head: that declaration is dropped;
- a fact a place is hidden until, which only an act declares: a fact is declared for it;
- an unknown function: what asks of it is dropped.

It goes on until the head is taken. `bun scripts/adventure-heads.ts --write` writes what it took to
data/adventures/heads.json. Two adventures need anything: haywad drops its rope-walk and three passages, and ghessil
declares `trowel_paid`. Run without `--write`, the script fails when the file is stale.

**The 59 heads on s0:** 11,791 entities (2,813 places, 2,723 facts, 1,967 passages, 248 items, 76 people with 84
members, and the shared-rule copies of OR-9820), 12,701 facts, 73 actors, 84 creatures and 4 acts (ghessil's breath,
fenced Kyr in a person's page).

## 3. The blocker in the campaign, and what changed

An installation could not be begun and completed later under one namespace. ModuleExtension (`under`, OR-4544) joins
a *part* to an installed host. A part is written for the host and compiled against a header of what the host declares.
That fits a company file joined to a country, but not the whole of something the host was the head of. On origin/main:

1. **A second install of the same id is refused:** `Module already installed` (src/campaign/module-installations.ts:213).
   A part escapes this, so the whole goes in as a part `under` its head: `BundleRequest.whole`.
2. **Compiling against the header duplicates what the head derived** (`Duplicate entity member_otty_person`, from
   packages/kyr-lang/src/module-compiler.ts:291; the header is taken at src/campaign/module-bundle.ts:445). A whole
   declares everything its head did, so it is compiled as itself, with no header.
3. **A redeclared entity is refused** unless it is a global the part completes (`completes`,
   module-installations.ts:139, `Duplicate entity` at :120). For a whole, every entity under the head's namespace is
   completed by the whole's declaration, whatever its type: a head's stand-in fact may be the whole's discovery.
4. **The actors and creatures are joined by concatenation**, and the whole's people the head already held fail `Each
   actor/creature must have one controller` (module-installations.ts:239). A whole's people now take the head's place
   by id (`completed`).
5. **The installation's symbols are the head's** (`joinedTo`, module-installations.ts:198), so what the whole stages
   (Wet Drusilla's count) failed `Import dealt_with has no matching installed declaration`
   (src/campaign/module-symbols.ts:58). A whole's symbols now replace its head's. What it stages is named by the
   installation it joins, not by the whole's request (src/campaign/module-drafts.ts:19).
6. **A newcomer's purse is taken in only for new actors** (`CreatureFacts.initialize`, module-installations.ts:71), so
   Venn's forty crowns (an `Initially` only the whole holds) were lost to the projection. Those whose gold the whole's
   own first facts set are now taken in too (`ModuleExtension.purses`).
7. **A whole's first facts that name its own entities were all kept**, which could reset what the world has done with
   a head's places since. A whole now keeps only the first facts its head did not already make.

The record carries `head: true` until the whole joins (`InstalledModule.head`, `AdventureHeads.headOnly`). Frontier
installs the whole under the head where there is one (`author`), and prepares it ahead the same way.
`AdventureCensus.entered` leaves out a province whose head alone is installed.

**The projection's redeclaration needed no change.** Redeclared.between reads what the whole adds, and the projected
facts are the same: for all 59, a world given a head and then its whole equals the world given the whole alone, as
sets. That covers every entity as declared, every fact, every actor, and the number of rules, acts, observations,
queries, objectives and creatures (the oracle probe). Three of them (the Long Man's purse, Wet Drusilla's staging and
Haywad's fitted head) are held by test/consequence-census.test.ts, beside the consequence census on its world (no world started of its own: test/small/world-starters).

Wholes join the head in 70 ms (Haywad) to 770 ms (Calamy), warm.

## 4. The prototype's numbers

On s0, a human warrior. Each start is in a fresh process. "Warm" means the parse store and compiled modules are on disk.

| | base (origin/main) | heads drawn with the world |
|---|---|---|
| start, warm | 4.4 s (two runs: 4,390 and 4,364 ms) | 7.4 s (7,397 ms) |
| start, cold | not measured (the first run after a change) | 50 s: lowering the scripts of 59 adventures, 35 s in the drawing |
| heap after GC | 169 MB (146 MB in another run, after its caches were dropped) | 260 MB, which is 193 MB once the scene-lowering cache (29 MB, 27 million characters) and the decl cache are dropped |
| what the world itself keeps | | about +47 MB |
| entities | 9,535 | 21,326 |
| installations | 18 | 77 |
| **absent (AdventureCensus.absent)** | **59** | **0** |

The warm start's +3.0 s: the drawing +0.8 s (reading the 59 adventures, lowering and splitting them, writing the
heads), and the campaign +2.2 s (59 more installs: their load 1.1 s, project and settle 0.3 s, the joined check 0.1 s).

**The wiring** (not on the branch's head; at today's footprint it would raise the start's ratchet and the heap a turn
keeps):

```ts
// src/world/world-assembler.ts, WorldAssembler.built, after this.spread(placements, …):
    // Every province's head, its key places and faces there from the start (AdventureHeads, OR-8125).
    modules.push(...await AdventureHeads.drawn(base, region, files));
// and: import { AdventureHeads } from './adventure-heads';
```

## 5. Recommendation

1. **Land the mechanism now** (this branch): heads are generated, a whole completes its head, the oracle spec holds it,
   and nothing in play changes.
2. **Shrink the head before wiring it:**
   - **OR-9820:** the shared rules' declarations installed once, not copied into every installation. This removes
     about a third of the heads' entities, and as much again from every installation the world already has: 18 at an
     s0 start, 76 with the 59 whole.
   - **OR-9821:** heads generated ahead, not lowered at each drawing: one compiled head module per adventure, kept by
     its texts in the parse store, the way compiled modules are, with SceneModules' lowering cache bounded under
     Caches. That takes away the 35 s cold drawing and the 29 MB cache.
   - With both, the estimate is about +1.5 s warm and +30 MB. That is still a rise. The start's budget asks for a
     cheaper install path for a head: a head installed with no checks, no people made until the whole joins, its
     places only.
3. **Then wire it** (the three lines above), re-pin the kept traces its new entities move (paintings, digests), and
   lower the census ratchet `adventure-census.s0.absent` from 59 to 0 in the same landing (a count that only falls).
4. **Before wiring, audit the readers of `campaign.installed`** that take an installation for an adventure entered
   (OR-9822). There are 66 reads: CityResidents, Journey by a province's name, the walked census's callers (which pass
   ids alone), and Endings and chapters.
5. **The owner's last clause** (ties and adversaries live from the start) is not met by a head, which does nothing
   (OR-9823). The way to it is PendingPlacements' own: the whole taken up with `begun` at the world's start and caught
   up through the watches it waited (CampaignTick.caughtUp), instead of joined at the time the company arrives with its
   clock shifted to then, as today.

## What was not checked

- **The page and the iPad:** no browser run. The heads' cost in the browser (IndexedDB parse store, the iPad's memory)
  is unmeasured.
- **The other seeds:** the heads were not drawn on s4 and s7 (census on s0 only).
- **A whole joined after time has passed:** in the oracle it joins at the same watch as the head, with no play between.
  It is equivalent to today's frontier (the whole is installed at arrival), but no spec walks it.
- **A saved game with heads:** not reopened (the `head` flag is in the record; there is no save-compatibility promise).
- **The full suite and the world gate:** left to CI. test:small and check:fast pass locally.

## r5 reader audit (OR-9822)

Assembly, save, symbol binding, random identity and Frontier.held need the complete installation list.
Endings.reached also needs every reserved chapter prefix to exclude those endings from the end of a life.
An unopened head has no ending rule. Campaign.installed gives Journey, CityResidents, the oracle, tours,
Frontier and GoldRounds only playable ids. A named day, story, plan, status and experience wait for the
whole. Frontier.author still needs the reservation to choose how to install the adventure.

The whole supplies its own installation record. Keeping the provisional goal could leave a completed
adventure active. Its chart belongs to the province, under the same id as its places. The fragment in
test/small/module-extension saves and restores the head before joining the whole. The comparisons in
test/consequence-census include the installation records. No heads have been added to ordinary startup.

## r5 · Sharing rules across installations (OR-9820)

[Paired reading](https://github.com/jweissman/kyrie/actions/runs/50848563930), using
`bun scripts/quality/headroom.ts s0` in four processes on one runner. The order was
original, shared, shared, original. The first process warmed the shared parse store
(11,216 ms to prepare the 59 sources, then 314–315 ms). Compare the warm runs below.
Each asks the carter the same question seven times from independent copies after a warmup.
The clock covers the act and the next choices. It excludes copying.

| Heads | Entities before → shared | Rules, both | Cumulative join in ms before → shared | Talk in ms before → shared |
|---|---|---|---|---|
| 0 | 9,540 → 7,833 | 1,579 | 0 → 0 | 154 → 157, 150 |
| 10 | 12,803 → 10,036 | 1,729 | 202 → 182, 187 | 213 → 205, 201 |
| 30 | 17,371 → 12,484 | 1,932 | 505 → 484, 492 | 271 → 251, 259 |
| 59 | 21,331 → 13,370 | 1,958 | 858 → 847, 882 | 255 → 258, 278 |

At 59 heads the 3,496 perk declarations become 46. The heads add 5,537 entities
instead of 11,791. The process heap after clearing caches and collecting at 59 heads
was 304 MB before and 297 and 269 MB with sharing. Start alone was 163 MB before and
164 MB in both trials. Heap readings varied even within a run. A per-module heap
saving or a faster join remains unproved. Adding the corpus still costs roughly
100–130 ms on this decision. Rules and entities grow together in this walk, so it
cannot attribute that time to either alone. Keep the heads out of the default start.

The keeper's nature and social role now use the rule declarations in bonds.kyr.
The shrine walk passed with those identities. The Wren replay kept every command,
place, watch and word. Only its three step digests changed.

### Talking to the carter with the heads installed

[The s0 comparison](https://github.com/jweissman/kyrie/actions/runs/50876042331)
timed the same available command with 0, 10, 30 and 59 heads. Each cell below
gives both runs, in milliseconds. Each column comes from the same median
sample within its run. The instrument times a Journey offering the act and
reading the next choices. JourneyScreens includes the charted map in its
screen. The nightly decision target measures the act and legal actions.

| Heads | Offer and next choices | Screen | Itinerary | Resolve |
| ---: | ---: | ---: | ---: | ---: |
| 0 | 155.7 / 154.5 | 47 / 61 | 51 / 40 | 5 / 6 |
| 10 | 190.8 / 190.7 | 61 / 50 | 46 / 66 | 4 / 4 |
| 30 | 235.5 / 235.7 | 81 / 110 | 73 / 46 | 4 / 4 |
| 59 | 266.5 / 261.6 | 105 / 119 | 56 / 73 | 25 / 4 |

Screen construction took 58 ms more with the corpus in both runs. The call
that reads the next choices after the offer took under half a millisecond at
every size. The itinerary and resolution stages varied. These measurements
make screen construction the first place to compare with a cold projection.
