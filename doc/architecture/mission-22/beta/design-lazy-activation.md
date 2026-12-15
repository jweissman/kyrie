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

## The next deferrals, in order

3. The raiders' far word (their tellers at s2 and s4, 14 and 19 hexes; no people): a placement's hook modules held
   apart from its body, about 55 ms cold.
4. The howe and the arcology (about 0.3 s cold each, the two costliest after who comes): their first-town hooks split
   into word modules that import nothing of the site, the site held until its approach is entered. Authoring, not
   engine work.
5. The drawing of the country (825 ms warm: the kits placed and placing 430 of it) is the other dominant stage; it is
   kept by a country made ahead (CountryCache) and is not a deferral.
