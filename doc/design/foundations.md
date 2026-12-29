# Foundations

One room from the title to the fight. The owner, 7 November: *a unified design system / foundations approach so that
the UX doesn't seem to switch too sharply when moving through phases.* Every phase (the title, creation, the opening on
the road, play, the fight, the Book) takes its faces, colours, type, surfaces and shared controls from the tokens, and
a composition (`frame.css`, `stage.css`, `glance.css`, …) adds its own arrangement.

This page says the system as the sheets have it on 28 December. Its gaps, measured, and the order of mending them are
in [the review of that day](../reviews/2026-12-28-ui-foundations.md); `test/design-constraints.test.ts` holds each
count so that it only falls.

## Where the tokens are

One sheet defines them (OR-13350): `web/reader/foundations.css`, read first. The faces, the colours, the type's
roles (`--type-*`, fifteen of them), the 4 px grid (`--s1` … `--s6`), the panel and the choice row's grounds, depth,
plates, frames, motion, the safe zone, the tones by name, a row's states, the page's zoom and the pointer. The folio's
four sizes (`--fs-*`) are there too, set in the folio alone.

Two sheets set a token again, and only so: `web/reader/scale.css`, read last but one, for a size (an upright tablet's
type and row); a theme for its own inks (`books.css` under `[data-books]`). No other sheet sets a token on the root,
and none is defined that nothing reads (`test/design-constraints.test.ts` holds both).

## Tokens

| Group | Tokens | Use |
|---|---|---|
| Safe zone | `--safe-t` `--safe-r` `--safe-b` `--safe-l` `--page-top` | nothing pressed or read stands in the outer tenth of the screen; a page's question stands at `--page-top` |
| Ground | `--ground` `--surface` `--raised` `--lift` `--deep` | the room, the stage, a control, one under the hand |
| Ink | `--ivory` `--dim` `--faint` `--text-meta` `--edge` `--edge-strong` | words, meta words (a purse, an hour, a label), the faintest words, rules |
| Gold | `--gold` `--gold-glow` `--gold-line` | the aim followed, and nothing else (`test/design-constraints.test.ts`) |
| Accent | `--accent` `--accent-glow` `--accent-line` | chosen, focused, pressed or set apart, in a warm white: never the aim's gold |
| Touch | `--touch` `--touch-glow` | under the finger or the keys |
| Meaning | `--ember` `--verdigris` `--azure` `--violet` | the Atlas's danger, payoff, knowledge and wonder (`--tone-*`, glance.css), each with its word beside it |
| Measure | `--hp` `--shade-deep-blue` `--hour` | the hit points of one who is hurt, in oxblood, and nothing else; a line known for sure; the hour's tint on the ground |
| Faces | `--do` (Source Sans 3) `--told` (Newsreader) | naming the acts and the places / telling and speaking |
| Type, the rows' and tellings' | `--type-title` `--type-tell-lead` `--type-tell` `--type-choice` `--type-aside` `--type-label` `--type-key` | a place's name; told prose, its first line; a row; a row's aside; the small label; a key's cap |
| Type, the pages' | `--type-heading` `--type-ask` `--type-prose` `--type-body` `--type-lead` `--type-control` `--type-note` `--type-kicker` | a page's heading; its question; prose over a painting; the body; a chosen thing's sentence; a control; a note; the small capitals |
| Tracking | `--track-kicker` `--track-control` `--track-label` | capitals' letter-spacing |
| Space | `--s1` … `--s6` | the 4 px grid: 4, 8, 12, 16, 24, 32 |
| Surfaces | `--panel-ground` `--panel-edge` `--panel-shadow` `--panel-blur` `--choice-ground` `--choice-edge` (each with `-hot`) `--choice-h` | one panel over a painting; one choice row; a key's corner |
| Corners | `--radius` `--radius-mark` `--radius-control` `--radius-row` `--radius-panel` `--radius-pill` | square; a mark, 3; a control, 6; a row, 10; a panel, 14; a pill. Round is 50%. A sheet writes no other (DR-535) |
| Ink's ladder | `--ivory-4` `--edge` `--ivory-16` `--edge-strong` `--ivory-35` `--ivory-55` `--ivory-78` `--ivory-90` `--ivory` | ivory by strength: a wash, an edge, a firmer one, a strong one, then the strengths marks and words are set at |
| Shade | `--black-35` `--black-55` `--black-75` | black under a lifted thing and over a painting |
| Halo | `--halo` `--halo-wide` `--halo-soft` | the dark about a word over a painting: close, close and wide, soft |
| Ring | `--focus` `--focus-gap` | where the keys stand: one ring in the accent |
| Depth | `--shadow-lift` `--shadow-stage` `--glow-chosen` `--glow-go` `--glow-step` | lifted, the stage, chosen, the way on, the followed step |
| Plates | `--plate-far` `--plate-creating` `--plate-scene` | a painting behind play; behind the choice of a life; the opening's |
| Frames | `--corner` `--corner-w` `--ring` | gold corners; a portrait's ring |
| Motion | `--quick` `--settle` `--ease` | answer a touch; arrive (both 0 for reduced motion) |

The rest of the root's tokens are a row's states (`--row-hover` `--row-lit` `--row-press` `--row-out`, `--row-gap`,
`--row-neutral`), how an opportunity stands (`--cond-*`), the tones by name (`--tone-*`), the title's composition
(`--title-*`), the aside's width, the page's zoom (`--z` `--vw` `--vh`) and the pointer (`--cursor-*`). The twenty
that nothing read on 28 December (the review, §9, and four of menu.css's) were taken out.

## Components

- **The choice row** (`ChoiceRow`, `.choice-row`; menu.css its layout, row.css its states): the one row the game is
  played by, in the scene, a conversation, a fight, creation, the Book and Options, and at the title. One height
  (`--choice-h`), one face (`--type-choice`), one corner, its mark a short line at its left in its opportunity's colour,
  the same in every state of the hand and the keys.
- **The frame** (`PageFrame`): a background, a header, the narrative, the menu and the rail, each in its slot. The
  lookbook counts the pages made outside it.
- **`.kicker`**: small capitals in the meta ink naming the kind of thing that follows: a chapter, *You are at*.
- **`.ask`**: the question a page asks. `--type-ask` sets it in the telling voice; creation sets its own in the doing
  face.
- **The pressable** (`Pressable`, web/reader/pressable.tsx): what is pressed and is no row; the page writes a button
  nowhere else but the row's and the engine's choice (`Act.View`). `Pressable.View` draws the forms whose look is the
  atom's: a **mark** (`.rail-mark`: a glyph in a round of 44 px, named aloud) and a **quiet word** (`.quiet-word`: the
  Book's way back, the fight's log; never an instruction). `Pressable.Own` draws a pressed thing whose look is still
  its component's, a card or a tile or the game's mark; those are counted and the count only falls (DR-536).
- **`.option`**, **`.option.go`**: a key pressed, and the way on in the accent's warm white. From 7 November; the Book's
  way to the country is the one element that still bears it.
- **`.card`**: a choice held up (the campaigns' and creation's decks).
- **`.card-face`** (`CardFace`): a card of the arcana, 128 by 200, black-bordered, leaning toward the hand; opened
  whole by `CardWhole`.
- **`.calling-figure`** (`FigureMark`, `Figures.View`; the encyclopedia writes the same element with
  `FigureMark.svg`): one 64 px cell of the callings' sheet, white on black, read as a mask and filled in the ink of the
  words beside it. Three sizes, each a whole fraction of the cell, and no other: **tiny** 16 px (`.figure-tiny`, the
  making's rail), **icon** 32 px (`.figure-icon`, a row, an entry, the review, the encyclopedia) and **whole** 64 px
  (`.figure-whole`, the one come forward on the calling's step). Its pixels are never smoothed where they fall one for
  one on the screen's; where the cell is halved or quartered on a screen of fewer pixels, each two by two is evenly
  meant, aligned to the cell (the owner, 29 November: "they need to become design system elements"; OR-2512).
- **The sign of more** (`Scrolled`: `data-more`, `data-above`): a column that scrolls shows a line whole or not at
  all, and a small chevron in the meta ink at its foot or head.
- **`.cornered`**, **`.portrait-ring`**: gold corners and a likeness's ring, from 7 November. No element bears either
  today.

## Rules

1. No hex or rgba literal for a colour the tokens name; no font shorthand for a size the scale has.
2. Gold is the aim followed; the Atlas's colours keep AGENTS.md's colour grammar and always have words beside them.
3. A thing chosen, focused or pressed is lit in the accent, never in gold.
4. No interface commentary: nothing under a button saying its effect.
5. Motion respects `prefers-reduced-motion` (the motion tokens go to 0; decorative motion is removed).
6. No light moves: no gradient, glow, spotlight or band is animated, nothing shimmers or pulses; the embers are
   particles and the one exception (the owner, 29 November: "No wavey lights/spotlights/etc"; OR-2510,
   `test/small/no-flash`).
