# The Spectrum: a descaled player

**28 November, the owner's direction,** with the lead's sketch. This is an experiment in descaling, a second client
built only from the engine's frames, and Gamma's. It also asks one thing of the engine now (OR-2223).

## The owner's words

> I guess one fantasy here would be a nice player in the browser which rendered the paintings but in zx spectrum
> colors and resolution; hopefully a cheap filter just at the browser level. And then the rest of the game is largely
> reading text boxes and selecting the top four, although we could represent other things like backstage in a player
> like this too. I guess it's distinct enough from the web player that it's a fully separate client, and maybe makes
> more sense to do once the separation is complete. I guess we could also think about it as a super lightweight player
> -- ie it should have basically 3-5 view templates, just rendering the content, image, narration and options (and
> maybe diamond/lenses etc). It would be an interesting experiment in 'descaling' and would give us a chance to break
> free a bit of the system we've got. And it would put pressure on new things -- we'd absolutely want to favor just
> printing out the high-level intent for actions if they're long at all, and have the full title somewhere else (which
> again would be something we should think about at the engine level; deep explanations of the action, but the
> high-level presentation in the four menu items is simple and clear; maybe something like the diamond text that would
> explain _why_ something is showing an atlas color, although if we can get away with subtitles that works too)

## Why it matters beyond its charm

**It tests the one-projection ruling directly** (AGENTS.md: every client draws the same marks from the same engine
rows; the page invents no controls). A client that only draws should be a few hundred lines. Everything the Spectrum
cannot take from the engine's frame (a label the page composes, a choice the page groups, a phase the page keeps) is
a separation finding, found by construction, not by audit. It is TB-09's conformance test, and the player package's
contract written as a client.

**Descaling** means a page that holds only what the engine says, drawn simply. If it plays well, the web client's
extra machinery is what has to justify itself.

## The client

**Five templates, all drawn from PlayerRevision's readings** (the screen, the leaf, the menu tree; OR-2060):

| Template | What it draws |
|---|---|
| **Scene** | the painting, the narration, the four |
| **Talk** | the speaker's likeness, the exchange in turns (speech in turns, OR-2103), the four |
| **Fight** | the fighters as one line each, the round's telling, the four |
| **Page** | the opening's pages and creation's steps: the words, the cards, the four |
| **Book** | backstage: the character, the journal, the lenses earned |

The diamond is one character cell, coloured as the engine says. Pressing it shows the rail's why (`Rail.why`, OR-2033).

**The painting filter,** in the browser only, on a canvas:
- scale to 256×192;
- quantize to the Spectrum's fifteen colours (eight, with BRIGHT);
- give each 8×8 cell its two colours: ink and paper, with the attribute clash, which is the look.

That is a few milliseconds per painting; a cache keeps each painting's result.

**Its type** is an 8×8 bitmap face; no web font is needed. Keys 1 to 4 choose, and Q, A, O and P move.

**What it is not:** a second engine, or a fork of the page's components. It reads the player's public protocol and
nothing else, so it waits on separation only where the protocol is still incomplete, and those places are its
findings.

## What it asks of the engine now (OR-2223)

**Every row says three things, at three depths:**
1. **its intent**, short enough for one of the four: "Ask about the barrow", "Go down", "Pay the toll";
2. **its title**, the full words, shown where there is room or on a second look;
3. **its why**, for a row in an Atlas colour: what the colour means here and how the character knows it. The grounds
   already carry the entitled words for this (Glance.grounds, GroundWords; the Atlas census).

All three are the engine's, so every client reads the same. The page today composes some of this from the label,
which is AR-05's text inference. A row's intent may be its title when that title is short. The census holds how many
intents exceed the four's width, and that count may only fall.

## Order

1. **OR-2223, the three depths of a row,** in the engine, read by the page and the terminal. Beta's: it serves the
   four on a phone as much as the Spectrum.
2. **The painting filter, as a toy** (a page that shows one painting filtered). A small spike when a slot frees.
3. **The client (OR-2222),** after the player protocol is complete (TB-09's remainder, OR-2061 to OR-2063). Its first
   run's list of what it could not draw becomes rows.
