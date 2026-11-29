# The Spectrum's colour, creature and juice: what was tried, and the calls

**29 November.** The owner, having played the Spectrum in the morning:

> "Portraits definitely need to be centered more in the visible space we have. I wonder if we could experiment with
> some color effects. Combat needs to show the creature somehow, but not sure we can make that aesthetically pleasing
> at that scale. We should think of ways to do subtle versions of modern juice: screen shake etc."

The rows are OR-3050 to OR-3058. The sheets and frame sequences are in `/var/tmp/kyrie/zxlook-1129-sheets`, a folder
per slice, before and after.

## Likenesses held at the face (OR-3050)

**Before.** A likeness was cover-cropped about the middle of the whole screen, its focus taken only down. At a desk
the face stood under the box of words. On the character's page (a player character's sheet, 320 pixels square) the
crop was a field of parchment.

**Now.** The engine says where the face sits across as well as down: `Portrait.across`, from pcs.json's `at` (an old
master's portrait is held at its middle). The likeness covers the cells the box leaves (`ZxGrids.clear`): at a desk the
columns left of the box, on a phone the rows over the most the box may take. Its face stands in their middle,
enlarged at most twice past covering them. The rest of the screen is black, and the filter's balance leaves those
cells out, so a dark painting's darks stay black.

**Sheets:** `0-before` and `1-portraits-after` (the first hour, both sizes: 14 the keeper, 15 the trade, 19 the
character).

## Colour (OR-3051): the experiments, and the call

Options' Colour, in the Spectrum's dress alone. Each mode changes only a cell's attributes, by a table of the eight
colours read from the engine's moment (`Frame.atmosphere`'s light, sky and terrain, and the place's depth). Nothing
changes over time but the moment, and the words are never in a hue.

| mode | what it does |
|---|---|
| plain | the painting as filtered |
| by the light | dusk warms the pale cells: white to yellow, cyan to magenta, never lighter |
| by the land | a palette by terrain (the woods' greens, the marsh's cyans, the heights' blues); under the ground fewer colours the deeper |
| the border | the console's border answers the moment: dusk magenta, night blue, the dark black, rain cyan, a hurt company red |
| **by the world** (the default) | the light, then the land |

**What the sheet showed** (`2-colour`: the first scene by day, at dusk, by night, in rain, the keeper at dusk, the
barrow's stair and below it, in each mode):

- **Dusk by the light** reads at once as evening: the sky goes yellow, the shrine's stone stays red. On a likeness it
  reads as lamplight.
- **Night by the light** had cooled the pale cells as well, and with the night's own ladder over it the painting
  drowned in blue. The night's moonlight (cyan, from ZxWeather) already reads better, so the light now leaves night
  alone.
- **The land under the ground** gives the barrow one cold colour: a page of cyan and black. It is the most striking
  thing on the sheet, and it says *below* without a word. It took the torch's red as well, so the deepest palette now
  begins below eight levels.
- **The border** is pleasant but overloads a channel that already means the page (talk cyan, trade yellow, fight
  red). Rain's cyan border read as a talk.
- **Attribute-clash cycling on the title's embers** was not built. The Spectrum's title draws no embers (its studio's
  stab is the boot), and a colour cycle is a colour that blinks.
- **FLASH once for a found thing** was not built as a colour. A press shows one frame of inverse instead (the juice,
  below).

**The call: by the world.** The light and the land each read best where the other is silent: dusk in the open, depth
under the ground. Together they make the place's colour tell the hour and the depth, with no word added. The border
stays the page's.

## The creature (OR-3052)

The engine's creature paintings (CreaturePortraits; the foe's face) are natural-history plates: a figure on
parchment. A sheet of six of them (`5-creature/silhouettes-prototype.png`: rat, zombie, ghoul, bat, owlbear, wolf, at
32×24, 48×32 and 24×24, the figure told from the parchment by colour) showed that the silhouette still reads as its
creature at four cells by three. The filtered painting at that size is a smudge of clashing cells, and a glyph by
kind would need a glyph authored for every kind.

So a foe stands in the foes' region by its silhouette (ZxSprite), in two colours: the ink and the paper of its row.
Aimed at, it is inverse with its row; struck, it is inverse a moment.

## The juice (OR-3057)

Each moment is one the engine says happened:

- the exchange's `struck`: whom a blow hurt, by how much, and whether heavily (a quarter of their health, or felled);
- the telling's `levelled` line.

The client draws each once, steps it in JavaScript, and draws none of it under reduced motion. The Spectrum's sheet
animates nothing (test/small/no-flash).

| moment | drawn |
|---|---|
| a foe struck | its sprite inverse for 180 ms; what the blow cost rises over the sprite (never over words) in six steps, its ink stepping from white to the dim |
| a heavy blow taken | the painting alone shaken, a quarter of a cell and less, five steps of 70 ms, dying away; the boxes stand still |
| a row pressed | one frame of BRIGHT inverse before it is taken |
| a level gained | the border white once, for 420 ms |

## Cuts and sweeps (OR-3058)

The owner, later the same day: "We should experiment with some rather intense visual effects and motion design for the
zx … slow color sweeps, dramatic cuts/fades with light and day and so on."

A change that the engine's hint carries from one moment to the next is drawn once, on the place's painting alone
(ZxTransits). The hint is `Frame.atmosphere`'s sky and light, read from the moment before and the moment now. Every
step is a whole cell on the dark's ladder, never an alpha, a flash or a strobe. The words and rows stand still.

| change | drawn | time |
|---|---|---|
| going under the ground | a hard cut to black, held a beat; then the painting opened from its middle outward, cell by cell | 1.4 s |
| coming up out of it | the painting faded up from black, a whole step of the ladder at a time | 2.6 s |
| through a door (a roof gone under or left) | a wipe from the left, a column of cells at a time, out of black | 0.64 s |
| dawn | the light swept in from the east (the screen's right): a ragged band of cells stepping up the ladder, the night standing ahead of it | 4.2 s |
| dusk, night falling | the dark drawn down from the top the same way; with Colour by the world, dusk's warmth drawn down with it, the old colours standing under the front | 4.2 s |

Options › Motion:

- **Swept** (the default): every change above;
- **Cuts only**: going under and doors;
- **None**.

Reduced motion turns it all off. The frames are in `6-motion-swept/<size>/<change>/`, ten a second asked (about five
landed, a screenshot taking its own time).

**The call.** Swept is the default:

- The cut to black going under is the most dramatic thing the Spectrum does, and it means something: the sky is gone.
- The dawn sweep reads as the sun coming over.
- The door's wipe is quick enough not to hold a player up.

Cuts only remains for a player who wants the light to change at once.

## The rows of the two clients, side by side (OR-3059)

The lookbook draws both clients from the engine's own answers (`bin/kyrie lookbook`, its frames *scene* and
*followed*). The census of their action rows:

| what | mono | the Spectrum | closed |
|---|---|---|---|
| the rows, their order and words | the four, then Something else… | the same in play; the lookbook's specimen had paged the engine's page again, showing More… (1 of 2) where the engine said Something else… | the lookbook draws the Spectrum's rows as its screen does (ZxScreen.per) |
| one indicator a row, the Atlas's tone on it alone | yes | yes, the same tones | (held by spectrum-parity.pin) |
| digits | none (OR-2555) | none | |
| a held row before it is pressed | its card says it; the take row says "Hold it, or press again" once armed | HOLD at its right | the Spectrum now says HOLD (OR-3054) |
| a held row pressed once, by a tap | read and armed, "Hold it, or press again"; a second press takes it | a tap had lit and read it but never armed it, so a second tap read it again | a tap now arms it as Enter does, in mono's words (ZxKeys.take, ZxKeys.armed) |
| a hold filling, then committed | a fill crossing the row, then held full | a band filling a cell at a time, then the row in BRIGHT inverse | |
| a row's second look | under its words (row-aside), or a toast or card | the reserved line under the rows | open: mono's half is OR-2557, the lesson for the painted page |
| a calling's figure | at icon size on its card | was not drawn | drawn two cells square on its row (OR-3055); the lookbook's census falls from 14 to 13 |
| the keys | 1 to 9 unseen, arrows, Enter | the same, and Q/A, O/P | |
