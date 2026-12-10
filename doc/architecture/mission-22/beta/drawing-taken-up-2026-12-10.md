# The drawing taken up at a kept start: the same files written again for every life (OR-8388)

10 December, the maturity track (drawing-1210). This round measured and designed; nothing in code changed. The machine
was quiet (load 0.25–0.65), and every probe has since been removed.

## Where its 257 ms go

WorldAssembler.assemble for a life into a kept country, its drawing read from the store. Three runs, in ms:

| Part | ms | What it does |
|---|---:|---|
| spread | 39–41 | the country's placements written as its modules' files |
| WorldStart.begun | 85–88 | where the life begins: its origin, the stock opening, what comes with them |
| CountryWritten.write | 78–85 | the region's own files (RegionWriter) |
| RegionHeld.of | 31–41 | the kits' placing read back (kept) |
| StoryPeople.held | 17–19 | the stories' people's names drawn apart |
| **in all** | **261–281** | |

## What differs by who comes

I took two lives into the same kept country, one a human warrior named Aud and one a dwarf cleric named Brann, each a
start of the golden walk's (iscoed, the oubliette). Their written files compare as follows:
- **113 files, 112 byte for byte the same** (6.06 MB).
- The one that differs is the campaign manifest, `world-iscoed.campaign.json` (23 KB), at its `party`: who comes, as
  the manifest lists them.

So for these lives, everything the drawing takes up is the country's: about 250 ms of writing the same 6 MB every
life. Who comes reaches the files only through the manifest, and through the installs that read it.

The dependence is narrow but not empty. Who comes can reach the files by paths that these two lives did not take:
- an origin-less company's contacts (WorldAssembler.contacts: drawn from each member);
- an origin's kin, its people the protagonist's (family.folk);
- the protagonist's name (family.own, the opening's protagonist);
- a standing's modules for a company of one (Standings.modules);
- an opening's held gear (OpeningHeld.gear, which takes each member's gear).

## The cuts weighed

1. **Keep the files with the country** (CountryCache: the drawing's writing kept beside the country, as its drawing and
   placing already are). They are keyed by the country's key and everything else the assembler is asked: the origin,
   the opening, the memorial, the chain, the standing scenarios, the framework, and who comes only as far as it reaches
   the files (see the key below).
   - A life whose key matches takes the files up and writes only the manifest: about **250 ms off a kept start of
     1455** (about 17%), and the page's worker the same.
   - The cost is a key that must name every path by which who comes reaches the files. Miss one, and a life gets
     another's country.
2. **Hand the written files to the compiler as values** (ModuleSource's `Declared`, as the scene lowering's head now
   is).
   - This falls the census's world rows, but the quality gate's text count only where s0's cold start writes them.
   - It does not make the writing cheaper: the declarations are made either way, so it buys almost nothing of these
     250 ms. It is the boundary's cut (OR-8360), not this stage's.

The first pays most for its risk, provided the key is made safe.

## The key, and its oracle

**The key:** the country's key; then the origin, the opening, the memorial, the chain, the standing and the framework
as asked; then, of who comes:
- the party's size;
- for a company without an origin, each member's name, people and calling (the contacts are drawn from them);
- for an origin, the protagonist's name, people and calling, its kin binder, and the gear it holds (OpeningHeld).

It is built from what the assembler reads, not from what it happened not to read: a key that names too much only
misses the cache.

**The oracle:** a spec writes the files afresh and from the cache for a set of lives, and holds them equal byte for
byte, with the module compiled from them the same fact for fact. The lives:
- two people and two callings under one origin (the lives that share);
- a company of three with no origin (its contacts);
- the kin origin;
- the oubliette's held gear;
- a commoner of a standing alone.

Then the kept traces and the page's first frame must be unchanged, the quality gate's text count read before and after
(it is unchanged, since a cold start writes as it does now), and start-stages' "drawing taken up" before and after.

## The call

It pays, at about 17% of a kept start, the largest single cut left in it. But the key decides whether it is right, and
it needs the oracle's lives above, about thirty seconds of CI's suite. That is a round of its own, built carefully, not
the end of tonight's. Filed as OR-8388, with the key and the oracle as its How.
