# The character page: what it is for

The owner, 4 December: "A refresh of the character page would not be amiss … the information architecture and layout
and composition of the character page could use work. It's the kernel of the game; we should lavish some attention on
it." And on 3 December: "We shouldn't present both the eco-humanized description of the attribute and the number here.
Maybe there's a more advanced version of the character sheet you get at act II along with the map." This note says what
the page answers, in what order, and what is held back. The page is `web/reader/character-page.tsx` on the folio
(`folio.css`); its model is the engine's (`CharacterSheets`, `ScreenModel`'s member rows); the contact sheet is
`bun scripts/contact-sheets.ts --walks character --sizes 1280x800,1440x900,390x844`.

## At a glance: the head band

A player opening the page asks five things, in this order, and the head answers the first three without scrolling.

1. **Who they are.** Their likeness, round and held by its face; the name; their people, calling, level and what
   they once were; the sign they were born under or the school they serve, where either says something they do.
2. **How hurt, and what is changing them.** One line under the name: *badly hurt · poisoned, weary*. The hit points
   are said once, by the measure at the head's right, never again in words beside it (before, they were said twice).
3. **Who else is with them.** The company by their faces, at the head's right above the measures, in the page's
   own flow, each named beneath; the one shown ringed in ink. Choosing a face turns the page to them. (Before, a
   dark pill of faces floated over the pack at the foot: nothing floats over text, and the folio is one material.)
4. **What they can do now.** The first column: techniques and spells as names (one read beneath at a time), what is
   prepared today, what they know and what they hold.
5. **What they carry.** The third column: what is in hand and worn, then supplies and the rest, each chosen beside
   itself, with the purse beneath.

Between the head and the columns: their **temper**, the six qualities on one ruled line, each said by its graded word
(*mighty, spry, intuitive …*), and a development to spend where there is one (it comes before everything below it, since
it is the one thing on the page to decide).

## In a fight, and how they hold out

The middle column: what they strike with and what a blow does, what they need to land one, their armour, what a foe
needs to land one on them, who goes first, and their saves. A save whose kinds differ says each figure once with the
kinds it holds against (*+1 magic and sleep · +2 charms and fear*), not the figure, its exceptions, then all the kinds
again. These are numbers because a fight reads them as numbers; they stay on the ordinary sheet.

## Who they are: the persona

Beneath the columns, before the figures: **who they are**, in eco's twenty-six graded words (the owner, 3 and 4
December: "according to eco, shouldn't you have four quadrants and tons of attributes?"), in four quarters side by side
(physical, social, mental, spiritual; two at a tablet, one under another on a phone), each quarter's words read as a
line of prose: *impetuous, mighty, crafty, nimble, convincing, unwell*. A word's own name (verve, brawn …) is told to
a pointer resting on it. The words are the world's facts of them (core.kyr's `persona`), drawn by the person template
keyed by who they are; their wealth is the company's coin and their sway its station, so those two move with the world.
A persona word is never said with its figure, before or after the figures are earned: it is a portrait, not a table
(the figures stay the six qualities'). The six are not yet derived from the persona (OR-7420).

## Reference, earned: the figures (act II)

The qualities' scores are reference, not the life. On the ordinary sheet a quality is its word alone; the number is
never beside it (OR-7410). Once **the figures** are earned, a world fact like the map's (`Earned`'s `the_figures`: any
of the company at the fourth level, the end of act I, written by the engine and kept), the same line says each quality
by its score and what a check on it adds (*16 · +3*), and a section at the page's foot says what each quality bears on
(the rules' own words: *blows struck with a weapon in hand …*). The engine decides which (`QualityRow.said`,
`CharacterSheet.figures`); the page and the Spectrum draw what it says. No toggle on the page.

## Decisions, as trade-offs

- **Word or number, by act.** The figures arrive with the lenses at act II rather than by a find (a book of the body,
  a trainer), so that the page grows on the same rhythm as the rest of the game. A find could be added as a second
  way to earn them without touching the page. The development's own lines still say numbers (*13 → 14*), since a
  point spent is a figure moved; it shows no word beside them.
- **Faces held by the face.** A likeness's painting covers its round frame at the face's own point and is drawn larger
  about the point that brings the face to the middle (`LikenessFrames`: the crop of a calling's portrait 1.5 times, an
  old master's half-length twice). The frame is always covered; the face lands within a sixth of the middle for every
  portrait in the corpus. The engine computes it, so every client draws it alike (OR-7412).
- **Order of columns.** What they can do now comes first, how they fight second, what they carry third: at a tablet the
  pack drops beneath the two, on a phone all three stack in that order.
- **One material.** Ink on the parchment, hairlines and no boxes; the measures' bars are the only colour.

Guards: `test/small/sheet-word-or-number` (the engine's sheet: word or number, never both; every portrait framed and
covered), `test/company-faces-browser` (at 1280, 1440, 1920 and 390, companies of one, three and five: each
likeness fills its frame, centred, inside its row; the company's row in the head's flow, over no words).
