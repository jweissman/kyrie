# What the Spectrum taught the painted page

**29 November.** After playing the Spectrum, the owner said: "this presentation is the closest we've found … the
simplicity is helping us a lot … see if there are lessons to bring back out to the main client."

The Spectrum (OR-2222; [direction-2026-11-28-spectrum.md](direction-2026-11-28-spectrum.md)) draws the same engine
rows as the painted page, but under hard limits:

- an 8×8 face;
- fifteen colours, two to a cell;
- no alpha, blur, gradient or shadow;
- a fixed grid of character cells;
- a few templates.

Each limit forced a choice, and most of those choices read better. This note lists the ones worth bringing back, each
with what the Spectrum does, why it reads better, and what it would mean for the painted page, as a register row.
None of them is commissioned here. They are proposals for the lead and the Game stream to take or leave.

## 1. One bar per row, and no numbers (OR-2555)

**What the Spectrum does.** A row is a cell, then its words:

- the cell is a bar in the colour of its Atlas tone, or empty for a plain row;
- no digit is drawn;
- keys still take a row: Q and A move, Enter takes, and 1 to 9 work unseen.

The owner asked for exactly this: "get rid of the numbers and make the indicator/atlas sigil just the simple left bar,
even `|` if nothing else can be done."

**Why it reads better.** The numbers had been the loudest thing in the menu, louder than the colour, which is the one
thing a row's mark has to say. Without them, the eye goes down the coloured cells: gold, green, nothing, nothing. The
four read as invitations, not as a numbered form.

**For the painted page.** Drop the drawn key numbers from the four and from talk and trade replies. Keep the keys as
unseen shortcuts and put them in Help. The left indicator stays the only mark (AGENTS.md's colour grammar already
says "one small left indicator per opportunity"), and it gains the room the numbers took. The risk is touch players
who learned the numbers; the numbers never served touch.

## 2. The painting fills the screen; the words sit on solid ground (OR-2556)

**What the Spectrum does.** The filtered painting fills the whole screen. One box of words stands on whole cells of
it. The box is solid paper, with no transparency, fade, scrim or blur. On a desk the box sits beside the subject, and
on a phone it runs along the foot.

**Why it reads better.**

- The resting scene already wants "the painting dominates" (AGENTS.md). The Spectrum shows how much further that can
  go once the words stop sharing the painting's ground.
- A solid box is never hard to read, so no contrast ratchet is needed for it.
- The painting is never cropped to make room for words. It is only covered, and only where the box stands.

**For the painted page.** Let the resting scene's painting fill the stage edge to edge, behind a solid panel for the
told words and the menu. The panel is opaque, in the folio's or the dark's ground, and on a phone it sits at the foot.
This replaces the semi-transparent scrims, which "Nothing floats over text … it just looks cheap" already argues
against. It also retires the contact sheet's contrast exceptions over paintings.

## 3. What a considered row says goes in a reserved line (OR-2557)

**What the Spectrum does.** A row's second look (its title, a card's sentence, why it is shut, what a grave act will
cost) goes in a line of fixed height under the rows, two lines and no more. Hovering or lighting a row swaps its ink
and paper, and nothing else changes size. Before this, the line grew and the row flickered under the pointer for ever
(OR-2550, the owner's P0).

**Why it reads better.**

- The menu never moves under the hand.
- The second look always appears in one place, so the player learns where to glance.
- It is the same at a desk and on a phone.

**For the painted page.** Today a considered row's second look is drawn in several places: inside the row, a card,
the glance's aside, or a toast. Reserve one fixed line under the four for it, at every size. The hover census in
test/spectrum-browser already checks the painted page's title, New Game and first scene, and finds nothing moving.
That check should cover every page the painted page draws, as it does for the Spectrum.

## 4. A few templates, the same frame (OR-2558)

**What the Spectrum does.** Six templates fill one frame:

- page;
- scene;
- talk;
- trade;
- fight;
- book.

The frame always has the same parts, in the same places:

- a status line across the top: where, and what the template keeps in view (the purse in a trade, everyone's hurt in
  a fight);
- the box of words;
- the rows;
- the reserved line;
- the keys;
- the diamond in the bottom right cell.

**Why it reads better.**

- The player learns one screen. Trade stopped being a different page with a list that scrolls. It is the same frame
  with a price at the right of each row and the purse in the status line.
- A fight puts the foes, each with its bar, above the telling, so what is faced is read before what was done.
- The character becomes a statbox: each quality a bar and a score.

**For the painted page.** Give the purse and the company's hurt a fixed place: a status line, or the top of the
panel from lesson 2. Draw trade in the four's own frame, paged, not in a scrolling list. The engine already pages the
place's question (PlaceQuestion). Trade's question should page the same way, which is also OR-2551's separation
finding. Draw a fight's foes as gauges above the telling.

## 5. A long list a page at a time, the engine's (OR-2558, with §4)

**What the Spectrum does.** A list longer than the page shows a page of rows and More…, and O and P turn the pages.
The Spectrum had shown only the first nine rows of a trade, so Back and most of the store's forty wares could not be
reached. That was part of what "Trade broke the ZX spectrum view pretty badly" meant (OR-2552).

**Why it reads better.** Nothing scrolls inside anything. Every row can be reached by keys and by touch, and the
count ("2 of 6") says how much there is.

**For the painted page.** The trade's scrolling list was "the one narrow exception to the four" (17 November). With
the trade question paged by the engine (OR-2551), both clients draw the same pages, and the exception goes.

## 6. A fight in three fixed regions: who is faced, what to do, what happened (OR-2721)

**What the Spectrum does.** The owner, 29 November: "the spectrum forces us to make some useful decisions about
placement of information. Certainly combat is the least interesting page in it so far. The combat window needs to be
completely broken apart (enemies at top left, actions at top right, history at wide log along the bottom)". The fight
is now three regions of solid cells (ZxField), each placed and sized by the grid alone (ZxGrids.field), never by its
words:

- **the foes, top left:** each foe is a name and its numbers, then its bar and its conditions in the engine's words.
  The one acting is marked. The one the lit row is aimed at is lit in inverse video;
- **the actions, top right:** whose turn it is, how the fight stands and what is coming. Under them are the engine's
  rows a page at a time, the reserved line (§3) and the keys;
- **the log, along the foot, the whole width:** how the fight began, then every exchange in order with the newest last
  and bright. It scrolls within its own height.

On a phone the three stack in that order, still fixed. The status line keeps the round and the company's hurt. Lighting
a row, or a new line in the log, moves no box (test/spectrum-hour-browser checks the boxes before and after, at 1280
and 390).

**Why it reads better.**

- Each kind of thing always appears in one place:
  - who is faced, on the left;
  - what can be done, on the right;
  - what happened, below.

  So the eye learns where to look. Before this, one box held the foes, the last three blows, what was coming and the
  rows. Its height changed with every exchange, and the blows before the last three were gone.
- The whole fight is in view as it is fought. The painted page keeps it behind a toggle ("the whole fight so far … at a
  touch").
- Aiming is shown on the foe itself. Lighting "the second rat" lights the second rat, so the reticle and the menu say
  the same thing in one gesture. The engine now names whom each fight row is aimed at (Choice.targets, set by
  ChoiceList.combat), so no client has to read the command to find out.
- The regions are fixed, so nothing in the fight can move under the hand.

**For the painted page.** FightStage draws cards for both sides, "what has just happened, large", the hand of cards
beneath, and the whole log at a touch. It could take the same three places:

- the foes as one compact column of gauges at the left, with no cards, lit as the menu's lit row aims;
- the hand in the menu column at the right, where every page's rows stand;
- the log as a band along the foot, always open and scrolled to its newest line, in place of the toggle and the large
  latest blow.

Its geometry pin (test/fight-geometry-browser) already holds the cards still while aiming. It would hold the three
regions instead. The company's hurt moves to a status line, as in §4. The cost is the foes' painted likenesses (the
engine's `stage: 'portraits'` hint): they would stand in the foes' region as small plates or be dropped. That is the
Game stream's call.

## 7. One menu, in one place (OR-3053)

**What the owner said.** After playing the Spectrum, 29 November: "We shouldn't flip between full screen menus and
side menus; let's choose one menu style and stick to it."

**What it had done.** A page with a painting (a scene, a talk, a trade, the book) stood its box of words at the right
on a desk, its foot on the console's line. A page without one (the title, Options, the making of a life, the wait, an
ending) stood a narrower box in the middle of the screen, and on a phone in the middle of the height. The fight's
actions stood at the top right, in columns of their own. So the rows jumped from the middle to the right as a life was
made and set out, and back again for Options.

**The call: the side menu, everywhere.** At a desk the box stands at the right, a cell in, its foot on the console's
line, on every page, pictured or not (ZxGrids.place). The fight's actions stand in the same columns (ZxGrids.column:
about nine twentieths of the screen, twenty cells at the least where the foes keep ten beside it). On a phone the box
is the whole width at the foot, on every page. Why the side and not the middle:

- The pages that are played are pictured, and on those the painting needs the left of the screen. The middle box
  would cover the subject, and the full-width box would cover the painting.
- The pages before play are the fewest and the least visited. Moving their box to the right costs them nothing but an
  empty left, which the title's quiet and Options' plainness can bear (the folio does as much).
- The hand and the eye learn one column: the four, the reserved line and the keys are always in the same place, from
  the title to a fight's last blow.

It is pinned by test/features/interface/spectrum-frame.pin ("stands the menu in one place on every page") at 1280,
1024, 1920, 390 and 360. The sheets before and after are in /var/tmp/kyrie/zxlook-1129-sheets (0-before, 4-menu-after).

## What is not proposed

- **The 8×8 face and the attribute clash** are the Spectrum's dress. They are not lessons.
- **Sound** (OR-2553, the AY chip and its tracker) belongs to the Spectrum alone. Whether the painted page wants
  music at all is a direction-level question for the owner.
