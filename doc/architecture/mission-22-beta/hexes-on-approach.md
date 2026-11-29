# Hexes on approach: horizons stage 4, writer by writer

**29 November, start-1129** (OR-2402; horizons-plan.md, stage 4). The plan asked for this note before stage 4 is
built: what a drawn country's start still pays for, which writer writes it, and in what order its hexes can be held
back until the company comes near them. The numbers are this machine's (shared with other builders), on s0.

## Where a start goes now

A start comes three ways since the snapshot start (OR-2710, OR-2711):

- **Taken up from a world made ahead**: the terminal's and the gate's default starts, and the page's Set out now on a
  seed of the site's pool. In a new process: 107–137 ms taken up, the first frame 227–258 ms more, the first act
  236–260 ms more; the page's engine from the seed asked to Set out now's frame 853–1 026 ms. What is left there is the
  first frame's own cost (OR-2713), not the world's.
- **Drawn with every parse and compile kept** (a country started before, on this machine): 4.5 s. Drawing the country
  1.4 s, composing it 2.7 s.
- **Drawn fresh** (a new seed, the parse store knowing only other worlds' shapes: scripts/performance/fresh-start.ts):
  5.1–6.4 s, of which the parse 0.9 s (903 KB, 52 texts).

Stage 4 is for the last two: a life made in creation (OR-2712), a seed named, Another country, a world beyond a border.

**Drawing the country, 1.4 s** (writers timed inclusively as an s0 start assembles them): the region's Deem record
0.14 s; RegionWriter.files 0.72 s, of which RegionNews.writing around the writers 0.47 s (RegionWorks 0.13,
RegionGates 0.08, the settlements 0.06, RegionTracts 0.04, the rest under 0.02 each) and the company's files 0.14
(RegionUndertown 0.12 of it); then the placements' modules and the campaign's manifest.

**Composing the world, 2.7 s** with every parse and compile kept: the nineteen installs 1.08 s; the stories' casts drawn
by Deem 0.18 s (Content.generate, in Deem's own grammar: Deem's expressions, OR-1745); the joined module checked
(ModuleCompiler.validate, AX-03); the creatures made (418, 0.1 s); the first projection and settling.

## What the writers write, by the hexes it names

scripts/performance/hex-census.ts keeps each writer's lines as the world is assembled, places every region id a
declaration names on its hex once the world is started (a place by its land's cell, HexBoundary; someone or something by
the place it stands at), and counts the declaration by the farthest of them from the company's first hex. On s0 (KB):

| writer | names no place | the start's hex | one away | beyond |
|---|---:|---:|---:|---:|
| RegionGates | 42 | 0 | 1 | 596 |
| RegionWorks | 110 | 1 | 0 | 491 |
| RegionTracts | 4 | 1 | 7 | 291 |
| RegionGrowth | 1 | 32 | 30 | 161 |
| RegionWriter.settlement | 6 | 18 | 0 | 136 |
| RegionWriter.company (the undertown within it) | 62 | 514 | 0 | 90 |
| RegionZones | 22 | 0 | 2 | 53 |
| RegionWeather | 13 | 8 | 4 | 50 |
| RegionTraffic | 0 | 13 | 0 | 43 |
| RegionMeetings | 2 | 0 | 0 | 40 |
| RegionFellows | 1 | 5 | 0 | 36 |
| RegionSites | 9 | 0 | 0 | 32 |
| RegionRovers | 1 | 0 | 0 | 29 |
| the other eleven together | 8 | 5 | 1 | 35 |
| **all** | **284** | **595** | **45** | **2 083** |

Of the 3.0 MB the region's writers write, 2.08 MB (69%) is about places two hexes or more from where the company
begins, and could wait for it as the far placements wait (PendingPlacements). What the start must have is the 0.6 MB of
its own hex and the hex beside it, and the 0.28 MB that names no place (the country's kinds, its calendar, its
counts). A declaration naming places in two hexes counts by the farther: a road's stretch between the first town and
the next is the next's.

## The design

The unit held back is a **hex's share of the region module**, as a placement's modules are now:

1. **Every region line knows its hexes.** The writers emit their declarations through ModuleSource already (AX-04,
   OR-1900); a declaration made as a value says its own ids. The census's reading becomes the writers' own: each
   declaration carries the set of hexes its ids stand in (a place's cell; a person's or a thing's place; a room's site),
   worked out where it is written, not after the world is started.
2. **The region module is written in parts by hex**: the country's own part (what names no place, and every kind the
   country declares, which other files read: RegionWriter.ownKind), the start's hex and those within reach, and one
   part a hex for the rest. A declaration naming several hexes goes in the part of the hex that is reached last among
   them, so that nothing is installed before what it names. The parts are lazy units of the manifest, as placements are
   (LazyUnit), each with its hex.
3. **A part's needs are the symbol table's declared reads** (OR-1370, OR-1371): which declarations each part's
   declarations read. A part is held back only when nothing installed reads it (as PendingPlacements.hold refuses a
   placement something installed imports), and a reader of a held part is installed with it.
4. **Taken up on approach**: after the command that brings the company within one hex of it (Frontier.expand, as
   PendingPlacements.nearing), or when something shows it (a map, a height: PendingPlacements.revealed), and caught up
   through the watches it waited (CampaignTick.caughtUp, stage 2's), so that the world lives where it was not seen.
5. **Eager-equal**: every part taken up at 0, 30, 100 and 200 hours equal to the world installed whole, as
   test/lazy-placements-s0 holds the placements; the golden walk byte-identical lazy and eager.

## Step 3's instrument: the symbol table's declared reads (29 November, lang-47-1129)

SymbolTable.reads says, for each element of a module (a declaration, or one of its initial facts), the declarations
its references are bound to. scripts/performance/hex-reads.ts reads a started world's installed module into one table,
places every element of the country (region__…) by the farthest hex it stands at or reads, and counts each element two
hexes or more from the company's first by who reads it. On s0:

| | elements |
|---|---:|
| of the country | 9 242 |
| two hexes or more away | 3 797 (observations 1 533, entities 1 166, acts 748, rules 340, aims 10) |
| read by nothing | 2 631 |
| read only by what is as far | 1 132 |
| read by something nearer | 34 |

So 3 763 of the 3 797 far elements (99%) could be held back with their hex's part: nothing installed at the start
reads them. The 34 that something nearer reads are what a part's installation must bring with the start, or forward
declarations the far part fills (step 5's rule for what people say of far places). Their readers are acts (139),
observations (88), rules (83), entities (36), pursuits (16) and aims (5), counted once for each reader.

The reads are held to the compiler's. For every act, rule and observation the compiler checked, the kinds, functions
and entities its check looked up (CheckedActions.noted) are the ones the table says it reads: 5 688 of 5 688 on s0
(test/small/symbol-reads holds a fragment to it). Getting there, the reference walker learned to read an element's
words' names in braces, whom a topic is with, the fact it teaches, and a capability it is noticed by (OR-1371).

What it does not yet say is the benefit: the start2 builder measures what holding the far parts back saves.

## The order of work

By what the census says each writer holds beyond reach, and how far its lines reach across hexes:

1. **RegionGates, RegionWorks, RegionTracts** (1.38 MB beyond): each a site's or a tract's own, the clearest per-hex
   writers; their country-wide lines (the works' kinds, 110 KB) stay in the country's part.
2. **RegionWriter.settlement and its economy** (142 KB beyond): a town is one hex, its rooms and people with it.
3. **RegionGrowth, RegionZones, RegionWeather** (264 KB beyond): a hex's growth, zones and weather are its own, but each
   is written across the country in one pass; written per hex, a hex's lines are drawn by its own identity (stage 3's
   rule: works and sittings drawn by identity, so that the order of approach changes nothing).
4. **The movers: RegionTraffic, RegionMeetings, RegionFellows, RegionRovers** (148 KB beyond): what travels names
   several hexes; its lines go with the farthest, its routes' first legs with the start.
5. **RegionNews.writing**, which wraps every writer (0.47 s of the drawing): what people say of far places is said where
   they are, so it is the speaker's hex's, naming the far place by a forward declaration the far part fills.

Each step lands alone, measured by fresh-start.ts rounds and held eager-equal.

## What it is not

Not a second generator, and not a change to what any world is: the same writers make the same declarations, and only
which part of the module each goes in, and when the part is installed, changes. A world made ahead (OR-2710) is
unaffected: its start is its snapshot, whatever is held back in it, and a held part is kept in its checkpoint as a held
placement is.
