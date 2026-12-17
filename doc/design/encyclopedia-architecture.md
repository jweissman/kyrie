# The encyclopedia's information architecture (2 December)

The owner, 2 December: "Can we please use the emblems more broadly and think about information architecture for the
encyclopedia? Most of the time major headings/groups aren't even in a TOC." Its opening page was "very boring
(literally just the four tiles, only one of which has an image)". The emblem language is
[direction-2026-11-29-emblems.md](direction-2026-11-29-emblems.md); the rows OR-7170, OR-7171, OR-7175.

## Before

| Where | What it held |
|---|---|
| The title's book (BookPages, in the frame) | four cards (Wonders, Ancestries, Callings, Perks), only the callings' with figures; "The rest of the book" |
| The encyclopedia apart, its landing | the four as big cards, a lede, a search, then "The rest of the book": eleven chapter cards, each a lede and a count |
| A chapter | a contents of its top sections, their groups only when fewer than twenty; the sections and entries |

Fifteen chapters, none grouped; no chapter's sections on the landing (the creatures' orders, the wonders' kinds, the
spells' levels, the lives' fourteen kinds: none reachable but by opening the chapter); a contents dropped its groups past
nineteen; the line glyphs on some entries' names, nothing on a section, a chapter or a card.

## After

**Nine parts, the ontology's emblems.** The book is read top-down by the owner's ontology sheet, each part headed by its
drawn emblem, each chapter in one part:

| Part (emblem) | Chapters |
|---|---|
| Wonder | Wonders; Arms, gear and treasure |
| Life | Ancestries; Lives and skills; Tongues |
| Calling | Callings |
| Perk | Perks |
| Magic | Magic and prayer; Conditions |
| Animal | Creatures |
| Plant | Plants |
| God | The gods; The old makers, and after |
| Plane | Imbar and the planes; Lands of rumour |

**The front door asks which book.** The books are the Imbarion (`Identity.books`, the owner's own name of 5 December,
OR-7720), set once and read by every client: the front door's masthead, each book's running head, the rail's tab and
creation's book pages. The masthead is the book glyph and the name in large rubricated small capitals, with its line, "A
Cyclopaedia of Imbar, in three books", over a double rule; the question follows in ink. Below
the book cards is a search across all entries. Each book opens on its subjects, using the same card layout: an emblem,
a title, a description even on a phone, and a quiet line of detail. The Callings card keeps its figures as a detail,
not in place of its emblem. Below the subject cards is the whole book's index: its parts, chapters and their entry
counts, and every major heading and group linked to its place.

**Set as an early manual** (OR-9570, EncyclopediaManual). Every listing, creatures and peoples included, runs in two
hyphenated columns ruled between, the handbooks of 1978 to 1981 its model. The columns are ragged right, not justified
as the old manuals' were: the page's rule against rivers (OR-7500) holds in the books too. On a phone, one column. A
listing is set in spreads of about a screen and a half (EncyclopediaManual.spreads), each balanced on its own and ruled
from the next, so that a long section is never two columns the length of all of it. An entry is kept whole in its
column, unless its spread holds one too long to stand beside another (or one alone, more than a few lines): that spread
runs it on into the next column, as a monster's entry ran on in the old manuals, its head, plate, kind and facts kept
together. An entry's name is the way to its own page, in ink. A subject's head and an entry's name are bold small capitals (small capitals, not a transform, so a name reads as
written), a subject's over a double rule. Facts are a stat line of bold capital terms with their colons and values in
the book face, between two rules. Tables are in the book face, ruled, never shaded. A plate is inset in its column; an
initial is set only where an entry is read alone. An entry read alone is the manual's article: its name and kind across
the page, its plate, facts and account in two columns.

**A chapter's contents holds every group.** Its sections and all their groups, each by its emblem; no group dropped for
being many. A chapter opens with its name and introduction. On a wide leaf, search and contents stay alongside the
reading; on a narrow leaf, search stays visible and the contents open on demand. Wide tables scroll inside the leaf.

**Magic opens with spells, not slots.** A table sets out the playable spells by calling and spell level, each linked
to its own page. It includes a calling's grants as well as the spells open through its specializations. The spell
listings and techniques follow; the slot tables stay together under Spellcasting.

**Categories by the emblems.** The engine names each section's and entry's category (EmblemCategories): the creatures'
orders by the monster sheet (the reference's demons are the fiends), the wonders worn and wielded grouped by their kinds
(rings, amulets, cloaks, staves, swords …) from the item and weapon sheets, the arms' weapons and gear by theirs, the
callings by their own, the rest by the ontology (a spell Magic, a perk Perk, a god God, a plane Plane, a plant Plant).
A section is headed by its emblem; an entry's kind line begins with its category's emblem and word ("[beast] Beast").

**Cross-references.** An entry's kind line links its category to the group it heads; a part's emblem on a chapter's
head links back to its place in the contents; "See also" stays; and a wikilink (`[[label|Entry]]`) in the book's own
text or a scene's script is a link into the entry it names, resolved when the book or the script is built.

**The wonders' sheet** is plates, not emblems: each of its nine is a singular thing (OR-7174), its illustration cut for
its entry when the world places it.
