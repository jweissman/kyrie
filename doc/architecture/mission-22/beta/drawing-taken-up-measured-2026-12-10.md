# The drawing taken up: what a cache of the country's writing would really save (OR-8388, measured again)

10 December, the maturity track (writing-1210). These measurements correct the estimate in
drawing-taken-up-2026-12-10.md before anything is built. Load was 0.1–0.6 on every run; every probe is removed.

## What changes the estimate

Of the 112 files two lives write alike, much is already taken up rather than written: the country's writing is kept
by CountryWritings (the RegionWriter's lines and files, on disk beside the country), and the kits' placing by
RegionHeld. What those parts cost now is mostly reading their keeping back.

| Part | ms | Already kept? | What a whole-writing cache would do to it |
|---|---:|---|---|
| WorldStart.begun | 85–88 | no | **must still run**: the origin, the opening's held gear, the standing and the protagonist are who comes, and it writes from them |
| CountryWritten.write | 71–87 | yes, its files: read back from disk in 31–35 ms (8.6 MB parsed) | replaced, but its own read stays: a whole cache is read back too |
| spread | 39–41 | no | replaced |
| RegionHeld.of | 31–41 | yes (the placing, and its composition, Composition.keep) | stays |
| StoryPeople.held | 17–19 | no | replaced, or kept with the rest |

The writing steps change no part of the region (checked: spread and begun leave it as it was; only RegionHeld adds
what is told), so a cache of their files is sound if its key is.

So a cache of the writing that comes after begun replaces spread, the rest of CountryWritten and the stories' names:
about 40 + 45 + 18 ms. It adds back the reading of its own keeping, some 6 MB of JSON: about 25–30 ms on this machine,
as the writings' read is.
- **In a new process** (the terminal, the page's worker): about **75–85 ms off a kept start**, some 5–6% of 1455 ms
  on CI. That is not the 250 ms (17%) the first estimate took the whole stage to be.
- **In the same process** (a second life in one session), the files are held as strings, and the saving is about
  100–120 ms.

## The oracle, landed

test/country-kept's second case (11 s: CI's suite) sets out each of six lives into iscoed twice: drawn and written afresh, and
taken up from a country kept by another life's start (CountryCache with a store). It requires every file equal byte
for byte, by path. It passes on today's code, so today's keeping (CountryWritings, RegionHeld, WorldDrawings) writes
each life's files as a fresh draw does. The six lives are:
- an origin, as Aud the warrior and as Brann the cleric;
- a company of three with no origin;
- the kin origin;
- a commoner alone;
- the oubliette, whose company's gear is taken.

It is the spec any cache of the writing must pass.

## What reads who comes, for a key

Found by reading the assembler, and now held by the oracle's lives:
- the contacts of a company with no origin (WorldAssembler.contacts), drawn from each member;
- the family (`own`, and `folk` for the kin origin), read by StoryPeople.folk only for kin;
- in WorldStart.begun: the protagonist's name (Origins.write), the life as made, each member's gear (OpeningHeld.gear),
  and the member's standing (Standings.modules);
- the company (its size, its contacts, Standings.started), read by CountryWritten.

A cache keyed after begun names these by what they produced (the begun's files and modules, the contacts, the family,
the company), not by the party's fields. So a reader of who comes added before begun reaches the key through what it
writes, and only a reader added after begun, in the cached steps, could be missed. That one the oracle's lives would
catch, where it reads a field they vary.

## The call

The cut is sound by this key, but it pays about 5–6% of a kept start, not 17%. And it adds a third keeping of 6 MB per
country beside two that already exist. I stopped here, with the oracle landed and the cut left as OR-8388's How
(revised). The kept start's larger costs remain:
- who comes installed: 668 ms;
- the first frame: 244 ms, which no keeping yet touches and is the next to measure.
