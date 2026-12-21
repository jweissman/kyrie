# A pattern language for story shapes

**28 November, the owner's direction,** with the lead's sketch of how it sits between the kits (OR-2151, OR-2152) and the
sagas (doc/design/direction-2026-11-28-sagas.md). It is Gamma's, with one proving case in Beta's reference game.

## The owner's words

> I guess just in addition to shrinking the amount of Kyr we have to parse (although we may instantiate them
> eventually, hopefully we can defer that) -- it would be nice just to encapsulate into story-seeds and shapes and kits
> if only to reduce repetition and help authors identify, "Okay, am I designing a story, or a new set of rows in a
> table for an existing story shape?" -- More generally, can we abstract over story shapes themselves in different
> ways -- can we have a design a language where the same macguffin travels through several different acts, each chosen
> by procgen but featuring the selected plot element prominently; where the acts are chosen by tags, 'rising-action'
> or 'falling-action' for scenes that are obvious increasing or decreasing tension overall. A pattern language for
> story shapes

## Five units, each a value the next can name

| Unit | What it is | Written by |
|---|---|---|
| **Thread** | What persists through a story: the macguffin, a person, a debt, a curse. A typed role bound once for the whole shape, keeping its identity through every act (identity and form, doc/design/direction-2026-11-26-transformations.md), its history recorded act by act. | the shape declares it; the saga or an author binds it |
| **Beat** | One act's dramatic function: setup, complication, rising, crisis, climax, falling, resolution. It also says what the act does to the thread: reveals it, moves it, endangers it, transforms it, or settles it. | declared on a situation |
| **Situation** | A staged trouble with roles: a kit, or a hand-written set piece (data/situations; `Stage … of … at …`, OR-2152). It declares the beats it can serve and which of its roles a thread may fill. | authors, often |
| **Shape** | A grammar of beats over threads, for example "the object sought": setup (the thread named), then rising 2 to 3 times (the thread moves), then crisis (the thread endangered), then resolution (the thread settled). | authors, rarely |
| **Saga** | Chooses shapes by need, binds their threads to the world's things and people, and fills each beat with a situation drawn from the library. | a very few |

**The macguffin travels.** A shape's thread is bound once (the brothers' old writing, say). Each beat's situation is
staged with the thread in one of its roles: the object the trouble is about, the prize, the thing at risk. So every
act, though chosen by procgen, features the plot element prominently. The thread's history (found here, stolen there,
traded, read) is a semantic record that the book and later acts can read.

**Tension is declared and then proved.** A beat names its function, as the owner asks: rising, falling. The tag cannot
lie, because the compiler checks it against what the situation does (the facets ruling's spirit: AGENTS.md, inferred
from what Kyr does):
- a **rising** beat must raise a measurable stake (danger, a cost, a clock, a loss);
- a **falling** beat must lower one or settle one;
- a **crisis** must put the thread itself at risk.

The same readings give the Experience tree its tension curve per act.

## What it gives authors

**"Am I designing a story, or rows for an existing shape?"** A new adventure is first read against the library. The
shapes census (doc/adventures/shapes-2026-11-28.md) is its first edition: the Silent Bell, the Rite That Failed, the
Broken Crossing, the vessel that won't wait, the Ash's Count, and seven more. Lint can say "this reads as the Rite That
Failed: stage it with these bindings, or say what it does that the shape does not". New rows in a kit's tables are
cheap and preferred. A new situation is for a beat the library cannot serve. A new shape is rarest of all.

**Less to parse, later still.** A shape and its situations are silver values (the three Kyrs' medallions). A beat's
situation is staged only when the story reaches it, and placed lazily like any deferred placement (the horizons plan).
So the corpus shrinks in what is written, and a world installs only the acts it has reached.

## In Kyr (World Kyr's grain, a sketch to be proved)

```kyr
Shape object_sought "the object sought" {
  Thread object is thing.  Thread seeker is person.
  setup names object.
  rising 2 to 3 moves object.
  crisis endangers object.
  resolution settles object.
}
Situation silent-bell serves rising, crisis with object as bell.
```

The construct reuses what exists: roles bound as Stage binds them (`bound to`), beats read like the declarations
Occasion and Promise already compile to semantic records, and the shape's grammar is checked where the staging's roles
are.

## The proving case: the brothers' writing, in the Barrow

The errand's object, the brothers' old writing, is bound as a thread. Five expeditions fill a small shape (setup,
rising, rising, crisis, resolution) from two kits and the barrow's own levels. On each return the saga chooses the
next beat by what the last expedition did. The writing is found in the light-box (rising), taken by goblins who would
sell it (crisis), traded for or won back in the town (falling), and read at the shrine of Lugh (resolution).

**Held by:**
- a transcript of five expeditions;
- a pin that each beat's situation features the thread in a role;
- the tension check on each beat.

## Rows

OR-2160s belong to the kits builder. This direction is OR-2220 in the lead's block, a direction taken up after the
Barrow saga's first episode (doc/design/direction-2026-11-28-sagas.md).

## Beats require capabilities (the middle architecture review, adopted)

A beat also declares the semantic capability it needs (a custody transfer, an adverse claim, discoverable evidence),
and staging fails if the installed world cannot supply it. "Story shapes must arrange opportunities; they must not
author outcomes the world machinery cannot produce." The proving case, the brothers' writing, is the review's first
slice too (OR-2334): see doc/architecture/mission-22/beta/review-2026-11-28-middle.md (archived: docs-prune-2026-12-28).
