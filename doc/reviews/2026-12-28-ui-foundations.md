# The page's foundations, reviewed

28 December 2026. A review of the painted page's interface and its design system, asked for by the owner: "a thorough
review of Kyrie's UI and design system, and look for ways to introduce uniformity/foundations". It reads the sheets by
count, the pages by eye and by measurement in a browser, and ends in an order of work.

## The verdict

The page a player sees is far more uniform than its sheets. The row is one row: on all ten core pages it has the same
face, size, height, corner and mark. The frame is one frame, the Atlas's colours come from the engine, the safe zone
and the sign of more are each said once, and the lookbook draws both clients from the same rows.

The uniformity is held by hand. Words are set by a role token 57 times and by hand 608 times. Colours are written out
478 times. A row's ground is decided page by page. Two generations of design system (7 November's foundations and
Mission 21's tokens) each define a type scale, and most of the page uses neither. A new page therefore costs a new set
of sizes, greys and overrides, and the room changes a little at each door: a person's name is set in five ways on five
pages, and one small label in twelve.

The foundation wanted is small: one home for the tokens, one scale of type roles, a row's ground given by its
surface, and the counts held so that they only fall. The first step, the counts, lands with this review.

## The method

- **The sheets by count.** Every rule of `web/reader/*.css` (26 sheets, 7,137 lines, 3,654 rules) read for its
  tokens, literals and selectors. The counts of this page are of the tree at 343f7ed9.
- **The pages by eye.** `bun scripts/contact-sheets.ts --core --sizes 1280x800,390x844`: the title, creation, a place
  at rest, the character, the sheet, a conversation, trade and three moments of a fight, at a desk's size and a
  phone's. Twenty pictures, none missed.
- **The pages by measurement.** The same walk at 1280 by 800 with the camera's picture replaced by a reading of
  computed styles: every row's ground, edge, corner, face and mark, and every run of text's face, size and case.
- **The lookbook** (`out/site/lookbook/`), its sheet of colours and its census of the frame.

Not looked at: an upright tablet, the Spectrum's own pages, the map, the encyclopedia's books, the handbooks, WebKit,
and the page with less motion asked for. Each finding below is the painted page's.

## The foundations that hold

Each of these is a foundation already, and the model for the rest.

1. **The one row** (`ChoiceRow`; menu.css, row.css). Measured on ten pages: Source Sans 3 at 500 and 15.5 px, 46 px
   tall, a 10 px corner, 22 px to its label, a 3 by 22 px mark at .55 of its colour. The title's two ways in alone
   differ (600, 48 px).
2. **The one frame** (`PageFrame`), its divergences counted in the lookbook (11) and held by a ratchet.
3. **The Atlas's colours** (`Emphasis`, data/rules/atlas.mercy): one table read by the page, the terminal and the
   lookbook, each held to it by a spec.
4. **The safe zone** (`--safe-*`) and **the sign of more** (`Scrolled`): each defined once, each measured by a check.
5. **The books' paper** (books.css): a theme made by binding the tokens again under `[data-books]`. Nothing else in
   the sheets changes the whole page's inks in twenty lines.
6. **Motion's two tokens**: `--quick` and `--settle` set 54 transitions; reduced motion sets both to 0.
7. **The ratchets** of `test/design-constraints.test.ts`: gold on the aim alone, the count of type sizes, the count of
   trackings.

## The findings

### 1. Three type scales, and most words set by none

| | |
|---|---|
| Scales defined | `--type-*` (foundations.css, ten roles), `--t-*` (menu.css, seven), `--fs-*` (folio.css, four) |
| Declarations that set a word by a role | 57 |
| Declarations that set a word by hand | 608: 439 `font` shorthands (272 of them distinct) and 169 `font-size` |
| Sizes in use | 38, every half pixel from 9 to 20.5 among them |
| Text styles drawn on the ten core pages | 59, in 26 sizes |
| Styles of the one small label in capitals | 12, from 10.5 to 14 px, tracked from 1.6 to 3.6 px |

The existing ratchet holds the sizes at 38, and 38 it has stood at since 12 November: a page may set every word by
hand so long as it picks a size somebody else has written.

The lookbook's section "The type and the scale" shows the `--type-*` roles. Four of the ten set no word in the game
(`--type-mark`, `--type-word`, and `--type-body` and `--type-lead`, which the lookbook's own sheet alone reads). The
scale the rows and tellings are set by, `--t-*`, is not on that page.

On the page the cost shows in names. Measured at 1280:

| Page | Its name | Face, weight, size |
|---|---|---|
| A place | The causeway into Riverview | doing, 300, 35.8 px |
| The character | Elfred | doing, 300, 40 px |
| The sheet | Elfred | telling, 400, 34 px |
| A conversation | Lambert | doing, 400, 20 px |
| A fight | Three banshees stand against you. | telling, 400, 26 px |
| Creation's question | How do you present? | doing, 300, 32 px |

Elfred's name changes face between the character's page and the sheet, one press apart. So do his facts: "Hit points"
in sentence case beside a sans numeral on one, "HIT POINTS" in tracked capitals over a serif numeral on the other.
On a phone the place's line ("Riverview, Marshfen") is in sentence case; at a desk it is in capitals.

### 2. The tokens have two homes

`foundations.css` is read first and `menu.css` eighteenth. The second defines the grid, the type roles in use, the
panel and the row's grounds. The first reads three of the second's tokens (`--t-choice`, `--t-aside`,
`--track-label`): the foundation stands on a sheet read seventeen sheets after it. `scale.css` then sets twelve type
roles of both again for an upright tablet.

The 4 px grid (`--s1` … `--s8`, "nothing between them") sets 30 of the sheets' 3,104 spacing values. Written by hand,
the values on the grid (4, 8, 12, 16, 20, 24) number 553 and the values between its steps (6, 10, 14, 18, 22) number
551. The page keeps a 2 px grid, and the tokens name every other step of it.

### 3. Colours written out

| | |
|---|---|
| Colour literals outside a token's own definition | 478, of 263 distinct values |
| Base colours among them, alpha set aside | about 125 |
| The page's ivory (236, 230, 217) written at an alpha | 87 times, at 37 alphas from .03 to .94 |
| Black written out | 105 times, 14 alphas among them |
| Literals equal to a token | 3 |

Rule 1 of the foundations ("no hex or rgba literal for a colour the tokens name") is kept to the letter: almost none
of these equals a token. The tokens name too few steps. An edge wants ivory at .08, .12 and .2 and finds `--edge`
(.10) and `--edge-strong` (.24); a scrim behind words wants black at five strengths and finds none.

The tokens are named for their hue and serve as roles. `--ivory` is the body's ink; on the books' paper it is bound to
a dark brown (`--ivory: #24180E`). The old page's names live on as aliases: `--yellow` is verdigris, `--blue` is gold,
`--red` is ember. `--text` is a face (`var(--told)`), read by nothing.

### 4. One row, six grounds

The row's metrics are one. Its ground is each page's own:

| Where | Ground at rest | Mark | Set by |
|---|---|---|---|
| The title, creation (the row lit) | ivory at 13% | shown | row.css |
| Creation, the character, a fight | ivory at 4% | shown | row.css:29 |
| A place at rest, over the painting | the room's ground at 74% | shown | rest.css:660 |
| A conversation, trade | none | hidden | row.css:137 |
| A conversation's leave, trade's Back | none, ringed in ivory at 22% | hidden | row.css:142 |
| The sheet, Options | ivory at 4.5%, ringed | shown | row.css:145 |
| The opening's answers | a grey at 82% | | stage.css:165 |

Each is a reasoned answer to a surface: a painting needs an opaque slab, glass needs a faint one, a reply in a
conversation reads as speech. But the answer is written as a selector naming the page, and the next surface gets a
seventh. In the pictures a fight's rows over its dim painting are the faintest things on the page, and a
conversation's are bare text beside one ringed box.

### 5. Shape, depth and time

| | Declarations | Distinct | By a token |
|---|---|---|---|
| Corner radius | 87 | 20 | 6 (`--radius` twice) |
| Box shadow | 106 | 65 | 5 |
| Text shadow | 31 | 20 | 0 |
| Layer (`z-index`) | 113 | 17, to 2147483000 | 0 |
| Duration | about 165 | 46 | 54 |

Since, the same day (DR-527): corners are six steps and every sheet snapped to them; text shadows are three halos;
the focus ring is one; ivory and black have named steps (colours written out: 346). Box shadows and layers stand as
counted here (OR-13329).

Twenty text shadows each say the same thing, "legible over a painting", in different numbers. On one resting page the
eye meets a square panel, a 10 px row, a 3 px mark, a pill-shaped rail and round marks: five corners.

### 6. Twenty-six widths

The sheets' media queries turn at 26 widths and heights, in 53 distinct queries. Five pairs sit a pixel apart and are
written both ways: 599 and 600 and 601, 699 and 700, 760 and 761, 899 and 900, 1023 and 1024. `(max-width: 600px)`
stands 16 times and `(max-width: 599px)` nine: at 600 px wide, some sheets hold the page for a phone and some do not.

### 7. Weight in place of order

The 26 sheets are read in a fixed order, and a sheet that must win says so by weight: 385 rules begin with a bare
`:root` that selects nothing, 129 double a class (`.choice-row.choice-row`), 18 declarations are `!important`. The
row's own rules begin `:root :is(.shell, .aside, .world-page, .talk, .fight, .field-map) .choice-row.choice-row`.
`.shell` is styled in 16 sheets and `.choice-row` in 12. A page's sheet cannot change a row without out-weighing the
row's sheet, so each exception is heavier than the last.

### 8. One value kept in two places

Several values are written in a sheet and again in a script, and a spec holds the two equal: the table's inks
(`Folio.table` and foundations.css; test/small/encyclopedia-register), the books' inks (`Folio.ink` and books.css;
test/small/books-material), the calling's figure (`FigureMark.css` and foundations.css; its pin), the Atlas's five
(atlas.mercy and `--tone-*`). Each pair is safe, and each new pair costs a new spec. `LookbookColours` shows the other
way: it reads the sheets, and cannot fall behind them.

### 9. Residue

- 82 class names stand in a selector and in no script: `.cornered`, `.portrait-ring` and `.creation-go` among them,
  and others by the sheet (stage.css 23, world.css 15, reader.css 13).
- 16 tokens of foundations.css are read by nothing: `--gold-bright` `--gold-deep` `--wash` `--river` `--display`
  `--text` `--type-mark` `--type-word` `--track-word` `--card-ground` `--card-chosen` `--card-quiet` `--veil`
  `--plate-near` `--ring-chosen` `--slow`.
- `--folio-table` (stage.css:489) is read and set nowhere; the folio's own rule covers it wherever the theme is set.
- Five of the ten debts in the gold ratchet's list had been paid and stood listed still.
- doc/design/foundations.md said the system of 7 November: Jost, a gold way on, gold kickers, `.act` as the choice.

### 10. Small words

The small label is drawn at 10.5, 11 and 11.5 px on the core pages, in capitals. `scale.css` already lifts it to 12
on an upright tablet. The contrast ratchet holds its colour and nothing holds its size.

## The order of work

Each slice names its proof. The first two move no pixel; the rest are looked at on a contact sheet (DR-019).

**0. The counts held** (done with this review). `test/design-constraints.test.ts` now also holds the words set by
hand (608), the colours written out (478), the widths turned at (26), the foundations' idle tokens (16, by name), and
that no sheet reads a token nothing defines. The gold list is cut to the five debts that stand, and fails when one is
paid and left listed. doc/design/foundations.md says the system as it is.

**1. One home, one scale** (OR-13307). The tokens of menu.css's `:root` and folio.css's four sizes move to
foundations.css. The two scales become one list of roles under one prefix, each old name an alias for a week and then
gone. The lookbook's type section reads the list from the sheet, as its colours are read. Proof: the contact sheets
before and after are equal pixel for pixel; the idle list falls to zero.

**2. Words by role, a sheet at a time** (OR-13308). In this order: the small label (twelve styles to one, at 12 px or
more); a name (a place's in the doing face, a person's or a creature's in the telling face, each at one size by
frame); a row's aside; a note. Each sheet's move lowers the count in its own commit. Proof: the count under 150, and
the lookbook's page of names shows one of each.

**3. A row's ground from its surface** (OR-13309). Three surfaces, each a class or attribute the frame sets and each
binding the same few tokens: over a painting, on glass, on paper. A row, a panel and a line of told prose read
`--row-ground`, `--panel-ground` and `--halo` and name no page. Proof: the page-named rules of finding 4 gone; a lookbook
specimen of the row on each surface; a fight's rows as legible as a place's.

**4. Ladders for ink and shade** (OR-13310). Ivory and black each get a short ladder of named steps (a hairline, an
edge, a strong edge, a wash; a soft, a middling and a deep scrim), and the hue-named tokens get role names beside
them (`--ink`, `--ink-meta`, `--ink-faint`), so that the books' paper binds roles. Proof: the colours written out
under 150; the sheet of colours shorter by its hand-written half.

**5. Order by layers, widths by name** (OR-13311). `@layer foundations, components, pages, themes, scale`, a sheet
moved whole into its layer at a time, its `:root` lifts and doubled classes dropped in the same commit. Five widths
named in the foundations' head (a phone under 600, a tablet from 600, a desk from 900, each written one way) and a
spec that refuses any other. Proof: the lifts under 50; the widths at five and the pairs gone.

After these, by the same pattern and without rows of their own until they are taken: a short scale for corners,
shadows and layers; scripts reading the sheets' values in place of a second copy; the 82 idle classes swept.

## Calls made, each of which can be taken back

- **The ratchets count declarations, at today's number.** Trade-off: a builder adding a page must use the tokens or
  pay down a line elsewhere, from today. The other course, a target with no floor, has held the sizes at 38 for six
  weeks without one falling.
- **The gold list fails when stale.** Trade-off: whoever pays a debt must also strike its line; in exchange the list
  cannot shelter a rule that returns.
- **foundations.md was written again whole,** from the sheets. Its rule 3 had said "The way on is `.option.go`"; one
  element bears `.option` now, and the rule says the accent's part instead. The owner's words and the figure's
  paragraph are kept.
- **Five rows filed, none a defect.** Each of these is a wanted foundation with an acceptance, not a contract broken.
  Two are P2 (the scale, the row's ground), for they are the ones a player sees; three are P3.
- **No sheet was changed.** Every slice above moves pixels or might, and a change to the page is looked at first.

## To make these counts again

```
bun test test/design-constraints.test.ts
bun scripts/contact-sheets.ts --core --sizes 1280x800,390x844 --out contact-sheets-core
```
