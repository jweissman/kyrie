# IV. Experience › The page.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: The Spectrum: the player descaled, a rendering option

  Scenario: draws one ink on one paper, every pixel the one or the other, whatever the painting's hues
    Spec: test/features/interface/spectrum-filter.pin.test.ts
    In: Interface › The Spectrum's paintings in black and white
    Test: draws one ink on one paper, every pixel the one or the other, whatever the painting's hues

  Scenario: diffuses a grey to its share of ink, never a grid over the darks
    Spec: test/features/interface/spectrum-filter.pin.test.ts
    In: Interface › The Spectrum's paintings in black and white
    Test: diffuses a grey to its share of ink, never a grid over the darks

  Scenario: stretches a dark painting to its own range, its lights reaching the ink and its dark still black
    Spec: test/features/interface/spectrum-filter.pin.test.ts
    In: Interface › The Spectrum's paintings in black and white
    Test: stretches a dark painting to its own range, its lights reaching the ink and its dark still black

  Scenario: leaves the screen a likeness does not reach paper, and out of the stretch
    Spec: test/features/interface/spectrum-filter.pin.test.ts
    In: Interface › The Spectrum's paintings in black and white
    Test: leaves the screen a likeness does not reach paper, and out of the stretch

  Scenario: fills a screen of any whole number of cells, as large as the page, and refuses one of part cells
    Spec: test/features/interface/spectrum-filter.pin.test.ts
    In: Interface › The Spectrum's paintings in black and white
    Test: fills a screen of any whole number of cells, as large as the page, and refuses one of part cells

  Scenario: is a row of Options, the engine's setting, whose taking makes the Spectrum the application's theme
    Spec: test/features/interface/spectrum-option.pin.test.ts
    In: Interface › The Spectrum, a rendering of the main player
    Test: is a row of Options, the engine's setting, whose taking makes the Spectrum the application's theme

  Scenario: is applied by the frame to every page, the title too, and asked for by the address
    Spec: test/features/interface/spectrum-option.pin.test.ts
    In: Interface › The Spectrum, a rendering of the main player
    Test: is applied by the frame to every page, the title too, and asked for by the address

  Scenario: draws no diamond, in any template, and one mark at the most in the console line
    Spec: test/features/interface/spectrum-frame.pin.test.ts
    In: Interface › The Spectrum's frame
    Test: draws no diamond, in any template, and one mark at the most in the console line

  Scenario: draws no digit on a row, only a one-cell bar in its tone's ink, a plain row none
    Spec: test/features/interface/spectrum-frame.pin.test.ts
    In: Interface › The Spectrum's frame
    Test: draws no digit on a row, only a one-cell bar in its tone's ink, a plain row none

  Scenario: fills the screen with the painting, the words on a solid box of whole cells
    Spec: test/features/interface/spectrum-frame.pin.test.ts
    In: Interface › The Spectrum's frame
    Test: fills the screen with the painting, the words on a solid box of whole cells

  Scenario: draws nothing a Spectrum could not: no alpha, gradient, blur, shadow, rounding or opacity
    Spec: test/features/interface/spectrum-frame.pin.test.ts
    In: Interface › The Spectrum's frame
    Test: draws nothing a Spectrum could not: no alpha, gradient, blur, shadow, rounding or opacity

  Scenario: is the KYR console: no border about its screen, its own status line and ROM, never Sinclair's
    Spec: test/features/interface/spectrum-frame.pin.test.ts
    In: Interface › The Spectrum's frame
    Test: is the KYR console: no border about its screen, its own status line and ROM, never Sinclair's

  Scenario: lets a template of its own be registered, drawn in the one frame with a body of its own
    Spec: test/features/interface/spectrum-frame.pin.test.ts
    In: Interface › The Spectrum's frame
    Test: lets a template of its own be registered, drawn in the one frame with a body of its own

  Scenario: is a template of its own, its rows the engine's trade question's page in its order, the engine's pages
    Spec: test/features/interface/spectrum-trade.pin.test.ts
    In: Interface › Trade in the Spectrum
    Test: is a template of its own, its rows the engine's trade question's page in its order, the engine's pages

  Scenario: puts the purse beside the trader's name, each ware's price at its right and a sale's takings, from the row's price
    Spec: test/features/interface/spectrum-trade.pin.test.ts
    In: Interface › Trade in the Spectrum
    Test: puts the purse beside the trader's name, each ware's price at its right and a sale's takings, from the row's price

  Scenario: says what the trader buys in a line, and draws what cannot be had today as the question's shut rows
    Spec: test/features/interface/spectrum-trade.pin.test.ts
    In: Interface › Trade in the Spectrum
    Test: says what the trader buys in a line, and draws what cannot be had today as the question's shut rows

  Scenario: wraps a row's longest aside inside its words' column, never beside it
    Spec: test/features/interface/spectrum-trade.pin.test.ts
    In: Interface › Trade in the Spectrum
    Test: wraps a row's longest aside inside its words' column, never beside it

  Scenario: gives a period its frequency, 1,773,400 / (16·P), and sounds it
    Spec: test/features/interface/spectrum-sound.pin.test.ts
    In: Interface › The Spectrum's sound
    Test: gives a period its frequency, 1,773,400 / (16·P), and sounds it

  Scenario: steps the envelope through its shapes as the data sheet draws them
    Spec: test/features/interface/spectrum-sound.pin.test.ts
    In: Interface › The Spectrum's sound
    Test: steps the envelope through its shapes as the data sheet draws them

  Scenario: has sixteen levels on a measured curve, not a line, and its mixer enables at 0
    Spec: test/features/interface/spectrum-sound.pin.test.ts
    In: Interface › The Spectrum's sound
    Test: has sixteen levels on a measured curve, not a line, and its mixer enables at 0

  Scenario: steps its noise by its own register at the chip's rate, the same each time it is run
    Spec: test/features/interface/spectrum-sound.pin.test.ts
    In: Interface › The Spectrum's sound
    Test: steps its noise by its own register at the chip's rate, the same each time it is run

  Scenario: tracks a pattern into the chip's registers, frame by frame
    Spec: test/features/interface/spectrum-sound.pin.test.ts
    In: Interface › The Spectrum's sound
    Test: tracks a pattern into the chip's registers, frame by frame

  Scenario: draws a piece from a seed and a mood: the same each time, another for another mood
    Spec: test/features/interface/spectrum-sound.pin.test.ts
    In: Interface › The Spectrum's sound
    Test: draws a piece from a seed and a mood: the same each time, another for another mood

  Scenario: takes the moment's mood from the engine: the pages before play, a fight and its release, and the place
    Spec: test/features/interface/spectrum-sound.pin.test.ts
    In: Interface › The Spectrum's sound
    Test: takes the moment's mood from the engine: the pages before play, a fight and its release, and the place

  Scenario: is a setting of Options in the Spectrum's dress alone, off the first time
    Spec: test/features/interface/spectrum-sound.pin.test.ts
    In: Interface › The Spectrum's sound
    Test: is a setting of Options in the Spectrum's dress alone, off the first time

  Scenario: draws the sign's twelve three at a time, one More…, and no row past the four, at a desk and on a phone
    Spec: test/features/interface/spectrum-making.pin.test.ts
    In: Interface › One More… on a step of the Spectrum's making
    Test: draws the sign's twelve three at a time, one More…, and no row past the four, at a desk and on a phone

  Scenario: keeps one More… where the step deals again too, and none where its cards are four or fewer
    Spec: test/features/interface/spectrum-making.pin.test.ts
    In: Interface › One More… on a step of the Spectrum's making
    Test: keeps one More… where the step deals again too, and none where its cards are four or fewer

  Scenario: pages no row an engine question has paged, and four at a time what none has
    Spec: test/features/interface/spectrum-making.pin.test.ts
    In: Interface › One More… on a step of the Spectrum's making
    Test: pages no row an engine question has paged, and four at a time what none has

  Scenario: draws one More… on the screen itself
    Spec: test/features/interface/spectrum-making.pin.test.ts
    In: Interface › One More… on a step of the Spectrum's making
    Test: draws one More… on the screen itself

  Scenario: draws the row taken in BRIGHT inverse, its line full at once
    Spec: test/features/interface/spectrum-committed.pin.test.ts
    In: Interface › A committed row and a held screen in the Spectrum
    Test: draws the row taken in BRIGHT inverse, its line full at once

  Scenario: draws every other row held in the dim ink, its bar the normal colour, outweighing the painted page's fade
    Spec: test/features/interface/spectrum-committed.pin.test.ts
    In: Interface › A committed row and a held screen in the Spectrum
    Test: draws every other row held in the dim ink, its bar the normal colour, outweighing the painted page's fade

  Scenario: takes a held row by Enter again as a hold takes it, committed first
    Spec: test/features/interface/spectrum-committed.pin.test.ts
    In: Interface › A committed row and a held screen in the Spectrum
    Test: takes a held row by Enter again as a hold takes it, committed first

  Scenario: takes nothing while the screen is held for the engine's answer
    Spec: test/features/interface/spectrum-committed.pin.test.ts
    In: Interface › A committed row and a held screen in the Spectrum
    Test: takes nothing while the screen is held for the engine's answer

  Scenario: says each quality by the engine's short name and a bar of four on a phone, fitting its narrowest line
    Spec: test/features/interface/spectrum-statbox.pin.test.ts
    In: Interface › The Spectrum's statbox says every name whole
    Test: says each quality by the engine's short name and a bar of four on a phone, fitting its narrowest line

  Scenario: says each name whole at a desk, fitting its line beside the bar and the longest word
    Spec: test/features/interface/spectrum-statbox.pin.test.ts
    In: Interface › The Spectrum's statbox says every name whole
    Test: says each name whole at a desk, fitting its line beside the bar and the longest word

  Scenario: says each key and what it does as one, narrower than the fight's actions, and wraps between them
    Spec: test/features/interface/spectrum-keys-line.pin.test.ts
    In: Interface › The Spectrum's keys said whole
    Test: says each key and what it does as one, narrower than the fight's actions, and wraps between them

  Scenario: draws each as its own span on the screen
    Spec: test/features/interface/spectrum-keys-line.pin.test.ts
    In: Interface › The Spectrum's keys said whole
    Test: draws each as its own span on the screen

  Scenario: holds the scene's row of the act just done, says so under it, and takes it as a repeat meant
    Spec: test/features/interface/spectrum-repeat.pin.test.ts
    In: Interface › The Spectrum's scene holds the act just done to be done again
    Test: holds the scene's row of the act just done, says so under it, and takes it as a repeat meant

  Scenario: holds nothing where nothing was just done
    Spec: test/features/interface/spectrum-repeat.pin.test.ts
    In: Interface › The Spectrum's scene holds the act just done to be done again
    Test: holds nothing where nothing was just done

  Scenario: is the fight's and the book's too, by the one derivation
    Spec: test/features/interface/spectrum-repeat.pin.test.ts
    In: Interface › The Spectrum's scene holds the act just done to be done again
    Test: is the fight's and the book's too, by the one derivation

  Scenario: holds a likeness's face in the middle of the cells the box leaves, at a desk and on a phone
    Spec: test/features/interface/spectrum-portrait.pin.test.ts
    In: Interface › The Spectrum's likenesses
    Test: holds a likeness's face in the middle of the cells the box leaves, at a desk and on a phone

  Scenario: holds the face as near as the painting reaches where it sits at an edge, every clear cell still covered
    Spec: test/features/interface/spectrum-portrait.pin.test.ts
    In: Interface › The Spectrum's likenesses
    Test: holds the face as near as the painting reaches where it sits at an edge, every clear cell still covered

  Scenario: reads where the face sits from the engine: a player character's sheet by pcs.json, an old master's at its middle
    Spec: test/features/interface/spectrum-portrait.pin.test.ts
    In: Interface › The Spectrum's likenesses
    Test: reads where the face sits from the engine: a player character's sheet by pcs.json, an old master's at its middle

  Scenario: lays a screen's painting over the whole screen about its middle where it is no likeness, as it was
    Spec: test/features/interface/spectrum-portrait.pin.test.ts
    In: Interface › The Spectrum's likenesses
    Test: lays a screen's painting over the whole screen about its middle where it is no likeness, as it was

  Scenario: is a row of Options in the Spectrum's dress alone, its first value the default
    Spec: test/features/interface/spectrum-colour.pin.test.ts
    In: Interface › The Spectrum's colour from the moment
    Test: is a row of Options in the Spectrum's dress alone, its first value the default

  Scenario: reads the ink from the moment alone: the same moment the same ink, every time
    Spec: test/features/interface/spectrum-colour.pin.test.ts
    In: Interface › The Spectrum's colour from the moment
    Test: reads the ink from the moment alone: the same moment the same ink, every time

  Scenario: gives the ink of the light, the weather, a lamp, the land and the danger
    Spec: test/features/interface/spectrum-colour.pin.test.ts
    In: Interface › The Spectrum's colour from the moment
    Test: gives the ink of the light, the weather, a lamp, the land and the danger

  Scenario: dresses a painting's screen in its ink, the paper black and nothing else
    Spec: test/features/interface/spectrum-colour.pin.test.ts
    In: Interface › The Spectrum's colour from the moment
    Test: dresses a painting's screen in its ink, the paper black and nothing else

  Scenario: gives the words no hue under any mode: the stylesheet reads none of them
    Spec: test/features/interface/spectrum-colour.pin.test.ts
    In: Interface › The Spectrum's colour from the moment
    Test: gives the words no hue under any mode: the stylesheet reads none of them

  Scenario: says HOLD at the right of a row the engine holds, and fills it a cell at a time while held
    Spec: test/features/interface/spectrum-said.pin.test.ts
    In: Interface › What the Spectrum says before it is pressed
    Test: says HOLD at the right of a row the engine holds, and fills it a cell at a time while held

  Scenario: draws a calling's figure beside its row, two cells square
    Spec: test/features/interface/spectrum-said.pin.test.ts
    In: Interface › What the Spectrum says before it is pressed
    Test: draws a calling's figure beside its row, two cells square

  Scenario: plays no stab of its own: the studio's, the prismatic wizard, is both clients' one
    Spec: test/features/interface/spectrum-said.pin.test.ts
    In: Interface › What the Spectrum says before it is pressed
    Test: plays no stab of its own: the studio's, the prismatic wizard, is both clients' one

  Scenario: stands the menu in one place on every page: the right column at a desk, the foot on a phone
    Spec: test/features/interface/spectrum-frame.pin.test.ts
    In: Interface › The Spectrum's frame
    Test: stands the menu in one place on every page: the right column at a desk, the foot on a phone

  Scenario: says whom each exchange struck, by how much, heavily where it took a quarter or felled them
    Spec: test/features/interface/spectrum-juice.pin.test.ts
    In: Interface › The Spectrum's creature and juice
    Test: says whom each exchange struck, by how much, heavily where it took a quarter or felled them

  Scenario: draws a foe by its kind's painting as a sprite, and marks the one the last exchange struck
    Spec: test/features/interface/spectrum-juice.pin.test.ts
    In: Interface › The Spectrum's creature and juice
    Test: draws a foe by its kind's painting as a sprite, and marks the one the last exchange struck

  Scenario: cuts a creature from its parchment, the ground between its legs too, and keeps a pale robe
    Spec: test/features/interface/spectrum-juice.pin.test.ts
    In: Interface › The Spectrum's creature and juice
    Test: cuts a creature from its parchment, the ground between its legs too, and keeps a pale robe

  Scenario: plays a moment once, and none of it under reduced motion
    Spec: test/features/interface/spectrum-juice.pin.test.ts
    In: Interface › The Spectrum's creature and juice
    Test: plays a moment once, and none of it under reduced motion

  Scenario: moves no row and no words: the sheet animates nothing, the painting shakes a quarter of a cell at most
    Spec: test/features/interface/spectrum-juice.pin.test.ts
    In: Interface › The Spectrum's creature and juice
    Test: moves no row and no words: the sheet animates nothing, the painting shakes a quarter of a cell at most

  Scenario: are thirty-two pixels by thirty-six at every size, however few they are, and a great one alone twice that
    Spec: test/features/interface/spectrum-foe-card.pin.test.ts
    In: Interface › The Spectrum's foes
    Test: are thirty-two pixels by thirty-six at every size, however few they are, and a great one alone twice that

  Scenario: stand whole in their region at every size, one of them or six
    Spec: test/features/interface/spectrum-foe-card.pin.test.ts
    In: Interface › The Spectrum's foes
    Test: stand whole in their region at every size, one of them or six

  @OR-2222 @P3 @direction
  Scenario: The Spectrum
    Wanted: The Spectrum: a descaled second client in the browser, built only from the engine's frames (five
      templates: scene, talk, fight, page, book; paintings filtered on a canvas to 256×192, fifteen colours and the
      attribute clash; an 8×8 face; keys 1 to 4), whose every gap is a separation finding | the owner, 28 November,
      evening (doc/design/direction-2026-11-28-spectrum.md (archived: docs-prune-2026-12-28))
    Spec: test/features/interface/spectrum-option.pin.test.ts
    In: Interface › The Spectrum, a rendering of the main player
    Test: is a row of Options, the engine's setting, whose taking makes the Spectrum the application's theme
    Status: closed (31 Dec, register-1231): built, and played since: a rendering of the one player, from the engine's
      frames alone. What is asked of it now is asked in rows of its own
    How: a rough, playable Spectrum is a rendering option of the main player (the owner, 29 November: "even a rough
      version of the zx spectrum client up and playable? Ideally just a rendering option in the main kyrie player"):
      Options' Rendering row (Painted / Spectrum), the engine's setting, makes the Spectrum the application's theme
      (OpeningPages.theme), which the frame applies to every page, the title too; ?render=spectrum for a visit. Five
      templates in one frame (web/reader/spectrum/: page, scene, talk, fight, book); paintings filtered on a canvas
      (ZxFilter: 256×192, fifteen colours, ink and paper a cell, a 2×2 dither, a pre-pass so warm paintings reach blue
      and green; about 6 ms a screen once warm, 7 to 13 ms a painting in Chromium after the first); Unscii's 8×8 thin
      face (public domain); keys 1 to 9 and touch, a hold where the engine asks one. Played from the title to the
      barrow's stair at 1280 by the keys and 390 by touch (test/spectrum-browser;
      test/features/interface/spectrum-filter.pin, spectrum-option.pin; scripts/spectrum-sheets.ts for its contact
      sheets and the first minute's frames). Its separation findings: OR-2410 to OR-2418, and OR-1455 and OR-2062
      told; its remainder a direction · progress (29 Nov, spectrum2-1129, the owner having played it): the frame as
      the owner asked (OR-2554: the painting the whole screen, a solid box of words on whole cells, a status line,
      rows a one-cell bar and no digits, the diamond the bottom right cell); rows hold still under the pointer
      (OR-2550, P0); trade a template of its own (OR-2552; its separation finding OR-2551); the fight from a real one
      at the barrow (the foes as gauges over the telling, the company's hurt in the status line, a grave act said and
      taken when chosen again); the character a statbox in the 8×8 face; the painting filter about 5 ms (OR-2419);
      sound, the AY chip and a tracker (OR-2553); the lessons for the painted page,
      doc/design/spectrum-lessons-2026-11-29.md (archived: docs-prune-2026-12-28) (OR-2555 to OR-2558). The first hour's
      census,
      test/spectrum-hour-browser: every page from the title to the first fight's end, at 1280 and 390, drawn by the
      Spectrum's six templates, none blank, none left to the painted page, the diamond on each, nothing past the
      screen's side
    When: M22-gamma, Game

  Scenario: names the clients Mono and Spec, and is asked for one by ?client= beside ?render=
    Spec: test/features/interface/spectrum-option.pin.test.ts
    In: Interface › The Spectrum, a rendering of the main player
    Test: names the clients Mono and Spec, and is asked for one by ?client= beside ?render=

  @OR-2750 @P3 @requirement
  Scenario: The Spectrum's head says how deep in the engine's words
    Spec: test/small/zx-depth-said.test.ts
    In: the Spectrum's head
    Test: says how deep in the engine's words
    Status: closed (29 Nov, arch-1129): ZxPlay.head says Depth.said(place.depth), its own derivation deleted; held by
      test/small/client-decisions (kind depth: no web/ file says how deep in its own words, 1 to 0)

  Scenario: is drawn by the Spectrum as a page of its own, its rows the engine's
    Spec: test/small/ending-page.test.ts
    In: the end of a life
    Test: is drawn by the Spectrum as a page of its own, its rows the engine's

  @OR-2414 @P3 @requirement
  Scenario: The Spectrum leaves an authored campaign's company page and the campaigns for testing…
    Wanted: The Spectrum leaves an authored campaign's company page and the campaigns for testing (?campaign=, ?dev)
      to the painted page (Spectrum.draws): CompanyPage and CampaignPage are the page's own, with no engine page
      behind them | the Spectrum's first run (OR-2222, spectrum-1129, 29 Nov)
    Status: open (29 Nov)
    When: M22-gamma, Game

  @OR-2419 @P3 @requirement
  Scenario: draws a screen far cheaper than the hue filter it replaced
    Spec: test/features/interface/spectrum-filter.pin.test.ts
    In: Interface › The Spectrum's paintings in black and white
    Test: draws a screen far cheaper than the hue filter it replaced
    Sources: the Spectrum's first run (OR-2222, spectrum-1129, 29 Nov): the painting filter took 20 to 36 ms for the
      first painting of a visit (a cold JIT) and 6 to 13 ms for each after it in Chromium, about 6 ms a screen in Bun,
      against a target of a few milliseconds
    Status: closed (1 Dec, mono-1201): the owner's ruling of 1 December ("we do need to fall back to a simpler
      rendering strategy for paintings … just rendered in black and white, with all coloring coming from environment
      or effects"): the hue filter (its pre-pass, its pair search, its tables and its warming) is gone, and a painting
      is one ink on black, its luminance stretched and diffused (Atkinson). In Bun, medians of fifty runs: 0.63 ms a
      256×192 screen against 4.8 (a painting's like) and 13.9 (noise), 0.87 against 6.6 and 19.3 at the desk's
      328×208, 0.61 against 4.7 and 13.9 at the phone's 152×320: 7.6 to 21 times cheaper; the pin's bound under one
      baseline where the old one's were 6 and 16
    When: M22-gamma, Instruments

  @OR-2535 @P3 @requirement
  Scenario: The game is silent
    Wanted: The game is silent: the owner's arcadia tracks (28, untagged, likely their own) are unassigned to moments,
      and the Spectrum's AY chip music is being built (spectrum2); the painted page has no sound at all
      (doc/design/study-2026-11-29-procgen-lineage.md (archived: docs-prune-2026-12-28), a first assignment by title) |
      the owner, 29 November, late
    Status: open (29 Nov)
    How: the tracks are the owner's own, and their ruling is procgen first ("let's see how far we can go with procgen
      music before bloating the startup any further"): an engine hint names a moment's mood, the music generated from
      Deem tables (scales, progressions, figures, instruments) on the AY chip (spectrum2), the same seed and mood the
      same piece, loaded after the first frame, muted until asked; no recording ships for now
    When: M22-beta, Game

  @OR-2555 @P3 @direction
  Scenario: The painted page's rows draw their key numbers
    Wanted: The painted page's rows draw their key numbers; the Spectrum's draw none and read better: one bar in the
      Atlas's tone, the keys unseen (doc/design/spectrum-lessons-2026-11-29.md (archived: docs-prune-2026-12-28) §1) |
      the Spectrum's lessons, 29
      November (the owner: "see if there are lessons to bring back out to the main client")
    Status: closed (29 Nov, monoclean-1129): ChoiceRow draws no number on any row of the painted page, the indicator
      its one mark; the keys still take a row unseen (1 to 9, said in Help); walked on the page by
      test/mono-hour-browser at 1280 and 390
    Spec: test/features/interface/mono-lessons.pin.test.ts
    In: Interface › The Spectrum's lessons on the painted page
    Test: draws one indicator to a row and no number, its keys unseen shortcuts said in Help
    When: M22-beta, Game

  @OR-2556 @P3 @direction
  Scenario: The painted page's resting scene shares its painting with the words' ground
    Wanted: The painted page's resting scene shares its painting with the words' ground; the Spectrum's painting fills
      the screen behind one solid box of words on whole cells, and reads better (spectrum-lessons §2) | the Spectrum's
      lessons, 29 November
    Status: closed (29 Nov, monoclean-1129): the place at rest's painting fills the stage edge to edge at every size,
      no band over its top and no shade over its foot or side; its head a box of the dark table's ground sized to its
      lines, what is told and done a solid panel beside it on a desk and along the foot on a phone or an upright tablet,
      the names of who is here and the rail's marks on the same ground, a conversation's words and the book's leaf too;
      no scrim, blur or translucency under words (rest.css). Looked at on contact sheets at 1280, 820 by 1180 and 390
    Spec: test/features/interface/mono-lessons.pin.test.ts
    In: Interface › The Spectrum's lessons on the painted page
    Test: lays the place at rest on its whole painting, its words on solid ground
    When: M22-beta, Game

  @OR-2557 @P3 @direction
  Scenario: The painted page says a considered row's second look in several places
    Wanted: The painted page says a considered row's second look in several places; the Spectrum says it in one line
      of fixed height under the rows, which never moves the menu (spectrum-lessons §3; OR-2550) | the Spectrum's
      lessons, 29 November
    Status: closed (29 Nov, monoclean-1129): one reserved line under the rows of the place's menu and of a
      conversation (SecondLook.Line), two lines of the aside's type and no more, held whether or not a row is
      considered: the look a finger opened (a row's, or the diamond's why), else what the row the pointer or the keys'
      focus is on says; never opened under the row, which had moved the rows under it. The hover census covers every
      page of the painted page's first minutes, at 1280 and 390 (test/mono-hour-browser)
    Spec: test/features/interface/mono-lessons.pin.test.ts
    In: Interface › The Spectrum's lessons on the painted page
    Test: says a row's second look, once asked for, in one reserved line of fixed height, never under the row
    When: M22-beta, Game

  @OR-2558 @P3 @direction
  Scenario: Both clients draw a trade's long counter as the same pages of the engine's
    Spec: test/small/trade-question.test.ts
    In: trade's question
    Test: lists a long counter as one item, buying first, the turn to selling its own row, and Back none
    Status: closed (29 Nov, arch-1129): the trade paged by the engine (TradeQuestion, OR-2551), the painted page and the
      Spectrum drawing the same pages, its More… and Back the engine's rows; the painted page's scrolling counter, the
      one exception to the four, gone (§5). Its remainder, the painted page's trade, fight and character in pages of
      their own against the Spectrum's one frame with a status line (§4), is OR-2800

  @OR-2800 @P3 @direction
  Scenario: The painted page draws trade, a fight and the character in pages of their own
    Wanted: The painted page draws trade, a fight and the character in pages of their own; the Spectrum draws them in
      one frame with a status line (the purse, the company's hurt), foes as gauges over the telling, and the character
      as a statbox (spectrum-lessons §4) | split from OR-2558 (arch-1129, 29 Nov), the Spectrum's lessons
    Status: open (29 Nov)
    How: a proposal for the Game stream
    When: M22-beta, Game

  @OR-2721 @P3 @direction
  Scenario: The painted page's fight stacks its cards, the latest blow large and the whole fight behind a toggle
    Wanted: The painted page's fight stacks both sides' cards, draws the latest blow large and keeps the whole fight
      behind a toggle; the Spectrum's fight, broken apart into three regions fixed by the grid (the foes at the top
      left, lit as the lit row aims; the actions at the top right; the whole log along the foot, the newest last),
      reads better (spectrum-lessons §6) | the owner, 29 November: "The combat window needs to be completely broken
      apart (enemies at top left, actions at top right, history at wide log along the bottom)", and "lessons to bring
      back out to the main client"
    Status: open (29 Nov)
    How: a proposal for the Game stream: the foes as a column of gauges at the left, the hand in the menu column, the
      log a band along the foot always open; test/fight-geometry-browser to hold the three regions
    When: M22-beta, Game

  Scenario: draws the foes at the top left, the actions at the top right, the company under them and the log beside it
    Spec: test/features/interface/spectrum-fight.pin.test.ts
    In: Interface › The fight in the Spectrum, broken apart
    Test: draws the foes at the top left, the actions at the top right, the company under them and the log beside it

  Scenario: fixes each region by the grid, never by its words: more foes, a longer log and a lit row move no box
    Spec: test/features/interface/spectrum-fight.pin.test.ts
    In: Interface › The fight in the Spectrum, broken apart
    Test: fixes each region by the grid, never by its words: more foes, a longer log and a lit row move no box

  Scenario: draws the foes, the actions and the log each from the engine's rows
    Spec: test/features/interface/spectrum-fight.pin.test.ts
    In: Interface › The fight in the Spectrum, broken apart
    Test: draws the foes, the actions and the log each from the engine's rows

  Scenario: lights the foe the lit row is aimed at, as the engine's row names it
    Spec: test/features/interface/spectrum-fight.pin.test.ts
    In: Interface › The fight in the Spectrum, broken apart
    Test: lights the foe the lit row is aimed at, as the engine's row names it

  Scenario: is a template of its own, drawn while the engine says the company sits at a card table
    Spec: test/features/interface/spectrum-cards.pin.test.ts
    In: Interface › The cards in the Spectrum
    Test: is a template of its own, drawn while the engine says the company sits at a card table

  Scenario: lays out her leader painted, the hands face down and the company's black card, with the tricks as pips
    Spec: test/features/interface/spectrum-cards.pin.test.ts
    In: Interface › The cards in the Spectrum
    Test: lays out her leader painted, the hands face down and the company's black card, with the tricks as pips

  Scenario: lays out creation's draw as the engine deals it: face down, then turned over, and the hold only on a face
    Spec: test/features/interface/spectrum-cards.pin.test.ts
    In: Interface › The cards in the Spectrum
    Test: lays out creation's draw as the engine deals it: face down, then turned over, and the hold only on a face

  Scenario: holds every mood, of two seeds, to the bounds of harshness, attack, peak and loudness
    Spec: test/features/interface/spectrum-soft.pin.test.ts
    In: Interface › The Spectrum's sound is soft
    Test: holds every mood, of two seeds, to the bounds of harshness, attack, peak and loudness

  Scenario: makes its voices soft: middle levels, swelling in, no tune above E5, a round bass but in a fight
    Spec: test/features/interface/spectrum-soft.pin.test.ts
    In: Interface › The Spectrum's sound is soft
    Test: makes its voices soft: middle levels, swelling in, no tune above E5, a round bass but in a fight

  Scenario: lilts: most moods in triple time, the tune breathing between phrases
    Spec: test/features/interface/spectrum-soft.pin.test.ts
    In: Interface › The Spectrum's sound is soft
    Test: lilts: most moods in triple time, the tune breathing between phrases

  Scenario: rounds the squares: a square of 2 kHz keeps little of its overtones above 5 kHz
    Spec: test/features/interface/spectrum-soft.pin.test.ts
    In: Interface › The Spectrum's sound is soft
    Test: rounds the squares: a square of 2 kHz keeps little of its overtones above 5 kHz

  Scenario: takes the moment's mood from the engine: the pages before play, a fight and its release, and the place
    Spec: test/features/interface/spectrum-sound.pin.test.ts
    In: Interface › The Spectrum's sound
    Test: takes the moment's mood from the engine: the pages before play, a fight and its release, and the place

  Scenario: holds every mood but the places', alone and under every weather and light, to the bounds
    Spec: test/features/interface/spectrum-audio.pin.test.ts
    In: Interface › The Spectrum's sound is safe to hear
    Test: holds every mood but the places', alone and under every weather and light, to the bounds

  Scenario: holds another seed's pieces to them too, alone and in a storm
    Spec: test/features/interface/spectrum-audio.pin.test.ts
    In: Interface › The Spectrum's sound is safe to hear
    Test: holds another seed's pieces to them too, alone and in a storm

  Scenario: sums the music and the weather as the whole desk does (the census hears what is heard)
    Spec: test/features/interface/spectrum-audio.pin.test.ts
    In: Interface › The Spectrum's sound is safe to hear
    Test: sums the music and the weather as the whole desk does (the census hears what is heard)

  Scenario: caps the master gain, whatever is asked
    Spec: test/features/interface/spectrum-audio.pin.test.ts
    In: Interface › The Spectrum's sound is safe to hear
    Test: caps the master gain, whatever is asked

  Scenario: floors the tone and the noise, and slows a tremolo, whatever is written
    Spec: test/features/interface/spectrum-audio.pin.test.ts
    In: Interface › The Spectrum's sound is safe to hear
    Test: floors the tone and the noise, and slows a tremolo, whatever is written

  Scenario: eases a volume written over a millisecond and a half, never a step
    Spec: test/features/interface/spectrum-audio.pin.test.ts
    In: Interface › The Spectrum's sound is safe to hear
    Test: eases a volume written over a millisecond and a half, never a step

  Scenario: cross-fades one mood into the next, never cut
    Spec: test/features/interface/spectrum-audio.pin.test.ts
    In: Interface › The Spectrum's sound is safe to hear
    Test: cross-fades one mood into the next, never cut

  Scenario: lets a storm come in over minutes, its thunder rolling, and never swells too fast
    Spec: test/features/interface/spectrum-audio.pin.test.ts
    In: Interface › The Spectrum's sound is safe to hear
    Test: lets a storm come in over minutes, its thunder rolling, and never swells too fast

  Scenario: thins the music by night and fills it again by day, over seconds
    Spec: test/features/interface/spectrum-audio.pin.test.ts
    In: Interface › The Spectrum's sound is safe to hear
    Test: thins the music by night and fills it again by day, over seconds

  Scenario: holds every place's mood, alone and under every weather and light, to the bounds
    Spec: test/features/interface/spectrum-audio-places.pin.test.ts
    In: Interface › The Spectrum's music by place
    Test: holds every place's mood, alone and under every weather and light, to the bounds

  Scenario: keeps the same piece for the same seed and place, another for another place, diegetic where it belongs
    Spec: test/features/interface/spectrum-audio-places.pin.test.ts
    In: Interface › The Spectrum's music by place
    Test: keeps the same piece for the same seed and place, another for another place, diegetic where it belongs

  Scenario: sounds A, another A, an arpeggio, and A again
    Spec: test/features/interface/spectrum-music-form.pin.test.ts
    In: Interface › The Spectrum's music in a form, kept a while
    Test: sounds A, another A, an arpeggio, and A again

  Scenario: keeps a place's piece through a walk round the town, and changes at once for a fight
    Spec: test/features/interface/spectrum-music-form.pin.test.ts
    In: Interface › The Spectrum's music in a form, kept a while
    Test: keeps a place's piece through a walk round the town, and changes at once for a fight

  Scenario: takes the weather and the light from the world's own state, in the frame's hint
    Spec: test/features/interface/spectrum-weather.pin.test.ts
    In: Interface › The Spectrum's weather and night
    Test: takes the weather and the light from the world's own state, in the frame's hint

  Scenario: never draws the rain in a room painted as a room, though it is not said to be indoors
    Spec: test/features/interface/spectrum-weather.pin.test.ts
    In: Interface › The Spectrum's weather and night
    Test: never draws the rain in a room painted as a room, though it is not said to be indoors

  Scenario: says the light by the clock and the dark, and what is drawn and heard of it
    Spec: test/features/interface/spectrum-weather.pin.test.ts
    In: Interface › The Spectrum's weather and night
    Test: says the light by the clock and the dark, and what is drawn and heard of it

  Scenario: lets a storm come in over minutes and night fall over seconds, a new place at once
    Spec: test/features/interface/spectrum-weather.pin.test.ts
    In: Interface › The Spectrum's weather and night
    Test: lets a storm come in over minutes and night fall over seconds, a new place at once

  Scenario: drags the rain down within the attribute grid, and holds it still under reduced motion
    Spec: test/features/interface/spectrum-weather.pin.test.ts
    In: Interface › The Spectrum's weather and night
    Test: drags the rain down within the attribute grid, and holds it still under reduced motion

  Scenario: makes night by the attributes, from the edges in, never by an alpha
    Spec: test/features/interface/spectrum-weather.pin.test.ts
    In: Interface › The Spectrum's weather and night
    Test: makes night by the attributes, from the edges in, never by an alpha

  Scenario: flashes nothing: no pixel or cell lighter for the weather than the painting under it
    Spec: test/features/interface/spectrum-weather.pin.test.ts
    In: Interface › The Spectrum's weather and night
    Test: flashes nothing: no pixel or cell lighter for the weather than the painting under it

  Scenario: sounds the same hint: rain and wind on the noise, thunder in a storm, the music thinned by night
    Spec: test/features/interface/spectrum-weather.pin.test.ts
    In: Interface › The Spectrum's weather and night
    Test: sounds the same hint: rain and wind on the noise, thunder in a storm, the music thinned by night

  @OR-2695 @P3 @requirement
  Scenario: The Spectrum's sound not yet heard by a human after its softening and its places
    Wanted: The Spectrum's sound not yet heard by a human after its softening and its places: its tables' next
      revision waits on the owner's ears (the listening sheet:
      doc/design/spectrum-atmosphere-2026-11-29.md (archived: docs-prune-2026-12-28)) |
      atmosphere-1129, 29 November
    Status: open
    How: the builder measured and never listened; revision 1 of the soft sound and the place tour are rendered to WAV
    When: M22-gamma, Game

  @OR-2696 @P3 @requirement
  Scenario: The music's place read by words and terrain alone
    Wanted: The music's place read by words and terrain alone: the inn, the shrine and the singing hall known by their
      names (text inference, AR-05's kind), the region's people not read at all ("a dwarf hold's" stands in for a
      mountain's terrain) | atmosphere-1129, 29 November
      Archaeology (21 Dec, J10): and a richer musical vocabulary: recurring motifs, places, occasions and dangers told
      apart, arrangements that belong to the world | the owner's archaeology, 21 December
      (asks/2026-12-16-archaeology.md, J10).
    Status: open
    How: the engine should type a place's kind and its people for every client (a field on the place, not its words);
      Moods.place then reads the field
    When: M22-gamma, Game

  Scenario: moves no row and no words: the sheet animates nothing, the painting shakes a quarter of a cell at most
    Spec: test/features/interface/spectrum-juice.pin.test.ts
    In: Interface › The Spectrum's creature and juice
    Test: moves no row and no words: the sheet animates nothing, the painting shakes a quarter of a cell at most

  Scenario: draws the backdrop it is hinted: the embers where the engine says embers, none elsewhere
    Spec: test/features/interface/spectrum-embers.pin.test.ts
    In: Interface › The Spectrum's embers
    Test: draws the backdrop it is hinted: the embers where the engine says embers, none elsewhere

  Scenario: lets the fire go into stars where the engine says so: each spark risen to a row of its own, and still
    Spec: test/features/interface/spectrum-embers.pin.test.ts
    In: Interface › The Spectrum's embers
    Test: lets the fire go into stars where the engine says so: each spark risen to a row of its own, and still

  Scenario: rises a whole cell a tick, slowly, between the status line and the console line, never on the words' lines
    Spec: test/features/interface/spectrum-embers.pin.test.ts
    In: Interface › The Spectrum's embers
    Test: rises a whole cell a tick, slowly, between the status line and the console line, never on the words' lines

  Scenario: lays out creation's draw as the engine deals it: face down, then turned over, and the hold only on a face
    Spec: test/features/interface/spectrum-cards.pin.test.ts
    In: Interface › The cards in the Spectrum
    Test: lays out creation's draw as the engine deals it: face down, then turned over, and the hold only on a face

  Scenario: names one likeness for each person met, in the scene and in a talk, frame after frame
    Spec: test/features/interface/spectrum-portrait-held.pin.test.ts
    In: Interface › One likeness for one subject
    Test: names one likeness for each person met, in the scene and in a talk, frame after frame

  Scenario: draws a subject in the likeness it first drew them in, in that life
    Spec: test/features/interface/spectrum-portrait-held.pin.test.ts
    In: Interface › One likeness for one subject
    Test: draws a subject in the likeness it first drew them in, in that life

  Scenario: is two settings of Options in the Spectrum's dress: Music off the first time, Sound on
    Spec: test/features/interface/spectrum-foley.pin.test.ts
    In: Interface › The Spectrum's sound apart from its music
    Test: is two settings of Options in the Spectrum's dress: Music off the first time, Sound on

  Scenario: hears a door, steps, coin and a page by what changed, and a fight's blows by what the engine says of them
    Spec: test/features/interface/spectrum-foley.pin.test.ts
    In: Interface › The Spectrum's sound apart from its music
    Test: hears a door, steps, coin and a page by what changed, and a fight's blows by what the engine says of them

  Scenario: holds every bed and every moment over it, alone and in a storm, to the bounds, the beds well under the music
    Spec: test/features/interface/spectrum-foley.pin.test.ts
    In: Interface › The Spectrum's sound apart from its music
    Test: holds every bed and every moment over it, alone and in a storm, to the bounds, the beds well under the music

  Scenario: makes a place's piece of a few plucks over a held bed, half of it silence, the fight its own
    Spec: test/features/interface/spectrum-music-cells.pin.test.ts
    In: Interface › The places' music, made not miserable
    Test: makes a place's piece of a few plucks over a held bed, half of it silence, the fight its own

  Scenario: gives way from one place's piece to another's at its phrase's end, slowly; a fight at once
    Spec: test/features/interface/spectrum-music-cells.pin.test.ts
    In: Interface › The places' music, made not miserable
    Test: gives way from one place's piece to another's at its phrase's end, slowly; a fight at once

  Scenario: sounds a scene's line once over the bed, never without a place's piece
    Spec: test/features/interface/spectrum-music-cells.pin.test.ts
    In: Interface › The places' music, made not miserable
    Test: sounds a scene's line once over the bed, never without a place's piece

  Scenario: rings a touch of verb under the music, darkened, and never past the bounds
    Spec: test/features/interface/spectrum-music-cells.pin.test.ts
    In: Interface › The places' music, made not miserable
    Test: rings a touch of verb under the music, darkened, and never past the bounds

  Scenario: rains on a painting's ink in few slow drops that drag the pixels above them down
    Spec: test/features/interface/spectrum-weather.pin.test.ts
    In: Interface › The Spectrum's weather and night
    Test: rains on a painting's ink in few slow drops that drag the pixels above them down

  Scenario: keeps none of a painting's own colours: one ink on black, and only the weather between
    Spec: test/features/interface/spectrum-dress.pin.test.ts
    In: Interface › The Spectrum's dress and its three exceptions
    Test: keeps none of a painting's own colours: one ink on black, and only the weather between

  Scenario: carries the night in 8-bit steps, the ink keeping part of its hue, moody and never one blue
    Spec: test/features/interface/spectrum-dress.pin.test.ts
    In: Interface › The Spectrum's dress and its three exceptions
    Test: carries the night in 8-bit steps, the ink keeping part of its hue, moody and never one blue

  Scenario: draws the Atlas's indicator a gradient of its opportunities' colours, flowing slowly, on the bar alone
    Spec: test/features/interface/spectrum-dress.pin.test.ts
    In: Interface › The Spectrum's dress and its three exceptions
    Test: draws the Atlas's indicator a gradient of its opportunities' colours, flowing slowly, on the bar alone

  Scenario: draws Back past the first step, from the engine's ways out, and none on the first
    Spec: test/features/interface/spectrum-making.pin.test.ts
    In: Interface › One More… on a step of the Spectrum's making
    Test: draws Back past the first step, from the engine's ways out, and none on the first

  Scenario: gives way to a page opened from the table, and comes back under it (OR-6160)
    Spec: test/features/interface/spectrum-cards.pin.test.ts
    In: Interface › The cards in the Spectrum
    Test: gives way to a page opened from the table, and comes back under it (OR-6160)

  @OR-7208 @P3 @direction
  Scenario: Each renderer interprets a phenomenon in its own language
    Wanted: Each renderer interprets a phenomenon in its own language: the Spectrum renders fire, fog, rain, heat,
      magic, darkness and dancing lights as alterations of its own vocabulary (attribute shifts, dithering, lines,
      pixel displacement, palette drag, vanishing outlines), never a low-resolution copy; mono keeps firelight,
      embers, droplets and illumination through luminance, contrast, density, texture, movement and persistence | the
      owner, 2 December (doc/design/direction-2026-12-02-grammar.md (archived: docs-prune-2026-12-28))
    Status: open (2 Dec)
    How: after OR-7207 finds treatments worth keeping
    When: the grammar of the interface, filed 2 Dec

  @OR-7707 @P2 @requirement
  Scenario: The renderer a quality of the world, and the world the one choice
    Wanted: The renderer belongs to the world (Westernesse the mono page, Tethys the Spectrum, Cosmopolite the
      text-focused player); the player's one choice is the world to be part of. URL keys (?world, ?stock, ?renderer and
      the rest) are test hooks, documented as such, never player options or feature flags | the owner, 6 December ("be
      opinionated; avoid options")
    Status: open (7 Dec, register-1207)
    How: an audit of the page's URL keys, each documented as a test hook, and the renderer read from the world
    When: M22-beta, Game

  Scenario: draws the map opened from the book, never the painted page
    Spec: test/features/interface/spectrum-draws-the-map.pin.test.ts
    In: Interface › The Spectrum draws its own map
    Test: draws the map opened from the book, never the painted page

  Scenario: draws the wild country raised as the map, its journeys rows and the map put away
    Spec: test/features/interface/spectrum-draws-the-map.pin.test.ts
    In: Interface › The Spectrum draws its own map
    Test: draws the wild country raised as the map, its journeys rows and the map put away

  Scenario: heads the fight with whose turn it is and the round, in the engine's words, or the place at its threshold, and no red (OR-7457)
    Spec: test/features/interface/spectrum-fight.pin.test.ts
    In: Interface › The fight in the Spectrum, broken apart
    Test: heads the fight with whose turn it is and the round, in the engine's words, or the place at its threshold, and no red (OR-7457)

  Scenario: says each quality short at a desk whose box is too narrow for the names whole
    Spec: test/features/interface/spectrum-statbox.pin.test.ts
    In: Interface › The Spectrum's statbox says every name whole
    Test: says each quality short at a desk whose box is too narrow for the names whole

  Scenario: says what stands before anyone's hit points, a foe's guard by name too
    Spec: test/features/interface/spectrum-fight.pin.test.ts
    In: Interface › The fight in the Spectrum, broken apart
    Test: says what stands before anyone's hit points, a foe's guard by name too

  Scenario: asks a fight as every dress does: Engage or Flee first, then the blow and what would do most, by name
    Spec: test/features/interface/spectrum-fight.pin.test.ts
    In: Interface › What a fight asks in the Spectrum
    Test: asks a fight as every dress does: Engage or Flee first, then the blow and what would do most, by name

  @OR-9208 @P2 @direction
  Scenario: The Spectrum's constraints are used, not suffered
    Wanted: The Spectrum's constraints used, not suffered: visual patterns for backgrounds, statics and overlays; TV-style compositions of portraits | the owner, 21 December (asks/2026-12-16-tethys-counterpoint.md)
    Status: open (21 Dec): direction, with OR-9207's design
    When: M22-beta, World

  @OR-8693 @P2 @requirement
  Scenario: Tethys is played in the Spectrum from the door
    Wanted: Tethys played and looked at in the Spectrum from the door (split from OR-8691): the door's way into it now asks the Spectrum (?client=spec), and nothing has yet walked Tethys in that client: its title, its first scene and a talk at 1280 and 390, and test/world-door-browser taking the door's plate into it | the owner's play, 17 December, evening (asks/2026-12-17-playtest-title-tethys.md)
    Status: open (17 Dec); 17 Dec, looked at: its first scene (Halcyon's docking ring) drawn in the Spectrum at 1280 and 390 by the door's address, no page error; a talk and the browser spec left
    When: M22-beta, Game

  Scenario: reaches every place the painted map sets out for, four rows at most a page
    Spec: test/features/interface/spectrum-draws-the-map.pin.test.ts
    In: Interface › The Spectrum draws its own map
    Test: reaches every place the painted map sets out for, four rows at most a page

  Scenario: says of each way what the painted card says: when it comes there, what it eats, and what would go wrong
    Spec: test/features/interface/spectrum-draws-the-map.pin.test.ts
    In: Interface › The Spectrum draws its own map
    Test: says of each way what the painted card says: when it comes there, what it eats, and what would go wrong

  Scenario: leads with the place the map was opened at, though it is no journey of the list's
    Spec: test/features/interface/spectrum-draws-the-map.pin.test.ts
    In: Interface › The Spectrum draws its own map
    Test: leads with the place the map was opened at, though it is no journey of the list's

  Scenario: tells the plan of a level under ground, where the painted page draws it
    Spec: test/features/interface/spectrum-draws-the-map.pin.test.ts
    In: Interface › The Spectrum draws its own map
    Test: tells the plan of a level under ground, where the painted page draws it

  Scenario: says where a journey was stopped, and leaves only the map to be put away where something holds them
    Spec: test/features/interface/spectrum-draws-the-map.pin.test.ts
    In: Interface › The Spectrum draws its own map
    Test: says where a journey was stopped, and leaves only the map to be put away where something holds them

  Scenario: counts no foe it cannot see: in the dark, only whether each stands (OR-11916)
    Spec: test/features/interface/spectrum-fight.pin.test.ts
    In: Interface › The fight in the Spectrum, broken apart
    Test: counts no foe it cannot see: in the dark, only whether each stands (OR-11916)

  Scenario: tells what the engine tells of a fight: who stands there, how it is reckoned, who acts next, what it cost (OR-11900)
    Spec: test/features/interface/spectrum-fight.pin.test.ts
    In: Interface › The fight in the Spectrum, broken apart
    Test: tells what the engine tells of a fight: who stands there, how it is reckoned, who acts next, what it cost
      (OR-11900)

  Scenario: says what a foe is, whom it goes for and what that costs, and one who yields as out of the fight (OR-11901)
    Spec: test/features/interface/spectrum-fight.pin.test.ts
    In: Interface › The fight in the Spectrum, broken apart
    Test: says what a foe is, whom it goes for and what that costs, and one who yields as out of the fight (OR-11901)

  @OR-12579 @P2 @requirement
  Scenario: In the Spectrum's fight everyone of the company is read, and the place's name whole
    Spec: test/features/interface/spectrum-fight.pin.test.ts
    In: Interface › The company in the Spectrum's fight
    Test: draws the company as the foes are, each their calling's figure, by name and, hurt, a bar of what is left (OR-13517)
    Wanted: On a phone the head of a fight says "Roun…" and the company's hurt is cut after its second name, so a player
      cannot see who is about to fall. Acceptance: each of the company and what is left of them in view at 390 by 844 and
      from 1280 up, five of them too, no line of the log moved as one is hurt, and the place's name whole | the lead,
      looking at the fight's pages, 27 December
    Status: closed (27 Dec, company-1227): each of the company in view with what is left of them, under their own figure,
      where they stand together: at the right foot from 1280 up, over the actions at 390 by 844, five of them too, in a
      room of their own, so that no line of the log is moved as one is hurt, and the head of a phone says the place's name
      whole
    When: M22-beta, Game

  Scenario: says of a fight in active time who comes next once, in the telling, and never the clock (OR-11903, OR-12542)
    Spec: test/features/interface/spectrum-fight.pin.test.ts
    In: Interface › The fight in the Spectrum, broken apart
    Test: says of a fight in active time who comes next once, in the telling, and never the clock (OR-11903, OR-12542)

  Scenario: are each a figure with its name, whom it goes for and how hurt it is, one who is down near no act
    Spec: test/features/interface/spectrum-foe-card.pin.test.ts
    In: Interface › The Spectrum's foes
    Test: are each a figure with its name, whom it goes for and how hurt it is, one who is down near no act

  Scenario: keeps low on the title, under its name and its ways in, and goes the whole way up elsewhere (OR-12571)
    Spec: test/features/interface/spectrum-embers.pin.test.ts
    In: Interface › The Spectrum's embers
    Test: keeps low on the title, under its name and its ways in, and goes the whole way up elsewhere (OR-12571)

  Scenario: tells the threshold once: engaged, the log is the fight's own (OR-12542)
    Spec: test/features/interface/spectrum-fight.pin.test.ts
    In: Interface › The fight in the Spectrum, broken apart
    Test: tells the threshold once: engaged, the log is the fight's own (OR-12542)

  Scenario: stands a figure whole in its box, however wide or tall, its feet at the foot
    Spec: test/features/interface/spectrum-juice.pin.test.ts
    In: Interface › The Spectrum's creature and juice
    Test: stands a figure whole in its box, however wide or tall, its feet at the foot

  Scenario: draws the company as the foes are, each their calling's figure, by name and, hurt, a bar of what is left (OR-13517)
    Spec: test/features/interface/spectrum-fight.pin.test.ts
    In: Interface › The company in the Spectrum's fight
    Test: draws the company as the foes are, each their calling's figure, by name and, hurt, a bar of what is left (OR-13517)

  @OR-12763 @P3 @defect
  Scenario: A key's answer goes once the page it was said of is another
    Wanted: "Nothing stands out here." still stood under the rows after an aim was taken up and one of them had gone gold: the
      screen was the same one, and kept the words until the light moved | careful-reader-v3-13, P50, 27 December
    Spec: test/small/spectrum-said.test.ts
    In: what a press costs, risks or asks, in the Spectrum
    Test: is what a key said only while the page it was said of stands
    Status: closed (27 Dec, cold13-1227): the words are kept with the page they were said of (its rows, their colours, what
      its diamond holds), and shown while it stands
    When: M22-beta, Game

  @OR-12892 @P3 @defect
  Scenario: A name of two lines runs its lines into each other
    Wanted: "GO DOWN THE STAIR BETWEEN TWO OF THE / FALLEN STONES…", an aim's own page: the feet of the first line's
      letters touched the heads of the second's, at both sizes | the contact sheets of cold13-1227, 27 December
    Spec: test/small/spectrum-said.test.ts
    In: what a press costs, risks or asks, in the Spectrum
    Test: stands under a name with room between its lines, one of a line where it always stood
    Status: closed (27 Dec, cold13-1227): a page's name has a quarter of a letter between its lines, taken from the room
      round it, so that a name of one line stands where it did
    When: M22-beta, Game

  Scenario: ends a likeness where the box of words begins, at a desk, and at the screen's side on a phone
    Spec: test/features/interface/spectrum-portrait.pin.test.ts
    In: Interface › The Spectrum's likenesses
    Test: ends a likeness where the box of words begins, at a desk, and at the screen's side on a phone

  @OR-12950 @P1 @defect
  Scenario: The key that asks why answers at every row it is offered at, and is offered at no other
    Wanted: The foot said "D why" on every page, and pressing it changed nothing: the reason stood under the row
      already, or there was none, and at the mint's red row the signs were cut | a dead control, careful-reader-v3-14,
      P44, P45 and P108, 27 December
    Spec: test/small/why-answers.test.ts
    In: the key that asks why
    Test: changes what the page says at every row it is offered at, and is offered at no other
    Status: closed (27 Dec, cold14-1228): the engine keeps each row's reason whole (the aim with its words, who told
      it, the signs a danger is read from and how many the company are), D says it over the rows, and the foot names
      the key only where the lit row has one; read on every page kind that shows the foot (scene, talk, trade, book,
      cards, fight). The painted page has no such key
    When: M22-beta, Game

  @OR-12965 @P2 @defect
  Scenario: The rows never move from under the hand as what a key had said is put away
    Wanted: With the answer of the key that asks why under the rows, the hand come to another row put the answer away, and
      every row moved down two lines: a press on "Talk to Hadrian" fell on "Talk to Pernel Hayward" | cold14-1228's
      drawn pages, 28 December
    Spec: test/small/why-answers.test.ts
    In: the key that asks why
    Test: keeps its room once put away, so that no row moves from under the hand
    Status: closed (28 Dec, cold14-1228): the answer's room is kept for as long as the page stands, whether it is said or not
    When: M22-beta, Game

  @OR-12679 @P3 @defect
  Scenario: What an act does, and what a row is for, are said in whole clauses, each of them once
    Wanted: Backstage, a monk's Flurry of Blows read "A weapon blow at one foe, and a weapon blow at one foe, and …",
      four times over; and the line under the first scene's rows ended in the middle of a name, "To learn: Sibyl Bywater
      may tell you something · A companion: Sibyl Bywate…" | the contact sheets of join-1229 (52311168412), looked at on
      28 December
    Spec: test/small/blows-counted.test.ts
    In: what an ability does, in a line
    Test: counts the blows of a flurry, and says no clause of any ability twice
    Status: closed (28 Dec, join-1229): a flurry's weapon blows are counted, "Four weapon blows at one foe", and no
      ability's line says a clause twice over (SpellLines.others); the line under the rows lets go of its last clause
      whole where there is no room for it, and never ends in the middle of a companion's name (SaidRoom.useWhole),
      looked at on the walk to the stair at 390 (test/spectrum-browser.test.ts, ZxWalk.cut), where two had
    When: M22-beta, Game

  @OR-13393 @P2 @defect
  Scenario: What a page asks stands over its rows in the Spectrum, however long the telling before it
    Wanted: "You have a perk to choose, one of these. Being radiant, you could take Spoken To First: …" whole, over "Take
      Spoken To First" and "Take Blade focus". After a night's sleep, a parting, a letter and a level it had stood below
      the box's foot, and the two rows over nothing that said what they were | the impatient presser's cold play of the
      live village, 28 December (v3-11, P119)
    Spec: test/small/spectrum-answer.test.ts
    In: the answer to a press, in the Spectrum
    Test: is what the page asks, where it asks something, and never the telling before it
    Status: closed (29 Dec, played-pages-1229): what a page asks is the answer the box holds whole, whichever question it
      is (ZxTold.asking), as the painted page has held it; it had been so for a grave act alone. The telling before it
      is above, under the sign that there is more
    When: M22-beta, Game

  @OR-13467 @P2 @defect
  Scenario: A row's words are whole before anything said beside them
    Wanted: "Shoot with the shortbow: the dead cat" broke one letter over its row in a fight at 1280, and "easily won" wrapped
      down the edge of a long row on a phone | the cat's fight photographed at 1280 and 390, 29 December (DR-539)
    Spec: test/small/spectrum-said.test.ts
    In: what a press costs, risks or asks, in the Spectrum
    Test: stands beside a row's words where their line holds both, and under them where it does not
    Status: closed (29 Dec, fight-hand-1229): what is said beside a row gives way first, going under its words where the line
      does not hold both, and never the words; and a fight's rows are as wide as their region
    When: M22-beta, Game

  @OR-12464 @P2 @defect
  Scenario: A page of the Spectrum opens lit on a row that can be taken, and a refusal is said once
    Wanted: The elders' trade opened with its shut row lit, and said "The elders will not serve you." over the rows and again on
      the row | the cold plays of 28 and 29 December, looked at again on 29 December
    Spec: test/small/zx-light.test.ts
    In: the row the Spectrum lights as a screen comes
    Test: is one that can be taken while there is one, and why they will not deal is said once (OR-12464)
    Status: closed (29 Dec, beside-fight-1229): the row lit is the one the page or the engine asks for, and the first that is
      not shut instead of one that is (ZxRows.lights), on every page of the Spectrum; and where a whole counter is refused,
      each of its rows says "Refused" and the reason stands once, over them (TradeQuestion.unsaid)
    When: M22-beta, Game

  Scenario: says on a lamp's row, lit or not, that the company has no oil for it
    Spec: test/features/interface/spectrum-trade.pin.test.ts
    In: Interface › Trade in the Spectrum
    Test: says on a lamp's row, lit or not, that the company has no oil for it

  @OR-13795 @P2 @requirement
  Scenario: The Spectrum has no aside, and everything the aside held is come to by the page's own rows
    Wanted: No hamburger and no aside in the Spectrum, on any page at any width; one page of the engine's has the company,
      the aims, the map where it is had and Options, with the hour, light, food, coin, the floor and the aim said over them;
      come to by Escape from a place at rest, by a press on
      the place's name, and by a row at the end of the place's own; and each row and fact of the painted page's aside is come to
      by rows alone, on a phone, with no key pressed | the owner, 30 December
      (asks/2026-12-30-spectrum-without-aside.md; DR-630)
    Spec: test/small/how-you-stand.test.ts
    In: how you stand, in the Spectrum
    Test: says every word the aside holds and opens every page it opens, by rows alone from the place
    Status: closed (30 Dec, spectrum-rows-1230): the engine's page, "How you stand" (StandingPage), from the same words as
      the aside's (PartyAside.of), so what is added there and not here fails the spec; the row to it at the end of the
      place's own (StandingRow), in no act's place; Escape at rest and a press on the heading open it, the cross puts it
      away; and a new life is under Options. The aside, its mark and the drawn hex are gone from the Spectrum
    When: M22-beta, Game

  Scenario: The way to how the company stands is a row at the end of the place's own, and no page gives up an act for it
    Spec: test/small/how-you-stand.test.ts
    In: the quiet row to it
    Test: stands on the last of the place's own pages alone, and no page gives up an act for it

  Scenario: In the pitch dark the way to how the company stands comes after the last of the place's pages, never a second turn on one
    Spec: test/small/how-you-stand.test.ts
    In: the quiet row to it
    Test: comes after the last of them in the pitch dark, whose own row turns the page, and is never a second turn

  Scenario: How the company stands is opened by Escape from a place at rest and by a press on where one is
    Spec: test/small/how-you-stand.test.ts
    In: the Spectrum with no aside
    Test: is opened by Escape from a place at rest and by a press on where one is, and put away by each way back

  @OR-13796 @P2 @requirement
  Scenario: The Spectrum's painting has the whole screen, with no bar across its top
    Wanted: No status line at the top on any page: the painting reaches the top edge, where one is stands whole at the head
      of the words (a phone's bar cut it short: "The foot of the stair · Dun…"), and what a template kept there, the purse
      in a trade and the round in a fight, is said among its words | the owner, 30 December
      (asks/2026-12-30-spectrum-without-aside.md; DR-630)
    Spec: test/features/interface/spectrum-frame.pin.test.ts
    In: Interface › The Spectrum's frame
    Test: has no bar across the top of any template: the painting from the top edge, and its heading among the words
    Status: closed (30 Dec, spectrum-rows-1230): the heading (ZxScreen.heading) is whole at the head of the words, and in
      play it is the press that opens "How you stand"; the purse is beside the trader's name, a fight's round beside whose
      turn it is, and the map and the sheet head their own pages
    When: M22-beta, Game

  Scenario: Where one is stands whole at the head of the Spectrum's words
    Spec: test/small/spectrum-busy-place.test.ts
    In: the Spectrum while a press is answered
    Test: says where one is whole at the head of the words, on as many lines as it takes and never scrolled away

  @OR-13799 @P2 @requirement
  Scenario: The Spectrum's foes are small silhouettes
    Wanted: Each foe a small figure in one ink, told by its outline, with its name and how hurt it is, and the room given
      back to the telling and the rows; as it was before 27 December (a530daab8b), or smaller | the owner, 30 December
      (asks/2026-12-30-learn-from-the-spectrum.md; DR-631)
    Spec: test/features/interface/spectrum-foe-card.pin.test.ts
    In: Interface › The Spectrum's foes
    Test: leave the room they had to the telling and the rows
    Status: closed (30 Dec, spectrum-foes-1230): each stands thirty-two pixels by thirty-six, as before 27 December, filled in
      one ink from its plate's outline and its words beside it: its name whole, whom it goes for, and how hurt it is. One to
      a rank to three of them, two past that, six in view; a great one alone is twice the size. A person of a
      calling is that calling's small figure from the owner's sheet, for a portrait at this size was nobody. Every second
      one of a kind faces about, and a double the other way from whom it is of. At 1280 by 800 they have nine rows of
      cells where they had twelve, and the telling ten where it had seven; at 390 by 844 nine for fourteen, the telling
      nine for six and the rows eleven for nine; and the place is seen under a few of them
    When: M22-beta, Game

  Scenario: The Spectrum's page says once what was refused, and nothing floats over its words
    Spec: test/small/spectrum-unkept.test.ts
    In: a game that can no longer be kept, in the Spectrum
    Test: says once, in the page, what the engine refused and that it has stopped answering, and floats nothing

  Scenario: From one of the company's sheets to the next is one press where no faces are drawn
    Spec: test/small/sheet-menu.test.ts
    In: the sheet's menu
    Test: has the next of the company as a row where no faces are drawn, within the four, and round to the first again

  Scenario: stands under the dancer's own name, in view at any size, and is no line of the log (OR-13702)
    Spec: test/features/interface/spectrum-fight.pin.test.ts
    In: Interface › The fight in the Spectrum: a figure danced
    Test: stands under the dancer's own name, in view at any size, and is no line of the log (OR-13702)

  Scenario: has no bar across the top of any template: the painting from the top edge, and its heading among the words
    Spec: test/features/interface/spectrum-frame.pin.test.ts
    In: Interface › The Spectrum's frame
    Test: has no bar across the top of any template: the painting from the top edge, and its heading among the words

  Scenario: are of a person their calling's figure, before their portrait
    Spec: test/features/interface/spectrum-foe-card.pin.test.ts
    In: Interface › The Spectrum's foes
    Test: are of a person their calling's figure, before their portrait

  Scenario: are drawn from a person's portrait too, at every size a foe has
    Spec: test/features/interface/spectrum-foe-card.pin.test.ts
    In: Interface › The Spectrum's foes
    Test: are drawn from a person's portrait too, at every size a foe has

  Scenario: leave the room they had to the telling and the rows
    Spec: test/features/interface/spectrum-foe-card.pin.test.ts
    In: Interface › The Spectrum's foes
    Test: leave the room they had to the telling and the rows

  Scenario: The Spectrum's way out is said once: Escape only where no cross and no row goes back
    Spec: test/features/interface/spectrum-keys-line.pin.test.ts
    In: Interface › The Spectrum's keys said whole
    Test: says Escape only where nothing on the page is pressed to go back

  Scenario: The Spectrum's console line says nothing in play: the day and the weather are on the page of how one stands
    Spec: test/features/interface/spectrum-frame.pin.test.ts
    In: Interface › The Spectrum's frame
    Test: says nothing in its console line in play, neither the hour nor what kind of page it is

  @OR-13757 @P3 @requirement
  Scenario: A quality on the Spectrum's sheet is told once
    Wanted: Each of the six qualities is told three ways in one row, a bar, a number and a word ("+2 MIGHTY"). Acceptance: one
      of them, chosen by what the next choice asks, the others a press away | the Instruments builder's list of what no
      machine of the time would have drawn, 30 December (DR-631)
    Status: open (30 Dec)
    When: M22-beta, Game

  @OR-13758 @P3 @requirement
  Scenario: The Spectrum's console line has no sign without a word but the cross
    Wanted: The small person that opens the sheet, and in the making of a life "Set out now", "Back" and the die, are marks in
      the console line with no word beside them, where the machine would have had a row or a key. Acceptance: each a row of
      the page's four or a key the keys' line says, still to be pressed by a finger at 390 by 844 | the same list, 30
      December (DR-631)
    Status: open (30 Dec)
    When: M22-beta, Game

  @OR-13759 @P3 @requirement
  Scenario: A grave act in the Spectrum is asked in words, and not held
    Wanted: A grave act is taken by a second press or by holding its row while a line fills along it, which no machine of the
      time had. Acceptance: the first press asks in the engine's words, the second takes it, and no line fills; the painted
      page's hold as it is | the same list, 30 December (DR-631)
    Status: open (30 Dec)
    When: M22-beta, Game

  Scenario: says Escape only where nothing on the page is pressed to go back
    Spec: test/features/interface/spectrum-keys-line.pin.test.ts
    In: Interface › The Spectrum's keys said whole
    Test: says Escape only where nothing on the page is pressed to go back

  Scenario: tells a sitter by their own light and dark, whether they are dark or pale
    Spec: test/features/interface/spectrum-foe-card.pin.test.ts
    In: Interface › The Spectrum's foes
    Test: tells a sitter by their own light and dark, whether they are dark or pale

  Scenario: says what a foe is under in the lines there are, whole
    Spec: test/features/interface/spectrum-foe-card.pin.test.ts
    In: Interface › The Spectrum's foes
    Test: says what a foe is under in the lines there are, whole

  Scenario: What the lit row says in a fight has all the room there is under the rows
    Spec: test/features/interface/spectrum-keys-line.pin.test.ts
    In: Interface › The Spectrum's keys said whole
    Test: leaves the line over them, in a fight, all the room there is under the rows

  @OR-13760 @P2 @requirement
  Scenario: A place in the Spectrum has four rows, "Something else…" counted
    Wanted: Every place at rest has the engine's four and "Something else…" under them, five to press (the docking ring of
      Tethys, and any other place with more to do): it is the one dress that draws no lenses, and the engine gives the turn
      to their rest beside the four (PlaceAsked.lens, DR-500), where the owner has it that no more than four are ever shown,
      Something else… among them (DR-267). Acceptance: three acts and the turn, the fourth act at the head of the page
      turned to, and the painted page's four as they are | the coordinator and the Instruments builder, 30 December
    How: as a page is asked with a row kept for owed speech (PlaceQuestion.of, reserved); the session told that its client
      lists no lenses, as it is told of a lens (PlaySession.lens), so that the question stays the engine's. It puts one act
      in four a press further off in the dress played fastest, which is to be weighed
    Spec: test/small/place-rows-gathered.test.ts
    In: the ways of a place of more rows than two pages hold
    Test: has the turn to the rest on its own page, for a client with no lenses, and never as a fifth row
    Status: closed (31 Dec, ways-in-1231), as the lead then had it: not three acts and the turn, but where two or more of
      the four are ways and none of the four asks for more, the ways are gathered behind More ways… with "Something else…"
      among them (Gathering.turned, WaysElse). The way the aim leads by keeps its row, and a place with nothing but ways
      keeps its ways, the turn its fourth. So does the way that pulls next once an aim is seen through, which the page has
      just spoken of (Pulled.is; docking-ring-1231, test/aim-successor-asking). In five lives of Tethys, 101 pages at
      rest, those of five rows fell from 49 to 5, and the 81 moves the lives made cost the presses they had, 86; of the 354 acts that stood on a first page 61 are
      one press further. In four lives of the reference game, 221 pages, they fell from 139 to 74, and 161 moves cost
      169 presses where they had cost 168. The rest of them are OR-13763. The quiet row to how one stands (DR-630) is not counted in these: it
      stands under four on 27 more of the 101 pages
    When: M22-beta, Game

  @OR-13763 @P2 @requirement
  Scenario: A place with one row to spare has four rows too, in every dress
    Wanted: Of the pages at rest in four lives of the reference game 74 in 221 have five rows still, and in five lives of
      Tethys 5 in 101, the docking ring it opens on among them: no two of their rows may be gathered. Acceptance: where one
      of the four may be had from the page after, it gives its place to "Something else…", and no common journey costs more
      than one press more | the Instruments builder, 31 December (DR-267, OR-13760)
    Spec: test/boundary-coexist.test.ts
    In: Tethys through the public lifecycle
    Test: has a first page that tells of the clamp once and offers four rows, the turn to the rest among them
    Status: closed (31 Dec, docking-ring-1231): the last way already taken gives its place, or the last act that is neither
      a way nor held; a place's only way out never does. In Tethys no page at rest has five rows, and its 81 moves cost the
      86 presses they had. In the reference game 56 pages in 216 have, where 74 in 221 had, 160
      moves cost 167 presses where they had cost 166, and of 754 acts that stood on a first page 83 are one press further.
      An act gives its place only where the place is no third page for it. The turn is a row of the painted page too: for
      some hours of 31 December that page had drawn none where a row had given its place, and the act that gave it was had
      by no row of the page (test/world-door-browser presses it). The pages left are OR-13766
    When: M22-beta, Game

  @OR-13766 @P3 @requirement
  Scenario: A place whose four rows are all held has no fifth
    Wanted: Of the reference game's pages at rest 56 in 216 have five rows in the Spectrum still, the way back the fourth and
      the turn the fifth. Most have each row held: a danger's, the aim's own, whoever has something new, or a way not yet
      taken. The rest would be a third page (DR-510), the turn's place taken. Acceptance: no
      place at rest has a fifth row, and no common journey costs more than one press more | split from OR-13763,
      31 December (DR-267)
    How: the way back gathered with a way not yet taken, which puts it one press off; to be weighed on the pages
    Status: open (31 Dec)
    When: M22-beta, Game

  @OR-13764 @P3 @defect
  Scenario: A place in the Spectrum has a way to wait
    Wanted: Where a place's four rows leave only the wait over, it has no page (OR-12096) and is had by the time mark, which
      the Spectrum does not draw: where More ways… is one of the four the wait is among them (WaysElse), and where it is
      not nothing on the page waits, but for the key | the Instruments builder, 31 December, reading the four lives of
      OR-13760
    How: a row of the page of how one stands (StandingPage), which every place comes to
    Status: open (31 Dec)
    When: M22-beta, Instruments

  Scenario: leaves the line over them, in a fight, all the room there is under the rows
    Spec: test/features/interface/spectrum-keys-line.pin.test.ts
    In: Interface › The Spectrum's keys said whole
    Test: leaves the line over them, in a fight, all the room there is under the rows

  Scenario: says nothing in its console line in play, neither the hour nor what kind of page it is
    Spec: test/features/interface/spectrum-frame.pin.test.ts
    In: Interface › The Spectrum's frame
    Test: says nothing in its console line in play, neither the hour nor what kind of page it is

  Scenario: stands right under the rows, what the lit row is under it
    Spec: test/features/interface/spectrum-keys-line.pin.test.ts
    In: Interface › The Spectrum's keys said whole
    Test: stands right under the rows, what the lit row is under it

  Scenario: gives the telling of a fight that has ended the room that its rows no longer need, on a phone
    Spec: test/features/interface/spectrum-fight.pin.test.ts
    In: Interface › The fight in the Spectrum, broken apart
    Test: gives the telling of a fight that has ended the room that its rows no longer need, on a phone
