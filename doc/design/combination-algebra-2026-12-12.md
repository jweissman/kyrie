# The combination algebras: loaded, grown by experiment, and a map through the professions (12 December)

The owner, 12 December (asks/2026-12-12-combination-algebra.md): make sure we have all the combination algebras, think
through how they work, load them, produce open-ended combinations, build an alchemy workbench, grow the algebra by
experiment, and use the profession algebra to plot "a map through our professions, which currently are a huge
undifferentiated list". The prior art and its four uses (an economy, inheritance, perk trees, connections) are in
doc/design/direction-2026-11-29-concept-algebra.md.

## What we have (measured 12 December)

**Cartesia's algebras** (`~/work/cartesia/tce/data/concepts`, the owner's own, so they may be brought over): one rule
form, `A + B = C`, in sixteen domains and a general list.

| Domain | Rules | Concepts | Roots | A + A |
|---|---:|---:|---:|---:|
| feelings | 13,415 | 1,134 | 25 | 681 |
| archetypes | 3,027 | 1,246 | 15 | 204 |
| objects | 2,453 | 663 | 16 | 142 |
| colours | 1,266 | 82 | 21 | 54 |
| settings | 1,119 | 547 | 14 | 110 |
| events | 669 | 311 | 17 | 83 |
| elements | 361 | 255 | 16 | 100 |
| occupations | 356 | 288 | 15 | 89 |
| species | 184 | 184 | 7 | 35 |
| ideas | 138 | 123 | 4 | 22 |
| creatures | 96 | 96 | 13 | 13 |
| landforms | 61 | 54 | 3 | 48 |
| effects, backgrounds, climates, others | 65 | | | |
| the general list (combos) | 23,017 | 4,563 | 85 | 1,584 |
| the archetype basis | 105 | 80 | 3 | 14 |

A root is a concept no rule makes; every other concept is reached from the roots.

**Kyrie** runs none of it yet:
- 383 professions (data/catalog/professions.json, written from the paintings' census) in thirteen coarse kinds
  (trade 68, learning 63, stage 59, faith 41, court 37, arms 29 …). Only 116 are named in the occupations algebra;
  267 have no place in any graph.
- The people's natures, roles and graded features (data/generation/scenes/natures.json, from the same direction's
  eco and chancery models), drawn by Deem but not combined.

## How an algebra works

An algebra here is a **partial, commutative operation on a set of concepts**: two concepts may combine into a third.
Four readings follow from the rules alone, and each is useful:
- **Roots and depth.** A concept's depth is the fewest combinations that reach it from the roots. Depth is rarity and
  rank: a root occupation is common, one four combinations deep is rare (an armorer is a blacksmith twice).
- **Parents.** The pairs that make a concept are its lineages: an inheritance (a child of a baker and an innkeeper may
  be a tavernkeeper) and a teaching (a poet is taught by an artisan and a muse).
- **Neighbours.** What a concept makes with each other concept is where it can go: a calling's or a profession's
  paths onward. This is the radial, graph-oriented view: a character is a point, and its neighbours are what it could
  become.
- **A + A.** A concept combined with itself is its mastery (Blacksmith + Blacksmith = Armorer). Every domain has many
  (feelings 681), so mastery is native to the form.

## Loading: one form, one table, one lint

- **The source** stays the owner's line form, one file per domain under data/generation/algebra/ (`occupations.algebra`,
  `objects.algebra`, …): `A + B = C`, a comment `#`, an id per concept where its name is ambiguous. Kept as text so it
  grows by hand and by the workbench, and diffs read as rules.
- **The table** is a Deem table compiled from it (Kyr's header files for procgen, AGENTS.md): `combine(a, b)`,
  `parents(c)`, `depth(c)`, `neighbours(a)`, `roots()`, keyed by stable ids so draws by identity hold.
- **The lint:**
  - every result reachable from the roots;
  - no concept named two ways;
  - each Kyrie concept that claims a domain placed in it (a profession is a root, or reached, or listed unplaced
    with a reason).
  - The census of unplaced only falls (a ratchet).

## Open-ended combination

Where two concepts have no rule, the algebra still answers, in three steps, and says which it used:
1. **A rule:** the algebra's own.
2. **By kind:** the concepts' kinds combine (Kyrie's thirteen profession kinds have their own small algebra: trade +
   faith = a temple's steward, arms + roads = a caravan guard), and the answer is the most common concept of that kind
   pair.
3. **A candidate:** a new concept composed from both: a name drawn by Deem's templates (a hedge-priest, a river-judge),
   a kind, and its parents. A candidate is shown and kept as a proposal, never put into play unreviewed. Kept, it is
   written into the algebra's file as a rule, so the algebra grows by experiment (the owner: "shape it around
   experiments, find things that seem interesting, keep growing and expanding it").

## The alchemy workbench

First a tool, then, if it earns it, an instrument in play.
- **The tool** (`bin/kyrie algebra`):
  - `combine <a> <b>`: the result, its depth and which of the three steps made it;
  - `tree <c>`: its lineages back to the roots;
  - `near <a>`: its neighbours;
  - `census [domain]`;
  - `bench`: an interactive loop. Pick two, see the result, keep or reject a candidate, and the kept ones written
    to the file.
- **In play** (later, after the reference game's fifth-expedition question): alchemy as an activity at a bench. Two
  reagents make a third by the objects and elements algebras. The Arcane Chandler's reagents (grave-wax, lapis,
  cinnabar, verdigris, the shrine bees' honey) are found that way, and a discovery is a rule the character learns
  (knowledge belongs to characters). This is the owner's earlier thought for the arcana too: two carried cards whose
  concepts combine show a third.

## What it is for, in order of leverage

1. **A map through the professions.** All 383 placed: the 116 by their rules, the 267 by authored rules or by kind,
   each with depth and lineages. A generated page (doc/architecture/profession-map.md) draws the roots, the
   generations and the kinds as clusters. The 172 occupations Cartesia has and Kyrie does not are the first
   candidates for new professions and backgrounds (each needs a likeness from the corpus, or stays a background
   without one).
2. **Backgrounds and origins:** a life's origin read as two concepts combined (a sailor's child taken in by a temple),
   which gives each origin lineages and a voice.
3. **Character aspects by combination:** the graded features and the sixteen roles combined, so a person is a
   point with neighbours (a counselor who is also a mastermind is a spymaster), and a character grows along edges.
   The arcane ladder already names "the profession algebra carried to its end" as a way into the Technomancer.
4. **Inheritance and the economy** (the direction's (a) and (b)): a child's trade from the parents' combination; a
   town's trades from its people's.
5. **Combination perks:** two perks held together unlock a third.

## Order

1. **The loader, the table, the lint and the census** (OR-8351): the occupations algebra first, its 356 rules.
2. **The profession map** (OR-8352): every Kyrie profession placed, the unplaced census as a ratchet, the generated
   page.
3. **The workbench tool** (OR-8353), with candidates kept by hand.
4. **Open-ended combination** by kind and by candidate (OR-8354).
5. **Character aspects by combination** (OR-8355), a direction.
6. **Alchemy in play** (OR-8356), a direction, after the reference game's question.
