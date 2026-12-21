# Dissolving the adventures into the world: a de-risked strategy (28 December)

**The owner, 28 December:** "a big prelude to gamma needs to be decomposing the existing adventures into repeated
situations". Then, defining it:

> (a) turn scenes from existing stories into scenario tables you can roll on; (b) reassemble larger stories as frame
> stories with rollable components and variable elements; (c) extract picaresque stories that don't logically _need_
> to be part of a larger mission into a table of picayunes that can be attached to any generated element; (d) assemble
> more things organically through procgen and world assembly level (a lake gets a fishing-hut generated, which may
> spawn a fisherman, which may have adventure hooks/history of his own). In the end there should be almost no
> _literal_ adventures left, and tons of headroom hopefully (we shouldn't count recurring scenario prose towards the
> headcount basically)

It lands on the owner's pattern language for story shapes
([direction-2026-11-28-story-shapes.md](../../../design/direction-2026-11-28-story-shapes.md)):
- **thread:** what persists through a story;
- **beat:** an act's dramatic function;
- **situation:** a staged trouble with roles;
- **shape:** a grammar of beats over threads;
- **saga:** shapes bound to the world, filled from a library.

It also lands on what already rolls:
- the 20 library situations in data/situations;
- the 6 kits;
- Deem's tables and templates (.kyrt, keyed draws);
- the goings-on (the circus).

## The corpus (measured on main, 28 December)

- **Adventures:** 84% of the corpus's 1,581,891 words (24 works counted, 1,082,705 words).
- **Talk-led:** hundreds of topics each (Book of Faces 537, Quittance 343, Gosse's Company 293), and almost no
  authored fights or trades.
- **Unique prose:** 1.6% of their words are repeated verbatim. Structure repeats; words do not.
- **Long prose:** 23% of quoted adventure prose lies past a passage's third sentence, where the owner's axe applies.

### How detachable each part is

The coupling that decides how a part comes out is shared **story state**: the relations, measures, flags and aims one
file reads that another sets. People and places named across files are not coupling. A table row or a situation
rebinds them as roles, which is the point of it.

Counted per file, by the number of other files' story state it reads:

| Coupling | Words | Share | Comes out as |
|---|---|---|---|
| Detachable: no state from its siblings | ~108,000 of the 24 (188,678 across every adventure folder, in 414 files) | 10% | **(c) picayunes**, almost as they stand |
| Light: 1 to 3 shared facts | ~260,000 | 24% | **(a) scenario tables**: a thread or two rebound as a role |
| Story-bound: 4 or more | ~715,000 | 66% | **(b) frame stories**: the story's state machine re-authored as threads and beats |

**The adventures differ widely:**
- **Episodic:** Quittance, the Grand Tour and the Parliament of Books are 40–50% detachable or light.
- **Woven:** Book of Faces (95% bound), Hessel (97%) and Winter in Carth (91%) are mysteries, each with its own state
  machine.

**The largest detachable files** (the first picayunes):
- the-grand-tour/remainder.kyr (5,117 words);
- let-one-remember/scarp.kyr;
- winter-in-carth/road.kyr;
- the-dorothea/lamp.kyr;
- parliament-of-books/calamy.kyr;
- candlewing/site.scene;
- wetdrusilla/raiders.kyr;
- muster/companions.kyr;
- stillhours/night.kyr.

A file is a coarse unit; a scene within a bound file may be detachable. The census below reads at the scene's grain.

**Read again, the same day** ([story-shapes-findings.md](story-shapes-findings.md)): counted both ways (a file
neither reads its siblings' state nor is read by them) and with Discoveries and scene flags as state, only 1–3% of
adventure words are detachable as written; the median file shares 10–20 facts. The table above is the one-way count.
Lifting is therefore mostly rebinding state as roles, and threads, one binding a story, are what make it cheap.

## Counting what dissolves

As the owner rules, a table's prose is counted once, however often it is rolled, and recurring scenario prose does not
count toward the headcount. Two measures follow:
- **Literal adventure words:** the prose of works still installed whole. This is what the budget (OR-10360) holds; it
  falls as adventures dissolve, toward "almost none".
- **The library's words:** situations, scenario tables, picayunes, frame-story components. Reported, not budgeted, and
  read with what they serve:
  - how many generated elements each can attach to;
  - how often each is rolled in the walks;
  - its variation (rows per table).

The headroom is twice over. The word budget is freed. And the start and the heap are freed too: a literal adventure is
installed whole at the start, about 6 MB of heap a module (memory-heap-1201), while a table is read lazily when a
generated element rolls on it.

## The engine's prerequisites

What each move needs, and what exists:

| Move | Needs | Exists | Missing |
|---|---|---|---|
| (c) picayunes | A table keyed by what an element is (a lake, a fishing hut, a fisherman, a ruin, a road), rolled at assembly or on arrival; a picayune's roles bound to that element and its neighbours | Deem tables and keyed draws; situations' `Stage … of … at` | Attachment by element kind, as tags on what world assembly makes; a picayune as a declared unit with its roles |
| (a) scenario tables | A scene with variable roles and elements, rolled into a place | Library situations with roles; kits; .kyrt | A scene's own Kyr made generic: its people and things as roles; its state as the situation's phases (Situations, OR-9506) |
| (b) frame stories | A thread bound once and carried through acts chosen by beat (the story-shapes direction) | Lineage and Situations; incidents with `after` | Threads and shapes themselves: gamma's, proved first on one frame story |
| (d) organic assembly | An element that spawns elements with odds, each able to carry picayunes and a history (the lake → the hut → the fisherman → his hooks) | World assembly and placement; Deem; generated people with names and callings | A generative chain declared in data, its draws keyed by stable identity (OR-10361 first: a library entry today reshuffles other worlds) |

## The order (de-risked: the cheapest proof of each move first)

**Phase 0, the ground (before any adventure is touched):**
1. **Pins into properties** for every adventure's specs: entries reachable, threads resolved, endings reached, no gold
   round, no told breach. Otherwise dissolving an adventure moves dozens of exact-transcript pins.
2. **OR-10361 mended:** draws keyed by stable identity, so a new table row moves nothing else.
3. **The two measures above in the nightly:** literal adventure words, and the library's words with their reach. The
   budget is ruled on that basis (OR-10360).
4. **The scene census:** every adventure at the scene's grain, each scene classed detachable, light or bound, with its
   roles and the state it reads.

**Phase 1, (c) and (d) together, the smallest end-to-end proof:**
1. One generative chain declared in data, the owner's own: the lake, the fishing hut, the fisherman, his hooks and
   history.
2. One picayune table keyed by element kind, filled first from the detachable files above.
3. Proof:
   - in a walk across a few seeds, picayunes appear on generated elements, are found, and are played to their end;
   - nothing else moves;
   - the literal words fall by what was lifted.

**Phase 2, (a):** scenario tables from the light files, an adventure at a time, smallest and most episodic first.
Each scene's people and things become roles, and its state becomes a situation's phases. Once Phase 0's properties
hold, this is content work and runs in parallel: one authoring agent an adventure, gated by its property spec.

**Phase 3, (b):** threads and shapes built (gamma's language work), proved on one frame story. Low Water or Gosse's
Company: woven, but with a clear spine. Then the woven mysteries are re-expressed as frame stories with rollable
components. Book of Faces, Hessel and Winter in Carth last; the owner may rule that one or two stay as set works.

## The risks

| Risk | Held by |
|---|---|
| The voice is lost when scenes become rows | A row keeps its own prose; it is rolled, never rewritten by generation. A listening pass (teleplay, radio) on a sample before and after each adventure |
| Every lift moves dozens of pins | Phase 0's properties first; the cost of change read as a number |
| A generic scene loses what made it land (who it was about) | Roles bound to the element it attaches to and its neighbours, so a picayune is about this fisherman, at this lake |
| Picayunes everywhere make a noisy world | Odds and caps per element kind, and the composition rules (sparse, so that what matters feels relevant), read by the world gate's variety and density measures |
| Placement reshuffles other worlds | OR-10361 before Phase 1 |
| The language cannot say a scene as a role-bound table row | The friction filed as rows during Phase 1, and language work ranked by how much of the corpus each gap holds back |

## For the owner

1. **The count:** literal adventure words budgeted and falling; table prose counted once and reported, not budgeted.
   Is that the rule?
2. **The first chain:** the lake, the hut, the fisherman, as Phase 1's proof. Or another the owner would rather see.
3. **Set works:** may one or two woven mysteries (Book of Faces, Hessel) stay whole as rare set works, or do all
   dissolve?
