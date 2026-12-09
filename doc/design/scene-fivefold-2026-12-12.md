# Scene's five kinds: Places, Faces, Ways, Things, Matters (12 December)

The owner, 12 December (asks/2026-12-12-scene-fivefold.md): "a fourfold for organizing Scene kyr -- ie Places, Faces,
Ways, Things … there should be a fith category … 'Oddities' … making sure it's easy to say simple things in Scene and
possible to say complex ones, to define a deep place/face/way/thing/etc or to factor it out into its own scene file if
needed … At some level it's all one product".

## Where the dialect stands (main, 12 December)

The fourfold is half there, and said more than one way:

| Kind | Said today as | Deep form today |
|---|---|---|
| Places | `## Places` lines | none (a SCENE page is a place's scene, not the place) |
| Faces | `## Cast` lines, and the front matter's `cast:` | `PERSON` page |
| Ways | `## Ways` lines | none |
| Things | `## Things` lines, and the front matter's `things:` | `THING` page |
| the fifth | `## Glossary`, `## Stakes`, `## Aims`; the front matter's `facts:`, `claims:`, `flags:` | `SITUATION`, `EVENT`, `QUEST`, `ENDING` pages |

Every new need added its own section or key (Stakes, Aims and `flags:` came on 12 December): the dialect is growing by
accretion. Two ways of saying a face (`cast:` and `## Cast`) or a thing is the opposite of "easy to say simple things".

## The design

**1. Five kinds, each with one line form and one page form.**

| Kind | Section (one line an entry) | Page (a deep one) |
|---|---|---|
| **Places** | `## Places`: `the yard: an open yard behind the mill (within the mill; outdoors)` | `PLACE THE MILL` |
| **Faces** | `## Faces`: `WENNA: Wenna Hale, the miller's daughter (in the pit) …` | `FACE WENNA` (today's PERSON) |
| **Ways** | `## Ways`: `the grate: from the pit up to the cellar; forced open` | `WAY THE GRATE` |
| **Things** | `## Things`: `the bellrope: the alarm-bell rope (in the cellar)` | `THING THE BELLROPE` |
| **Matters** | `## Matters`: claims, facts, stakes, aims, debts, clocks, each a line of its own kind | `MATTER MILL HELD` (today's SITUATION); `EVENT`s as now |

A simple thing is one line in its section. A deep one grows a page of the same name, which may hold its own sections
(a place's page its own `## Places` for the rooms within it, its own `## Faces` for who is found there).

**2. The fifth kind: Matters.** What is going on rather than what is there: what people hold true (claims), what is
so (facts), what is at stake, what is aimed at, who owes whom, what happens at an hour. The lead's call, against
"Oddities": the fifth kind is the situation layer, and "oddities" reads as curios or wonders, which are Things (or
Places) with a wonder about them. If the owner meant the wondrous by it, wonders stay a quality of the other four
(`(a wonder)`), drawn as the Atlas draws them.

**3. One way to say each thing.** The front matter keeps only what is about the file (id, title, description, where,
when, carries, gear). `cast:`, `things:`, `facts:`, `claims:` and `flags:` move into their sections; the glossary stays
the script's own words for conditions, a part of Matters.

**4. Factoring out is a cut and a paste.** A module's scene files are read as one (SceneNames already reads every file
of a module at once), so a page moved to its own file (`the-mill.scene`, its front matter `within: the ford`) is found
by the same name; no reference changes. A region's general Places and Faces live in the region's file; a point of
interest with many subplaces gets a file of its own.

**5. Containment is the place tree.** A place is within another (`within`), and nothing else; who and what is found in a
place is said where they are (`(in the pit)`), and a way says the two places it joins. This is the first of the three
shared concepts (owner-campaign-structure-1209: the place tree, containment only), and the engine's containers,
navigation and the Atlas read the same tree.

**6. One product.** The five kinds are the world's own model, not the dialect's: the place tree, the people, the ways
(travel and the map), the things (the pack, the trader's stock, the body plan), the matters (belief.kyr, the debt
family, stakes, aims). The page's lenses are the same five (places, people, ways, things, what is going on); the
encyclopedia's entries the same; the Glossary the script's words for them. Each surface reads the kind it shows.

## Order

1. A reference for the dialect, short, written from this (packages/kyr-lang/doc), each kind's line and page with one
   example; the forms not in it retired with a lint warning, then an error.
2. The oubliette moved onto the five (it uses all of them), and the fading hero, as the two demonstrators.
3. `PLACE` and `WAY` pages, and a page factored into its own file, proved on a point of interest with subplaces in the
   reference town (the barrow's first level, or the woods' glasshouse).
4. Then the corpus by the reviewer's rule: the conversion that deletes the most private machinery first, never all 58 at
   once.
