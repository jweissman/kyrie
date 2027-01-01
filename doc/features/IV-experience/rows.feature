# IV. Experience › The page.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Rows, lenses and the frame

  Scenario: along the drove road, after every act, and the landing's ways gathered by quarter
    Spec: test/lens-rows-valid.test.ts
    In: every row a lens draws has words and a target
    Test: along the drove road, after every act, and the landing's ways gathered by quarter

  Scenario: along the weir road, after every act
    Spec: test/lens-rows-valid.test.ts
    In: every row a lens draws has words and a target
    Test: along the weir road, after every act

  Scenario: every offered act says what it will do or risk before it is taken, in the voice
    Wanted: every offered act says what it will do or risk before it is taken, in the voice
    Toward: test/features/interface/persistence.pin.test.ts (Interface › Choices with clear feedback: it.todo)

  Scenario: holds the page from the take until the engine's next screen, the keys' choosing kept from it
    Spec: test/features/interface/committed-press.pin.test.ts
    In: Interface › A long press that commits visibly
    Test: holds the page from the take until the engine's next screen, the keys' choosing kept from it

  Scenario: lets go when the control taken is gone, and not for another control gone
    Spec: test/features/interface/committed-press.pin.test.ts
    In: Interface › A long press that commits visibly
    Test: lets go when the control taken is gone, and not for another control gone

  Scenario: is never left held: with no answer it lets go at its time, and says so for a while
    Spec: test/features/interface/committed-press.pin.test.ts
    In: Interface › A long press that commits visibly
    Test: is never left held: with no answer it lets go at its time, and says so for a while

  Scenario: lets one take go as another is held, never two at once
    Spec: test/features/interface/committed-press.pin.test.ts
    In: Interface › A long press that commits visibly
    Test: lets one take go as another is held, never two at once

  Scenario: drops the click of a hand still down as the screen changes, as the making goes on to its next step
    Spec: test/features/interface/committed-press.pin.test.ts
    In: Interface › A long press that commits visibly
    Test: drops the click of a hand still down as the screen changes, as the making goes on to its next step

  Scenario: draws the taken full, at once, and the held page faded and taking no press
    Spec: test/features/interface/committed-press.pin.test.ts
    In: Interface › A long press that commits visibly
    Test: draws the taken full, at once, and the held page faded and taking no press

  Scenario: is drawn by the stages rail nowhere: each step a dot, by weight, in neutral ink
    Spec: test/features/interface/place-mark-places.pin.test.ts
    In: Interface › The place-mark is a place's
    Test: is drawn by the stages rail nowhere: each step a dot, by weight, in neutral ink

  Scenario: is drawn only where the engine names the physical place: the place's head, and the way back to it
    Spec: test/features/interface/place-mark-places.pin.test.ts
    In: Interface › The place-mark is a place's
    Test: is drawn only where the engine names the physical place: the place's head, and the way back to it

  Scenario: takes no colour from an act the four already draw
    Spec: test/small/folded-rail.test.ts
    In: the rail
    Test: takes no colour from an act the four already draw

  Scenario: says how deep in levels
    Spec: test/features/interface/mono-lessons.pin.test.ts
    In: Interface › The Spectrum's lessons on the painted page
    Test: says how deep in levels

  @OR-125 @P1 @requirement
  Scenario: The action row, M22's central object, given the precision of a larger composition (the owner,…
    Wanted: The action row, M22's central object, given the precision of a larger composition (the owner, 19 November,
      night: "if it is going to be how 99% of decisions in game-space work"): its face, lettering, spacing and
      padding; the hover effect replaced by something subtler (the words faintly lit); a multi-aspect row's gradient
      set gently moving; and, in the multi-option case only, a slight prismatic colouring of the words: a deliberate
      exception to AT-03's neutral words, held to the indicator's witnesses
    Status: open (19 Nov)
    How: after the Atlas P0; a design pass with a specimen of the row in every state
    When: M22, lead

  @OR-1364 @P1 @direction
  Scenario: A conversation, a thing examined, the map's selection and what has been asked are held by each…
    Wanted: A conversation, a thing examined, the map's selection and what has been asked are held by each client
      (ReaderApp's state, the Runner's own conversation), not by the engine: a session-owned focus, one Question on
      the frame, so that page, terminal and runner cannot diverge (TB-09; the owner's question engine) |
      doc/architecture/reviews/arch-insights.md (archived: docs-prune-2026-12-28) (27 November)
    Status: open (27 Nov; designed 27 Nov,
      doc/architecture/mission-22/beta/engine-focus.md (archived: docs-prune-2026-12-28), for review: a
      session-owned Focus and Conversation, focus commands as transcript steps taking no watch, one Question on the
      frame; its steps OR-1450 to OR-1455)
    When: M22-beta, Instruments

  @OR-139 @P1 @requirement
  Scenario: An Objective's authored short title in Kyr ("Find your father"), said where the aim is taken…
    Wanted: An Objective's authored short title in Kyr ("Find your father"), said where the aim is taken up in place
      of AimSaid's cut; the lint failing a label wider than its row; on a phone the four as a 2x2 where every title
      fits (split from OR-132, 20 November)
    Status: open (20 Nov)
    When: M22

  @OR-140 @P1 @requirement
  Scenario: Play still shallow at the glance
    Wanted: Play still shallow at the glance: the glance's four never lead with an ordinary act (0 of a1's 91
      first-town places, mission-22/onboarding-diagnosis.md; not re-counted since AT-01's reasoned four); kite's
      notice only under a lens (split from OR-130, 20 November)
    Status: open (20 Nov)
    When: M22

  @OR-1452 @P1 @requirement
  Scenario: A thing examined is the engine's question, whichever row or likeness it was asked by
    Spec: test/small/thing-focus-one-frame.test.ts
    In: a thing of several acts, looked at
    Test: is asked by the likeness of an animal, its acts the rows
    Status: closed (28 Dec, one-press-1228; 24 Dec by the clock, a thing at hand is asked nowhere, OR-11130, and what is
      asked of a likeness or a thing carried stays the engine's): the page keeps no thing of its own (AppState.examined and acted, the
      stage's mode, MenuModel.examined and TalkLines.holds deleted): a row or a likeness asks the session's focus
      (ThingAsked, focus:ask), and every client draws its answer. The lens path into a run of acts is OR-1454's
    When: M22-beta, Instruments

  Scenario: The likeness of an animal asks what may be done with it
    Spec: test/small/thing-focus-one-frame.test.ts
    In: a thing of several acts, looked at
    Test: is asked by the likeness of an animal, its acts the rows

  Scenario: The Spectrum says a thing looked at, and tells there what came of an act of it (OR-2961)
    Spec: test/small/thing-focus-one-frame.test.ts
    In: a thing of several acts, looked at
    Test: is said by the Spectrum too, and what comes of an act of it is told in the same frame

  Scenario: Escape turns away from a thing looked at
    Spec: test/small/thing-focus-one-frame.test.ts
    In: a thing of several acts, looked at
    Test: is turned away from by Escape, as by its Back

  @OR-1453 @P1 @requirement
  Scenario: The map's selection and paging are the clients' (outdoors, charted, mapPage
    Wanted: The map's selection and paging are the clients' (outdoors, charted, mapPage; the runner's map: and
      view:map): they should be the session's map focus, Put away the map its focus:place row | the Game builder, 27
      November (OR-1364's design, engine-focus.md §6, step 3)
    Status: open (27 Nov)
    When: M22-beta, Instruments

  @OR-1454 @P1 @requirement
  Scenario: The place at rest's parts and lenses, and the sheets, are the page's (exploring, kept,…
    Wanted: The place at rest's parts and lenses, and the sheets, are the page's (exploring, kept, talking, rail,
      view, member): they should be the session's place and sheet focus | the Game builder, 27 November (OR-1364's
      design, engine-focus.md §6, step 4)
    Status: open (27 Nov)
    When: M22-beta, Instruments

  @OR-1455 @P1 @requirement
  Scenario: The frame's menu is drawn by no client's memory of what was asked, heard or traded
    Spec: test/small/asked-once.test.ts
    In: what a client remembers
    Test: draws a person attended to as the engine's question of a talk with them, nothing of its own
    Status: closed (29 Nov, arch-1129): MenuModel.build keeps nothing asked, heard or traded of its own; a person
      attended to is the engine's question of a talk with them (TalkQuestion over MenuTree.question, its page and its
      trade the session's focus), the page's own composition of a talk and a trade (MenuModel.attending's person,
      Wares, TalkFocus) deleted; what a grave act says when chosen once is the engine's one sentence (Grave.said), the
      Spectrum's own words for it (which left out that it cannot be undone) gone (test/small/asked-once's second test;
      test/small/client-decisions, kind confirm, 3 to 0). Its remainder: which row is pressed once and asks again is
      still the page's (AppState.confirming), OR-2802; one Question on the frame, Frame.menu retired for it, OR-2803; a
      thing examined is OR-1452's

  @OR-2802 @P1 @requirement
  Scenario: Which grave act has been chosen once is the page's to remember
    Wanted: Which grave act has been chosen once, and asks again before it is done, is the page's (AppState.confirming,
      ReaderApp.choose), so the Spectrum takes it only through the page's own choose and the runner and the terminal
      never ask: the session's focus to hold the row chosen once (a focus command taking no time), the question to say
      it (its id and Grave.said), every client reading it; a fight's grave rows asked again within the battle's turn |
      split from OR-1455 (arch-1129, 29 Nov)
    Spec: test/small/armed-once.test.ts
    In: a grave act chosen once
    Test: is armed by the session and said by its question, then done when chosen again
    Status: closed (29 Nov, arch2-1129): the session's focus holds the grave act chosen once by its command
      (Focus.armed, set by focus:arm:<command>, taking no time, a step as every focus command is; let go by anything
      else turned to or done: Focusing.turned, Focusing.after), and the question says it (Question.armed: its command
      and Grave.said, found among the rows offered: ArmedRow); what a press sends is one rule for every client
      (Grave.press: the arming, else the act), and whether a row is the one chosen once another (Grave.armed). The
      painted page (ReaderApp.choose and arm, Act.View) and the Spectrum (ZxPlay, ZxTree) read it from the question,
      the page's own AppState.confirming deleted; in a fight, within the battle's turn, the host arms it on the focus
      alone (EngineAside.arms, PlaySession.arm), and the move chosen lets it go. Held by test/small/client-decisions
      (kind armed: no web/ file remembers which grave act was chosen once, 16 to 0). Its remainder: the terminal's
      picker still remembers its own (TerminalPicker.asking), OR-2840

  Scenario: is let go by anything else turned to or done
    Spec: test/small/armed-once.test.ts
    In: a grave act chosen once
    Test: is let go by anything else turned to or done

  Scenario: is held within a fight's turn by the focus alone, no step of the transcript
    Spec: test/small/armed-once.test.ts
    In: a grave act chosen once
    Test: is held within a fight's turn by the focus alone, no step of the transcript

  @OR-2840 @P2 @requirement
  Scenario: The terminal's picker remembers which grave act was chosen once
    Wanted: The terminal asks a grave act again before it is done by its picker's own memory (TerminalPicker.asking, a
      row's ask), not the session's (Focus.armed, Question.armed, OR-2802): the terminal to send focus:arm by
      Grave.press and print the question's armed sentence, as the page's clients do | split from OR-2802
      (arch2-1129, 29 Nov)
    Status: open (29 Nov)
    When: M22-beta, Instruments

  @OR-2803 @P1 @requirement
  Scenario: The frame still carries the resting scene's menu beside the question
    Wanted: One Question on the frame: the resting scene's menu (Frame.menu, MenuTree) retired for the question the
      session asks, each client reading the question's rows alone (the place's, a talk's, a trade's, a fight's hand, a
      sheet), MenuModel.build gone | split from OR-1455 (arch-1129, 29 Nov; engine-focus.md §6, step 5)
    How: several slices (the lead's plan, 29 Nov, arch2-1129). First each thing a client reads from frame.menu moves
      into the question, one kind a slice, the frame's output byte-identical each time, each held by a kind of
      test/small/client-decisions that only falls: (1) the marks (frame.menu.marks: led, rows, within, lensed, local,
      map, place, places, journeys; MapMenu, LensRows, PlaceStage, WorldStage, Glance, AtHand, SceneRail, PlaceMark,
      ZxPlay); (2) the ways (frame.menu.ways: Wayfinder); (3) the sheets and books (frame.menu.sheets, books: the
      pack, the company's pages, Raised); (4) the scene and the rest of Menu the page reads through app.menu (scene,
      leads, leading, said, overland, destinations, around: MapMenu, NextPull, Told). Then, once no web/ file reads
      frame.menu or calls MenuModel.build (a kind of the census at 0), Frame.menu and MenuModel.build are retired,
      EngineRepeat and the parity census reading the question
    Spec: test/small/one-question.test.ts
    In: one question on the frame
    Test: carries the resting scene's menu and the books, which a client draws as they are
    Status: closed (29 Nov, arch3-1129), in four slices, each client's look unchanged: (1) the scene's marks are the
      question's (Question.marks, whatever the focus), every client drawing them from it (test/small/client-decisions,
      kind marks: no web/ file reads them from frame.menu, 14 to 0); (2) every way from here (Question.ways, PlaceWays),
      the page's Go… reading them there (kind ways, 1 to 0); (3) the resting scene's menu and the books
      (Question.resting, Question.books), the page's menu the question drawn for its view with its folds open
      (QuestionMenu.drawn), EngineRepeat and the armed row reading the question (kind menu: no web/ file reads
      frame.menu or builds its menu from the frame, 7 to 0); (4) Frame.menu and MenuModel.build retired: every client
      and spec asks the frame's question (QuestionAsked.settle, MenuTree.framed at a focus, MenuTree.question over the
      kept menu), the frame carrying no menu of its own. Which view, which thing looked at and which of the company are
      still the page's, OR-1452 to OR-1454
    When: M22-beta, Instruments

  @OR-149 @P1 @requirement
  Scenario: Conversation as talking to someone, not operating records (the owner's playtest)
    Wanted: Conversation as talking to someone, not operating records (the owner's playtest): one scrolling page (no
      nested scroll regions, no separate fixed menu of replies); an immersive conversation (the map, the Book and
      unrelated controls receded); no little square indicators (typography and restrained semantic colour); the
      exchange shown as dialogue ("You ask the castellan about the old workings", or direct speech), not an action
      label as a transaction; speech short, natural, direct (one or two sentences, three plenty), no question-clauses,
      inversions or inflated abstractions ("What lies at the bottom of Rock Gate was theirs, and whoever brings it up
      holds the oldest claim there is to the country"); people who ask, interrupt, refuse and take initiative. One
      genuinely excellent conversation screen first, judged by play and reading aloud | the owner's playtest of the
      deployed build, 20 November, night
    Spec: test/dealer-asks.test.ts
    In: the one who buys what the wild gives
    Test: says whose mother went alone, asks who goes with the company, and is kept
    Status: closed (28 Dec, speak-1228), clause by clause, each played on s0, a1 and talirawe. One scrolling page: the
      replies stand under the last line of the talk and nothing inside it scrolls apart (test/reply-in-view-browser,
      test/small/talk-how). Immersive: the map, the Book and the place's own rows are gone while it lasts. No little
      square indicators: speech is type alone, and only a row that leads somewhere bears a mark
      (test/small/indicator-page). The exchange shown as dialogue: the company's line is a sentence, "You ask Finnan
      what work there is", never an action's label (test/talk-lines), and what they ask is told before its answers
      (OR-10820). Speech short, natural and direct: held by the prose lints over every line (test/small/speech-prose)
      and read aloud here. People who ask, interrupt, refuse and take initiative (test/dealer-asks, OR-10824): in the old
      woods' town the dealer asks what brings you, then who goes with you, since their mother went alone; whoever sits
      at the fire cuts in; the dealer asks after her when you come back, will not take her bell, and speaks of hearing
      it hung; the store-keeper asks what you wanted below and lays it in. The excellent conversation first is
      Finnan's on s0. Towns drawn by other hands are OR-10823, the card of figures in a hireling's talk OR-10831,
      and the wider programme OR-165
    When: M22, page

  @OR-1470 @P2 @requirement
  Scenario: The focus-parity walk holds the talk on one page with no wares (the wagoner)
    Wanted: The focus-parity walk holds the talk on one page with no wares (the wagoner): the talk's paging, Trade and
      Back, and asked and heard across pages, are agreed across the three clients by construction (one question) but
      not walked by the parity harness | the Game builder, 27 November (OR-1451's remainder)
    Status: open (27 Nov)
    When: M22-beta, Instruments

  @OR-1471 @P2 @direction
  Scenario: A conversation's lines (and what the place led with as the company turned) are told from the…
    Wanted: A conversation's lines (and what the place led with as the company turned) are told from the frame each
      client draws (QuestionAsked.settle): PlaySession.replay alone reaches the same focus, asked and heard, but not
      the lines; the replay equals the saved copy only through a teller (test/focus-kept replays by the page's own
      requests) | the Game builder, 27 November (OR-1451's remainder)
    Status: open (27 Nov; the incremental frame's kept leaf, PR #12, would let the session tell them itself)
    When: M22-beta, Instruments

  @OR-1473 @P2 @direction
  Scenario: The runner takes an act of the place asked for in a talk (its question offers only what is…
    Wanted: The runner takes an act of the place asked for in a talk (its question offers only what is said to them,
      as the page's does), so that kept cold-play lines run: one projection would refuse it, or leave the talk first,
      as the page has no way to it | the Game builder, 27 November (OR-1451's remainder)
    Status: open (27 Nov; a direction call, kept lenient for the immutable captures)
    When: M22-beta, Instruments

  @OR-2062 @P2 @requirement
  Scenario: The fight's hand, the pack and the character's page are nodes of the engine's frame
    Spec: test/small/sheet-tree.test.ts
    In: the sheets as nodes of the frame
    Test: is the frame's: the fight's hand asked with the question, the pack and the character with the menu
    Status: closed (29 Nov, arch-1129): the fight's hand is asked with the question (Question.fight), the pack and each
      of the company's own page are the frame's menu's (MenuNode.books, kept with its screen), each a node of every row
      and the folds it is inside (src/frame/sheet-tree.ts, SheetTree; the character's sections moved out of the page's
      menu into src/frame/character-sheet.ts); MenuModel.build only picks the node the page's view asks and opens its
      folds (SheetTree.opened), the painted page (FightMoves, CharacterPage, PackGrid), the Spectrum (ZxSides, ZxTree)
      and the compositions (Offer.combat) drawing it; no web/ file composes a hand or a sheet (test/small/client-decisions,
      kind sheets, 1 to 0). Its remainder, the terminal's and the runner's fights reading the same node, is OR-2801

  @OR-2801 @P2 @requirement
  Scenario: The terminal's fight and the runner's read the battle, not the frame's hand
    Wanted: The terminal's fight (TerminalFight) and the runner's (RunnerFight) list a turn's moves from the battle
      itself (CombatChoices over the legal commands), not from the frame's hand (Question.fight, SheetTree), so a third
      client's fight is not the page's: one hand, read by every client | split from OR-2062 (arch-1129, 29 Nov)
    Status: open (29 Nov)
    When: M22-beta, Instruments

  @OR-2530 @P2 @requirement
  Scenario: The encyclopedia has no way in outside play
    Wanted: The encyclopedia has no way in outside play: the owner would bring it back subtly, "no more than a book
      link from the title page and nice entrypoint into it which gives you clear entrypoints. Four big cards: wonders,
      ancestries, classes, perks." | the owner, 29 November, evening
    Spec: test/features/interface/encyclopedia-four.pin.test.ts
    In: Interface › The encyclopedia, brought back subtly
    Test: is a book on the title's rail, the engine's row with its own act, beside Options and never one of the rows
    Status: closed (10 Dec, encyc-1210): the title's book mark is the way in outside play, opening the engine's pages
      in the frame; its four cards became the owner's question of 13 December, which book, then a book's subjects as
      cards (OR-8503); in play it stays unearned until a library is stood in
    When: M22-beta, Game

  @OR-2534 @P2 @requirement
  Scenario: Items have no icon language
    Wanted: Items have no icon language: the pack, the shops and the encyclopedia name a thing in words alone; the
      owner would have "tiny/cute versions of things … a tiny language of icon-scale things … nice icons/glyphs for
      each category of item" (the Oryx megapack's 8×8 one-bit and 16×16 sheets as the reference;
      doc/design/study-2026-11-29-procgen-lineage.md (archived: docs-prune-2026-12-28)) | the owner, 29 November, late
    Status: open (29 Nov)
    How: acceptance: a glyph per item category (weapon kinds, armour, potion, scroll, key, ring, gem, book, food,
      tool, card, charm…), one-bit 8×8 for the Spectrum and 16×16 for the painted page, drawn where items are named;
      whose glyphs (Oryx's, licence permitting and kept out of the public repository, or our own) is the owner's call
    When: M22-beta, Game

  @OR-309 @P2 @requirement
  Scenario: One semantic presentation of the rules' things
    Wanted: One semantic presentation of the rules' things: an ability, a condition, a fight's figures and a creature
      drawn by the same primitives on the sheet, in the fight and in the Encyclopedia, none interpreting the rules for
      itself | the owner's playtests, 23–24 Nov (doc/design/playtest-2026-11-24.md (archived: docs-prune-2026-12-28))
    Status: open (24 Nov)
    When: M22-beta, Game

  @OR-387 @P2 @requirement
  Scenario: Screens not yet the engine's pages (OR-382's remainder)
    Wanted: Screens not yet the engine's pages (OR-382's remainder): their rows are the engine's, but their
      composition and hints are each page's own: the opening (PrologueStage: its beats, the meeting on the road), the
      ending (BookStage.Ending), the Book's pages (the character, the notes, the pack, the story), a fight
      (FightStage), the map's card; and creation's steps say their look by CreationStep.present (rows, list, sky), a
      hint vocabulary of their own. Wanted: each an EnginePage with PageHints, the client's own compositions retired
      one at a time, as OR-380 brought each page onto the frame | split from OR-382, 24 Nov
    Status: open (24 Nov)
    When: M22-beta, Game

  @OR-535 @P2
  Scenario: calls the nearest sparks to places of the page's own, gently, and lets them back to the sky
    Spec: test/small/ember-trials.test.ts
    In: the embers, called to a sign
    Test: calls the nearest sparks to places of the page's own, gently, and lets them back to the sky
    Sources: OR-535 (the owner's playtest, 25 Nov, OR-530's remainder: "the cooled sparks drift and settle into the
      observatory's own stars ... and creation's backdrop given as an engine hint"; the owner, 28 December: "Build
      star passage"; DR-533, asks/2026-12-28-the-star-passage.md)
    Status: closed (28 Dec): the passage is one image. The engine hints the sky behind New Game's page and the
      making's (PageHints.backdrop); the title's sparks are thrown out and come to rest among its stars and stay
      through the making, turning as it turns; the sky's instrument stands on that one sky, and the sparks nearest the sign
      it rests on are called to that figure's stars (SkySparks), going on to another sign as it is read. The Spectrum
      draws the same hint in cells. What is left: OR-13363 (the phone's window), OR-13364 (a browser's proof)

  @OR-13363 @P3 @requirement
  Scenario: On a phone no spark is called to the sign
    Wanted: On a phone the sky of the making is a window at the head of the page with a ground of its own (the rows
      pass under it), so the sparks, stars by then, are covered there and none is called to the sign it shows
      (SkySparks is given nothing where the instrument is inset). The passage on a phone is the sky alone | the lead,
      building the star passage, 28 December (DR-533)
    Status: open (28 Dec): acceptance: at 390 by 844 a spark stands at each star of the sign the window shows once it
      rests, and no spark is seen over the rows passing under the window
    How: the window's ground left to the page's sky while nothing is scrolled under it, or the window given the
      sparks called to it on a canvas of its own from the one field
    When: M22-beta, Game

  @OR-13364 @P3 @requirement
  Scenario: The sparks called to a sign are proved in no browser
    Wanted: Which sparks are called, how gently and that they go home are held headlessly (test/small/ember-trials).
      Where the sign's stars stand is read from the page as drawn (SkySparks.read: the lens and the turning move a
      figure after it is laid out), and that reading was checked by hand in Chromium on 28 December, at 1280 by 800,
      for two signs; no spec opens a browser on it | the lead, building the star passage, 28 December (DR-533)
    Status: open (28 Dec): acceptance: a browser spec of CI's opens the sign's page, waits for the sky to rest and
      finds light on the embers' canvas at each star of the lit sign, then at another sign's after it is read
    How: beside test/sky-focus-browser.test.ts, which already measures the lit sign's marks
    When: M22-beta, Instruments

  @OR-1247 @P3 @requirement
  Scenario: The Pack beside the company's one page
    Wanted: The Pack beside the company's one page: what is carried is used, worn and dropped there, so it stays a
      second tab while the journal is unearned; folding it into the company's page would make the backstage one page
      whole | the Game builder, 26 November (a call on OR-1244)
    Status: open (26 Nov)
    How: a requirement; acceptance: the company's page carries the pack's acts, the Pack tab gone until the journal
    When: M22-beta, Game

  @OR-1831 @P3 @requirement
  Scenario: The handbooks (the player's handbook, the referee's guide, the bestiary) are still in their…
    Wanted: The handbooks (the player's handbook, the referee's guide, the bestiary) are still in their own register
      beside the game: a terminal face, a sticky bar of capitals on the paper, amber links and rose stat labels, the
      folio at its own margins (HandbookStyle, Folio.css) | the contact sheet of 28 November (books: handbook-*)
    Status: open (28 Nov)
    How: they are the authors' audit instruments, not the player's; if they are to be read beside the game, laid by
      Folio.book with the encyclopedia's head, the mono face kept for figures alone
    When: M22-beta, page

  @OR-2021 @P3 @direction
  Scenario: A mechanism's own press, as a short cut past a menu chain (the owner's idea, 28 November
    Wanted: A mechanism's own press, as a short cut past a menu chain (the owner's idea, 28 November: a triple tap on
      a lamp, a contested press), declared by the engine as a Press of its own kind and drawn by every client that
      can, a tap where it cannot | the owner, 28 November (the task's note, kept for later)
    Status: open (28 Nov)
    How: a direction, not commissioned: Press (src/presentation/press.ts) is open to further kinds
    When: M22-beta, Instruments

  @OR-2229 @P3 @direction
  Scenario: Interaction design beyond the long press (M22's point)
    Wanted: Interaction design beyond the long press (M22's point): a rare triple press for singularities (a puzzle,
      knocking at a door, casting knock), and a contested long press whose hold lasts by a cat-and-mouse of stamina,
      skill and attribute against the other's | the owner's play, 28 November, evening
      (doc/playtests/2026-11-28-owner-evening.json)
    Status: open (28 Nov)
    How: a direction; the contested press first proved in one fight or one door
    When: M22-gamma, Game

  @OR-2291 @P3 @requirement
  Scenario: OR-2225's and OR-2226's remainder
    Wanted: OR-2225's and OR-2226's remainder. The keys' digit takes the act just done by a press, refused only within
      the window, where the pointer must hold it for the whole frame (the page holds the repeat's row until the next
      act, the engine only for 500 ms); the take row's press-twice take (one who cannot hold) is not drawn committed;
      the terminal reads the repeat by refusing, not yet by saying the row is held | the press grammar's work of 28
      November (OR-2225, OR-2226)
    Status: open (28 Nov)
    How: acceptance: one repeat grammar for the pointer, the keys and the terminal, read from Frame.repeat; the
      press-twice take committed as the hold is; a pin over each
    When: M22-beta, Game

  @OR-314 @P3 @direction
  Scenario: Reusable instruments for focused things (the constellation filling the view, its twelve in a…
    Wanted: Reusable instruments for focused things (the constellation filling the view, its twelve in a fixed
      right-hand menu unpaged on a large screen, its stars in three dimensions to turn or come close to; a lock's
      mechanism; a crafted thing): each shows and changes the world's own state, never simulates for itself; one
      bounded proof at most, after the page frame (cf. TO-05, OR-70) | the owner's playtests, 23–24 Nov
      (doc/design/playtest-2026-11-24.md (archived: docs-prune-2026-12-28))
    Status: open (24 Nov)
    When: M22-beta, research

  @OR-383 @P3 @requirement
  Scenario: A fight's hand off the frame's menu column on a narrow or upright screen
    Wanted: A fight's hand off the frame's menu column on a narrow or upright screen: its rows 11–19rem wide beside
      what the move under the hand does (whom to choose), where the frame's column is the safe zone's width at the
      foot. Bringing it on puts whom to choose over or under the rows, a recomposition of the fight's hand on a phone
      (CN-06's stable geometry to be kept: nothing moves as a target is chosen) | split from OR-380, 24 Nov
    Status: open (24 Nov)
    When: M22-beta, Game

  @OR-385 @P3 @direction
  Scenario: A game pad: the page reads no pad at all (no Gamepad API anywhere in web/reader), so the…
    Wanted: A game pad: the page reads no pad at all (no Gamepad API anywhere in web/reader), so the backstage tabs'
      R1/R2 (OR-306) and every other press a pad would make wait on one input layer that maps a pad's buttons to the
      keys' acts (the arrows, Enter, Escape, left and right through the tabs), for every page alike | split from
      OR-306, 24 Nov
    Status: open (24 Nov)
    When: M22-beta, Game

  @OR-388 @P3 @direction
  Scenario: The hint vocabulary's later uses (OR-382's remainder)
    Wanted: The hint vocabulary's later uses (OR-382's remainder): a page read through an instrument (the stars for an
      astronomy activity, as creation's sign is drawn over the sky; the map; a lock's mechanism, OR-314), a backdrop
      of a country's painting, each said by the engine's page and drawn by the client where it can, its rows as any
      page's | split from OR-382, 24 Nov
    Status: open (24 Nov)
    When: M22-beta, Game

  @OR-2428 @P3 @requirement
  Scenario: The page still says one thing of the dark in its own words
    Wanted: The page still says one thing of the dark in its own words: to a company the engine says has no light,
      "You have no light to see by. A torch or a candle is a coin at a chandler's or a general store" (Told.unlit) is
      the page's, not the engine's, against "the page invents no controls" and every screen an engine page | OR-2422's
      fix, 29 November
    Status: open (29 Nov)
    How: acceptance: where a light is had said by the engine with its need (the glance's No light, with the nearest
      seller as the threshold's needs say one), the page drawing it, Told.unlit gone
    When: M22-beta, Game

  @OR-11253 @P1 @requirement
  Scenario: The compass and the map stand in the aside, and only a lens of the rail changes the four
    Wanted: "The compass and the world map should go to the aside ... they should not be construed or considered or
      constructed as lenses ... Unless they're literally lenses in the Rail they shouldn't alter the top four" | the
      owner, 24 December (asks/2026-12-24-resting-scene.md; DR-409)
    Status: open (24 Dec). 25 Dec: the aside has its half (OR-11261): the hex at a glance, always there, and the world
      map opened from it once it is had. Left: the rail's compass and its map's mark, which stand there still
    How: the rail's marks lenses alone; the ways not among the four a lens folded in the diamond, so that every open way
      is reached with no more presses than by the compass, before the compass's mark goes: the mark opens the places
      lens in each of the three clients (RailMarks, the terminal's keys, the Spectrum's), and is read by twenty files,
      thirteen of them specs, the map's by twenty-two; the compass in the aside an instrument that points (OR-1884);
      the same in the Spectrum and the terminal
    When: M22-beta, Game

  @OR-11261 @P1 @requirement
  Scenario: The hex at a glance stands in the aside: the world map zoomed in on it, and no lens
    Wanted: "the hex view map (one hex zoomed in) should 'just' be the zoomed-in view of the current world map" | the
      owner, 21 December (asks/2026-12-16-hex-zoom.md, DR-313), and in the aside, always there, altering none of the four
      (asks/2026-12-24-resting-scene.md, DR-409; OR-11253's first half)
    Spec: test/small/hex-glance.test.ts
    In: the hex at a glance
    Test: is the world map's land framed on the one hex, each of its places at its own point of it
    Status: closed (25 Dec, hexglance-1225): the board that draws the world map draws the one hex (BoardLand.near), its
      frame held and its marks HexView's: the places and ways known, the company's portrait over where it is with that
      place's name, the aim's pennant. Looked at and gone nowhere from: a touch says a name. Its own name under it, and
      once the map of the land is had, what opens it. The Spectrum and the terminal are told it in the engine's line, as
      the Spectrum's world map is a page of words. Drawn only when something changes, never drifting; the aside, longer
      by it than a window 800 px high, fades where more of it lies. Looked at, at 1280 and 390, by day and in the dark
    When: M22-beta, Game

  Scenario: The hex at a glance is drawn on in place as the company moves about in it and finds more, and made anew for another hex
    Spec: test/small/hex-glance.test.ts
    In: the hex at a glance
    Test: is drawn on in place as the company moves about in it and finds more, and made anew for another hex

  Scenario: The hex at a glance has the whole hex in view in the aside's own shape, and is not moved about in
    Spec: test/small/hex-glance.test.ts
    In: the hex at a glance
    Test: has the whole hex in view in the aside's own shape, and is not moved about in

  Scenario: The hex at a glance opens the map of the land from its name once it is had
    Spec: test/small/hex-glance.test.ts
    In: the hex at a glance
    Test: opens the map of the land from its name once it is had, and before then and in the dark is only looked at

  Scenario: The hex at a glance is told in the engine's words where it is not drawn, its name first
    Spec: test/small/hex-glance.test.ts
    In: the hex at a glance
    Test: is told in the engine's words where it is not drawn, its name first

  Scenario: The hex at a glance is laid for the page only while its aside is open, after the frame, and never in it or in the press that opens it
    Spec: test/small/hex-view.test.ts
    In: the hex the company is in
    Test: is sent the page only while its aside is open, after the frame, and never in it or in the press that opens it

  Scenario: The hex at a glance has its room kept in the aside until the engine sends it, and goes with the frame of the place it was laid at
    Spec: test/small/hex-glance.test.ts
    In: the hex at a glance
    Test: keeps its room in the aside until the engine sends it, and goes with the frame of the place it was laid at

  Scenario: The hex at a glance has its plates as wide as its signs are held by
    Spec: test/small/hex-glance.test.ts
    In: the hex at a glance
    Test: has its plates as wide as its signs are held by

  @OR-1884 @P2 @requirement
  Scenario: The compass as an instrument of its own
    Wanted: The compass as an instrument of its own: today it is the places lens's mark (its rows the ways out and
      within the hex); the owner's compass marks the points of interest of the hex as part of the instrument, by where
      they lie, what a climb or a find taught among them, and the way out of the structure the company is in | the
      owner, 27 November, late (filed by rail-1128)
    Status: open (28 Nov)
    How: acceptance: the compass opens an engine page whose marks derive from the places lens's rows and the places
      known in the hex (Vantage's sightings within it), each a horizontal place-mark by bearing, a press on one the
      way there leg by leg; never a way into another hex (the map's, OR-1242); held by a fragment spec and seen on a
      contact sheet
    When: M22-beta, Game

  @OR-1881 @P3 @requirement
  Scenario: An illiterate character has no book, not even of themselves (the owner, 27 November, late)
    Wanted: An illiterate character has no book, not even of themselves (the owner, 27 November, late): nothing in the
      game says a character cannot read, so every character has the book | the owner, 27 November, late (filed by
      rail-1128)
      Archaeology (21 Dec, C09): letters, calendars, maps, contracts, archives and books are sources of agency, and an
      illiterate life is barred from real activities by it, not only from a decorative widget | the owner's
      archaeology, 21 December (asks/2026-12-16-archaeology.md, C09).
    Status: open (28 Nov)
    How: acceptance: a calling, people or background that cannot read is said so in the data, and the engine's rail
      leaves the book out of its tools for them (Surfaces.tools, the one place it is decided), the company's page
      reachable still from the place's one menu; held by a fragment spec
    When: M22-beta, Game

  Scenario: draws one indicator to a row and no number, its keys unseen shortcuts said in Help
    Spec: test/features/interface/mono-lessons.pin.test.ts
    In: Interface › The Spectrum's lessons on the painted page
    Test: draws one indicator to a row and no number, its keys unseen shortcuts said in Help

  Scenario: lays the place at rest on its whole painting, its words on solid ground
    Spec: test/features/interface/mono-lessons.pin.test.ts
    In: Interface › The Spectrum's lessons on the painted page
    Test: lays the place at rest on its whole painting, its words on solid ground

  Scenario: says a row's second look, once asked for, in one reserved line of fixed height, never under the row
    Spec: test/features/interface/mono-lessons.pin.test.ts
    In: Interface › The Spectrum's lessons on the painted page
    Test: says a row's second look, once asked for, in one reserved line of fixed height, never under the row

  Scenario: draws every element by the game's own component, by import
    Spec: test/lookbook.test.ts
    In: the lookbook
    Test: draws every element by the game's own component, by import

  Scenario: counts what does not go through the one frame, and the count only falls
    Spec: test/lookbook.test.ts
    In: the lookbook
    Test: counts what does not go through the one frame, and the count only falls

  @OR-2540 @P2 @requirement
  Scenario: Eleven pages and parts are drawn outside the one frame
    Wanted: Eleven pages and parts are drawn outside the one frame (the lookbook's census, doc/lookbook/frame-census.json):
      the resting scene (WorldStage), the place's glance page (PlaceStage), the Book
      and the end of a life (BookStage), a fight told by its end (FightStage.Told) and the Spectrum's screen and boot
      make their pages themselves, marking PageFrame's slots by hand or not at all (the resting scene's rail carries
      no rail slot); the campaigns' and an authored company's pages draw no frame; and the place-mark, the stages
      rail, the creation card and the calling's figure are drawn by the painted page alone. Wanted: each page drawn by
      PageFrame.View (the Spectrum's screen its dress of it), the census falling to none | lookbook-1129, 29 November
    Status: open (29 Nov): the census's count only falls (test/lookbook); each page moved through the frame is
      one divergence fewer, written by `bin/kyrie lookbook`. Fourteen at first; the thing looked at went on 28
      December, its page deleted (OR-9300); the three instruments the Spectrum does not draw
      are listed apart, for a client may leave an instrument (DR-530). The lookbook's template sheet (lookbook/template.html, DR-531) says of each
      page whether the one frame made it: the resting scene, the held page and the character's are the three that
      are their own. Ten the same day: the fight told by its end is drawn by the one frame (FightStage.Told:
      its telling the narrative, its way on and the blows' word the menu), every box and every pixel as it was at
      four sizes (1280 by 800, 1024 by 600, 820 by 1180, 390 by 844), and its rows in the scene's own column.
      Nine: the place's glance page (PlaceStage.View) was drawn by nothing, and is deleted; its parts, which the
      resting scene draws, stay
    How: the frame's slots given what WorldStage lays out today (its painting, head, told column, menu and rail),
      then the Book and the fight told; the Spectrum's ZxScreen made a dress of PageFrame (its slots its
      regions), not a frame of its own
    When: M22-beta, Instruments

  @OR-13362 @P3 @requirement
  Scenario: The deleted glance page's rules are still in the sheets
    Wanted: The place's glance page (PlaceStage.View) was drawn by nothing and was deleted on 28 December (OR-2540).
      Its rules stay in two sheets, matching nothing: thirty-one lines of glance.css and stage.css name .scene-page,
      .glance-page or .place-head, classes no component writes now | found deleting the view, 28 December (DR-531)
    Status: open (28 Dec): acceptance: no rule of web/reader's sheets names .scene-page, .glance-page or .place-head;
      the three browser specs that list .scene-page or .on-pane beside the live page's classes
      (darkness-and-light, glance, opening) name the live ones alone; the core contact sheet pixel-equal before
      and after
    How: by hand, a rule at a time (several stand in media blocks beside live rules)
    When: M22-beta, Game

  @OR-13358 @P2 @requirement
  Scenario: The frame places the menu, and no page a formula of its own
    Wanted: The frame owns the menu column by its tokens (OR-305: --menu-x, --menu-rows, --menu-edge), and each page
      places its rows by them in a rule of its own: eight sheets read them on twenty-three lines (a padding in the
      talk, a grid's columns in Options, an offset in the Book, the fight's eight). Measured on 28 December
      (lookbook/template.html): at a desk the rows' column is 643 px across and 481 wide on a place at rest, a
      conversation, the making and the held page; Options stands 1 px off it, a fight 515 px to its left, the
      character's page 189 px to its right and 161 narrower; on a phone every page but the title has one column
      | the owner, 28 December: "the outer frames should be owned, and everything passed inside should be uniform"
      (asks/2026-12-28-one-template-and-the-embers.md, DR-531)
    Status: open (28 Dec): acceptance: one rule of the frame's places the menu slot, and the header and the
      narrative with it, in an arrangement the page names (the column at the right; at the left, a fight's; under
      the page's own body, a phone's); the template sheet reads "the same column" or a named arrangement on every
      page; no sheet but frame.css reads --menu-x, --menu-rows or --menu-edge
    How: the slots given boxes of their own in the frame's grid (they lay nothing out today: display: contents), a
      page at a time behind the contact sheet, the conversation first (it is the frame's already and the measure
      the others are held to), then the resting scene with OR-2540, then the fight
    When: M22-beta, Game

  @OR-13359 @P2
  Scenario: writes a button in four places and no other: the choice, the row, the Spectrum's row and the one atom
    Spec: test/small/buttons-written.test.ts
    In: the buttons of the page
    Test: writes a button in four places and no other: the choice, the row, the Spectrum's row and the one atom
    Sources: OR-13359 (the owner, 28 December: "exactly one page-level template, as well as menu-action item component
      and button" (asks/2026-12-28-one-template-and-the-embers.md, DR-531); and "Finish the buttons"
      (asks/2026-12-28-design-system-polish.md, DR-536))
    Status: closed (28 Dec): 46 buttons had been written out in 29 files; a button is now written by the engine's
      choice (Act.View), the row (ChoiceRow), the Spectrum's row (ZxRows) and the atom (Pressable), and nowhere else on
      the page; the atom a specimen of the lookbook's atoms in its states. What is left is OR-13373: the looks

  @OR-13373 @P3 @requirement
  Scenario: A pressed thing's look is one of the atom's forms
    Wanted: 33 pressed things in 23 files are drawn by the atom's second door (Pressable.Own), each with a class
      and a look of its own: the game's mark, a way back, a card five ways, a tile, a likeness, a map's three controls,
      a stage's dot, the oracle's two | left by DR-536, which gave every one the atom's element and none its look
    Status: open (28 Dec): acceptance: the forms named (a mark, a word, a way on, a face that is a picture), each a
      specimen of the lookbook's atoms in every state; the count of looks of their own
      (test/small/buttons-written.test.ts, 33) under ten, and each of those said why
    How: the marks first (the game's, the skip, the map's shut and a way let go are a glyph in a circle, as the
      rail's are); a look at a time, on a contact sheet at 1280 and 390, the count lowered with each
    When: M22-beta, Game

  @OR-13370 @P2
  Scenario: draws the foundations' scales from the page's own tokens, each defined in the foundations
    Spec: test/lookbook.test.ts
    In: the lookbook
    Test: draws the foundations' scales from the page's own tokens, each defined in the foundations
    Sources: OR-13370 (the owner, 28 December: "if you identify things that _aren't_ in the design system, you could
      try to migrate them in"; DR-535, asks/2026-12-28-design-system-polish.md)
    Status: closed (28 Dec): the lookbook's first rung shows the corners, the ink's ladder and the shade's, the three
      halos, the ring and the two times, each swatch reading its token and none a value of the lookbook's

  @OR-13371 @P2
  Scenario: draws a rail's mark and a quiet word by the one atom, and writes neither class on a button by hand
    Spec: test/small/buttons-written.test.ts
    In: the buttons of the page
    Test: draws a rail's mark and a quiet word by the one atom, and writes neither class on a button by hand
    Sources: OR-13371 (the owner, 28 December: "exactly one page-level template, as well as menu-action item component
      and button"; DR-535; the first of OR-13359's forms)
    Status: closed (28 Dec): Pressable draws the title's marks, the making's edge marks, the scene rail's four, the
      folded lenses' diamond and the Spectrum's, and the two quiet words that are pressed; a specimen of the lookbook's
      atoms in three states; neither class is written on a button or handed to the atom's other door

  @OR-13360 @P2
  Scenario: is read as a ladder from the foundations to the templates, the one template measured on a page of its own
    Spec: test/lookbook.test.ts
    In: the lookbook
    Test: is read as a ladder from the foundations to the templates, the one template measured on a page of its own
    Sources: OR-13360 (the owner, 28 December: "Ideally our design system itself builds up this way, from foundations
      to atoms all the way to fully built-out templates"; DR-531, asks/2026-12-28-one-template-and-the-embers.md)
    Status: closed (28 Dec): the lookbook's page in four rungs (foundations, atoms, organisms with the instruments,
      templates), every element on one; the three main flows outlined side by side; lookbook/template.html draws
      every frame out of sight at 1280 and 390 and reads where it puts the frame's slots, each page's menu one over
      another and its column against the resting scene's in a table

  Scenario: a company of 1 against 1, at every size
    Spec: test/fight-fit-browser.test.ts
    In: a fight that fits its window
    Test: a company of 1 against 1, at every size

  @OR-4285 @P1 @requirement
  Scenario: a company of 2 against 3, at every size
    Spec: test/fight-fit-browser.test.ts
    In: a fight that fits its window
    Test: a company of 2 against 3, at every size
    Status: closed (29 Nov, fightlayout-1129): the fight on the folio, the whole screen one dusk parchment (Folio.ink),
      no painting under it and the cards ink on the paper, held in every case of the spec; chosen of three built and
      weighed (the folio, a spread of two pages, the painting dimmed under dark cards), the spread failing six foes at
      1366 by 650 and the dimmed painting setting the beasts' parchment plates as light squares on the dark | the
      owner, 29 November, night: "combat … just looks goofy … The tones (parchment) clashes badly. Maybe we need to
      conceptualize fights as happening backstage as well so we can harmonize the whole screen with the necessary
      parchment color"

  Scenario: a company of 3 against 5, at every size
    Spec: test/fight-fit-browser.test.ts
    In: a fight that fits its window
    Test: a company of 3 against 5, at every size

  @OR-4282 @P1 @requirement
  Scenario: a company of 4 against 6, at every size
    Spec: test/fight-fit-browser.test.ts
    In: a fight that fits its window
    Test: a company of 4 against 6, at every size
    Status: closed (29 Nov, fightlayout-1129): one card's box for foe and friend (a face of --face square, the name,
      how hurt beside the bar, two lines; one on a short stage), a modest size, so that six foes and four of the company
      fit the stage unscrolled from 1366 by 650; a foe's likeness a plate of the face's size, no longer a tall portrait
      card; what a foe shrugs off or fears said against each blow in the row that aims it, not on its card | the owner,
      29 November, night: the foes' cards "should be 'the same' as the player card sizes, which we should keep
      reasonable so we can pack more in for larger fights"

  Scenario: a company of 1 against 6, at every size
    Spec: test/fight-fit-browser.test.ts
    In: a fight that fits its window
    Test: a company of 1 against 6, at every size

  Scenario: a company of 4 against 1, at every size
    Spec: test/fight-fit-browser.test.ts
    In: a fight that fits its window
    Test: a company of 4 against 1, at every size

  Scenario: sets the rest ground before the states it must never outweigh
    Spec: test/small/row-states.test.ts
    In: the one row's states
    Test: sets the rest ground before the states it must never outweigh

  Scenario: answers the hand by its ground, a little deeper in its own tone, never by its mark
    Spec: test/small/row-states.test.ts
    In: the one row's states
    Test: answers the hand by its ground, a little deeper in its own tone, never by its mark

  Scenario: leaves the page a playable frame: refused, committed nothing, said in the world's words, played on
    Spec: test/small/never-thrown.test.ts
    In: an engine error thrown mid-act
    Test: leaves the page a playable frame: refused, committed nothing, said in the world's words, played on

  Scenario: leaves the terminal asking again, the refusal said and not the error
    Spec: test/small/never-thrown.test.ts
    In: an engine error thrown mid-act
    Test: leaves the terminal asking again, the refusal said and not the error

  Scenario: leaves the runner answering, the act refused and the turn offered again
    Spec: test/small/never-thrown.test.ts
    In: an engine error thrown mid-act
    Test: leaves the runner answering, the act refused and the turn offered again

  Scenario: stands the company everywhere with every means, presents and performs each act, and finds nothing here
    Spec: test/small/act-scan.test.ts
    In: the hard scan
    Test: stands the company everywhere with every means, presents and performs each act, and finds nothing here

  Scenario: finds two offers of one public id
    Spec: test/small/act-scan.test.ts
    In: the hard scan
    Test: finds two offers of one public id

  Scenario: finds a throw in performing an act, and leaves the world as it was
    Spec: test/small/act-scan.test.ts
    In: the hard scan
    Test: finds a throw in performing an act, and leaves the world as it was

  Scenario: is dropped alone when its wording throws, the rest drawn and the prune counted
    Spec: test/small/soft-prune.test.ts
    In: an offer whose presenting throws
    Test: is dropped alone when its wording throws, the rest drawn and the prune counted

  Scenario: is dropped alone when presenting it throws
    Spec: test/small/soft-prune.test.ts
    In: an offer whose presenting throws
    Test: is dropped alone when presenting it throws

  Scenario: lays the dark table under the whole window, no glass slab and no leaf laid on it
    Spec: test/features/interface/backstage-owns-the-page.pin.test.ts
    In: Interface › The backstage owns the page
    Test: lays the dark table under the whole window, no glass slab and no leaf laid on it

  Scenario: is hinted by the engine, every page of the Book alike
    Spec: test/features/interface/backstage-owns-the-page.pin.test.ts
    In: Interface › The backstage owns the page
    Test: is hinted by the engine, every page of the Book alike

  Scenario: gives the portrait and condition their own profile and opens the reference separately
    Spec: test/features/interface/backstage-owns-the-page.pin.test.ts
    In: Interface › The backstage owns the page
    Test: gives the portrait and condition their own profile and opens the reference separately

  @OR-1121 @P3 @requirement
  Scenario: The Book's character sheet looks like a modern RPG layout where the handbook's leaves are its best…
    Wanted: The Book's character sheet looks like a modern RPG layout where the handbook's leaves are its best design
      (serif, ruled tables, justified margins): the sheet as a ledger in the handbook's language | a second design
      review of the contact sheet, shared by the owner, 26 November
    Status: open (26 Nov): acceptance: the sheet set in the handbook's typography and tables, its words neutral (the
      colour grammar) unless the owner rules the handbook's rubric extends to it
    When: M22-beta, Game

  @PA-13 @P2 @requirement
  Scenario: The name page as the identity work left it for the page
    Wanted: The name page as the identity work left it for the page (doc/architecture/mission-22/identity/morgren.md (archived: docs-compact-2026-12-28)): the deeper lists
      in a denser grid a screenful at a time, the folk's names first; and for a kin start the family name shown before
      setting out ("Morgran *Strakeln*"), with a way to write another surname
    Status: open (19 Nov, audit): nothing landed since 17 Nov: the name page's deeper lists a screenful at a time in a
      denser grid, the folk's names first; for a kin start the family name shown before setting out ("Morgran
      *Strakeln*") with a way to write another (no surname in web/reader/creation)
    When: M22

  Scenario: moves no row when the hand comes to one: how a new game begins over a game kept, a life's first step, the first scene, in both dresses at 1280 and 390 (OR-6600)

  Scenario: moves no row when the hand comes to one: how a new game begins over a game kept and a life's first step, in both dresses at 1280 and 390 (OR-6600)
    Spec: test/hover-holds-browser.test.ts
    In: the frame holds its rows, and says its words first
    Test: painted: the opening's words before its rows; no row moved by the hand on how a new game begins over a game kept, nor on a life's first step

  Scenario: no stylesheet rule under the hand, the keys or a considered row lays a box out again (OR-6600)
    Spec: test/small/hover-holds-layout.test.ts
    In: a row under the hand or the keys
    Test: is drawn by ink and ground alone: no state rule lays a box out again

  Scenario: takes an aim up by a row said as its act, never by the aim's statement, and never beside the way it leads by (OR-6900, OR-6901)
    Spec: test/small/aim-row-act.test.ts
    In: the row that takes an aim up
    Test: is said by what the aim bids, its "there" the place, and the way there is not beside it

  Scenario: the first scene of every origin says acts in its four, none said as a statement, no two going one way (OR-6900, OR-6901)
    Spec: test/first-scene-aims.test.ts
    In: the first scene of every origin
    Test: s0, lost: its four say acts, and no two go one way

  @OR-7201 @P1 @requirement
  Scenario: One lifecycle of attention and commitment across every instrument and the rows
    Spec: test/features/interface/attention-lifecycle.pin.test.ts
    In: Interface › The lifecycle of attention and commitment
    Test: keeps the direction's rules over random sequences of events, rapid and interrupted, with an instrument and without
    Status: closed (5 Dec, gate0-1205), split: one machine (src/presentation/attention: available, attended,
      soft-committed, transitioning, focused, sustained, committed, consequence presented, next available), held by a
      model-based spec over random event sequences that catches a page undoing its own focus; the creation's
      instruments and rows send it the same events (Attending.use in ComposedCreation.Step: the sky, the wheel, the
      figures, the draw, the cards), the painted page's rows keep their second look by it (Considering), and whom
      each client attends to is held equal step by step (test/focus-parity, baseline empty). The remainder: the map on
      the machine (OR-7612); the machine's state held by the engine for every client, the Spectrum's and the
      terminal's rows on it (OR-7613)
    When: the grammar of the interface, filed 2 Dec

  @OR-7611 @P2 @requirement
  Scenario: The opening's way straight on is the engine's row, never a command the page writes
    Wanted: The opening's way straight on is the engine's row, never a command the page writes: Esc on the opening
      (PrologueStage.done, web/reader/stage/prologue-stage.tsx) sends `focus:place`, a command the page composes, with
      the place's label; the engine's question offers no row for it, so the terminal and the Spectrum have no such
      way | split from OR-7200 (gate 0 of the language track, 5 December)
    Status: open (5 Dec)
    How: the opening's question carries its way straight on as a row (its command and a key hint), and Esc plays
      that row. Cheapest acceptance: test/small/instrument-commands' count for prologue-stage.tsx falls from 1 to 0
    When: filed 5 Dec

  @OR-7612 @P2 @requirement
  Scenario: The map's attention is the one machine's
    Wanted: The map's attention is the one machine's: the page's map (map-view.tsx, map-menu.tsx, the board) keeps
      what is chosen and viewed in its own state, not in src/presentation/attention, so a place hovered, viewed and
      set out for is not the same semantic operation as a row's | split from OR-7201 (gate 0 of the language track,
      5 December)
    Status: open (5 Dec)
    How: MapView's chosen and the board's ringed mark read Attending.use over MapRows' ids. Cheapest acceptance: an
      attention-lifecycle case driving the map's events (view, choose, recompose as the company moves, return), and
      no `useState` of the chosen place left in map-view.tsx
    When: filed 5 Dec

  @OR-8419 @P2 @requirement
  Scenario: The terminal's cursor is the attention the session holds
    Spec: test/small/session-attention.test.ts
    In: the attention the session holds
    Test: is the terminal's cursor: moved by its keys, come back to, and let go when a row is taken
    Sources: OR-7613's first client (the coordinator's round 24, 10 December)
    Status: closed (10 Dec, attention-1210): the session holds what is attended (SessionAttention: the one machine,
      Attention, stepped by the clients' events, the rows alone); the terminal's picker tells it each row its cursor
      comes to (Menu.attend) and comes back to what it says, where the terminal had kept its own (Turn.focus, the row
      kept while a lens or the map was opened and put away); a row taken lets it go (commit, then answered). The
      Spectrum's lit row and the page's considered row are the rest of OR-7613
    When: M22-beta, Instruments

  @OR-8430 @P2 @requirement
  Scenario: The row a client lights is the attention the session holds
    Spec: test/set-out-origin.test.ts
    In: a life set out from Play
    Test: holds the row a client lights in the session, as the client tells it
    Sources: OR-7613's second client (the coordinator's round 25, 10 December)
    Status: closed (10 Dec, considering-1210): the page tells the engine each row the hand or the keys come to and the
      rows offered (a request of its own, attention: answered at once, nothing of the world or of what is reckoned ahead
      touched; SessionAttention.hosted), and draws the second look's line from what the session answers
      (Considering: only each row's words kept, by the screen they are said on); a row taken (perform) lets it go. No
      frame carries it, so no kept trace reads it. The Spectrum's lit row is the rest of OR-7613. Since 24 December the
      painted page tells none: it says nothing of the row a mouse rests on (DR-409)
    When: M22-beta, Instruments

  @OR-8431 @P2 @requirement
  Scenario: The Spectrum's lit row is the attention the session holds, a key drawn within its frame
    Spec: test/small/three-attentions.test.ts
    In: the clients' attention
    Test: is one state the session holds, the same events from each for the same walk
    Sources: OR-7613's third client (the coordinator's round 26, 10 December)
    Status: closed (10 Dec, lit-1210): the Spectrum lights a row at once, by its keys or the hand, and tells the session
      the row it comes to, never waiting on it (ZxAttention.lit); a screen drawn anew (a new offer, a lens put away, a
      page come back to) tells the session its rows and lights what the session says is attended, where it is shown and
      nothing has been lit since (ZxAttention.offered). Measured once in the browser (test/spectrum-browser's walk by
      the keys, through heavy.sh): a key's next row lit 1-7 ms after it, eight keys. The Spectrum's browser walks fail
      as they do on main (last night's Nightly, 48501573705: the same four), not by this
    When: M22-beta, Instruments

  @OR-7613 @P2 @requirement
  Scenario: The engine holds the attention every client draws
    Spec: test/small/three-attentions.test.ts
    In: the clients' attention
    Test: is one state the session holds, the same events from each for the same walk
    Sources: split from OR-7201 (gate 0 of the language track, 5 December)
    Status: closed (10 Dec, lit-1210): the session holds the attention (SessionAttention: the one machine, Attention,
      stepped by the clients' events) and every client draws it: the terminal's cursor (OR-8419), the page's
      considered row (OR-8430), the Spectrum's lit row (OR-8431). Its acceptance: the three clients given
      the same walk over the same rows (the terminal's picker, the page's Considering and the Spectrum's ZxAttention,
      the page and the Spectrum told through the engine as EngineHost answers them) send the same events, and their
      sessions hold the same attention after every step; a screen drawn anew, the Spectrum lights what its session
      says · before: open (5 Dec): the machine pure and shared, but only the painted page ran it
    When: filed 5 Dec

  @OR-7204 @P2 @requirement
  Scenario: A return or reconsider action from the engine's understanding of what the protagonist just did
    Wanted: A return or reconsider action from the engine's understanding of what the protagonist just did: the
      fourth foreground action may return: to the previous room, speak to that person again, back to the surrounding
      situation, buy back what was just sold at its price within a grace period, back outside, back to an instrument's
      overview, back to the previous creation step, or Gather your thoughts where nothing can be undone; returning,
      compensating, withdrawing, reconsidering and reversing kept distinct; an impossible return acknowledged, never
      offered falsely; never a place with no intelligible way on | the owner, 2 December
      (doc/design/direction-2026-12-02-grammar.md (archived: docs-prune-2026-12-28))
    Status: open (2 Dec)
    How: the engine keeps the protagonist's recent continuity and offers its return as an ordinary row
    When: the grammar of the interface, filed 2 Dec

  @OR-7270 @P2 @requirement
  Scenario: A row's commit speed as its expressive character, from the engine's one press hint
    Wanted: A row's commit speed as its expressive character: contested or ultraslow, and conditional; slow and
      deliberate (generally something economically valuable); quick; very fast; no wait, a single tap committing. The
      engine's press hint (src/presentation/press.ts, Press: a tap, a hold of Presses.ms, the long hold of
      Presses.long) is already the one source every client reads; these five are its kinds, said by the engine from
      what the act is, never chosen by a client | the owner, 2 December, relayed by the lead
    Status: open (2 Dec, rhythm-1202): the source is one already (Press, ChoiceList's press, the Spectrum's HOLD and
      fill); two of the five exist (a tap, a hold) and the long one for a life made
    How: Press grows its kinds (contested, deliberate, quick, very fast, tap) and the act's reckoning chooses among
      them (a check contested, a sale of worth); each client draws its fill by the engine's ms
    When: filed 2 Dec

  @OR-7454 @P2 @direction
  Scenario: The row and its cursor made joyful: legible on any painting, responsive, alive
    Wanted: The cursor is often too dim against the painting. Reconceive how a row and its cursor look and answer:
      legible on any painting; responsive, organic, fluid, liquid, crystal; a long press that imparts a prismatic
      shimmer; perhaps a triple tap that knocks on a door. The Atlas indicator carries different energies (a flame
      where something very powerful is met, a dragon). three.js is welcome where it adds juice and the speed targets
      leave the headroom: it is the interaction the player does most | the owner, 4 December
    Status: open (4 Dec)
    How: a direction; a prototype behind the lookbook first, its contact sheets and its cost per frame measured
      before it reaches the page

  Scenario: holds the four alone on the first page, no More…, the rest a lens away, alike in every client
    Spec: test/features/interface/four-controls.pin.test.ts
    In: Interface › The question's controls
    Test: holds the four alone on the first page, no More…, the rest a lens away, alike in every client

  Scenario: the way back no row of a page turned to, and never on the rail; the person lens on it
    Spec: test/small/way-back-on-the-compass.test.ts
    In: the way back and the person lens
    Test: the way back no row of a page turned to, and never on the rail; the person lens on it

  Scenario: is the way the company came into a site, on the first page
    Spec: test/small/way-back-on-the-compass.test.ts
    In: the way back and the person lens
    Test: is the way the company came into a site, on the first page

  @OR-7459 @P2 @direction
  Scenario: Yes and no as the question's controls
    Wanted: Yes (accept the act armed, or the positive answer) and no (put the armed act down, or the negative answer)
      carried by the question as controls beside see more and Back, never among the four acts; and the talk's, the
      trade's and the fight's see more and back moved from their rows to their questions' controls, one question at a
      time, each with its parity specs at zero (doc/design/four-controls.md (archived: docs-prune-2026-12-28)) | the
      owner's play, 4 December
    Status: open (4 Dec)
    When: M22-beta, Game

  @OR-7500 @P2 @defect
  Scenario: Body text on the parchment and in the books is set ragged right, to a reading measure
    Spec: test/small/page-look-1204.test.ts
    In: the page's look (OR-7500..7507)
    Test: justifies no text, on the page, in the books or the encyclopedia
    Status: closed (4 Dec, look-1204): no rule on the page, in the books or the encyclopedia justifies text (none did on
      main; the critique's rivers are held off by the spec), what is read on the parchment keeps its 45 to 75 character
      measure (test 2), and the folio's side margins are wider (--folio-x clamp(20px, 5vw, 72px))

  @OR-7501 @P2 @defect
  Scenario: Creation asks with the book's own rows and writes a name on a ledger line, no web form's controls
    Spec: test/small/page-look-1204.test.ts
    In: the page's look (OR-7500..7507)
    Test: asks nothing in creation by a native dropdown, and writes a name on a ledger line
    Status: closed (4 Dec, look-1204): creation has no select (its skill and standing were already the engine's
      choosing rows on main); the one written field, Or write your own, is a ruled ledger line in the told face, the
      row's ground given up for it, the browser's field kept for the keys, a reader and a phone's keyboard

  @OR-7502 @P2 @defect
  Scenario: A talk's leave and the folio's rows read as pressable, not as floating text
    Spec: test/small/page-look-1204.test.ts
    In: the page's look (OR-7500..7507)
    Test: gives the leave a mark on its edge as every row has, and the folio's rows a ground and an edge
    Status: closed (4 Dec, look-1204): Take your leave and Something else… carry a fine edge (since 31 Dec a mark, as every
      row of a talk does, OR-13765); every row on the folio
      (Options' Back to the game and Return to title among them) an ink ground and an edge, lit and pressed deeper in
      the paper's ink

  @OR-7503 @P2 @defect
  Scenario: The rail's marks and creation's stages are legible, and their active state plain
    Spec: test/small/page-look-1204.test.ts
    In: the page's look (OR-7500..7507)
    Test: draws the rail's glyphs at a stroke of 2
    Status: closed (4 Dec, look-1204): the rail's glyphs 24 px at a stroke of 2 and brighter; a lens on, a ring and a
      full-ink bar under it; creation's stage here ruled under its name and its tick larger; all neutral ink

  @OR-7504 @P3 @defect
  Scenario: The pack's things are drawn large and firm enough to read
    Spec: test/small/page-look-1204.test.ts
    In: the page's look (OR-7500..7507)
    Test: sets what is read on the parchment to a measure of 75 characters at most
    Status: closed (4 Dec, look-1204, by contact sheet hour/pack at 1280 and 390): plates 84 px (the folio's grid
      88 px, from 56), the drawing's contrast 1.22 from 1.04, a firmer frame. The spec named holds the page's look;
      the plate's size is the sheet's to show

  @OR-7505 @P3 @defect
  Scenario: The notes' group heads stand apart from their body
    Spec: test/small/page-look-1204.test.ts
    In: the page's look (OR-7500..7507)
    Test: sets what is read on the parchment to a measure of 75 characters at most
    Status: closed (4 Dec, look-1204, by contact sheet backstage/notes): a group's head at the subtitle's size and
      weight, sentence case, ruled under, neutral ink. The handbooks' own subheads were already distinct; no Rumours or
      Notions head exists on main, so the Notes groups are taken to be what the critique saw

  @OR-7506 @P2 @defect
  Scenario: The sign's rows and its entry stand on the night, not flat grey over the stars
    Spec: test/small/page-look-1204.test.ts
    In: the page's look (OR-7500..7507)
    Test: stands the sign's rows on the night, opaque, never a glow
    Status: closed (4 Dec, look-1204): a deep night ground, opaque, with a fine ivory edge; the entry the same; lit and
      chosen a lighter night

  @OR-7507 @P3 @defect
  Scenario: The encyclopedia's contents set its marks centred on their labels, its emblems large enough
    Spec: test/small/page-look-1204.test.ts
    In: the page's look (OR-7500..7507)
    Test: justifies no text, on the page, in the books or the encyclopedia
    Status: closed (4 Dec, look-1204, by contact sheets encyclopedia/contents and books/encyclopedia): a head's mark
      and label one inline-flex row, centred; the parts' emblems 64 px, the four cards' 88 px (56 on a phone), more
      room under them

  @OR-7935 @P1 @direction
  Scenario: The story told through the options, brief and sharp
    Wanted: The options carry the story: each very brief, very sharp, and dense with worldbuilding, so a row conveys
      useful information about the world | the owner, 7 December
    Status: open (7 Dec)
    When: M22-beta, Game

  @OR-7936 @P1 @requirement
  Scenario: An act that names its end goes all the way to it
    Wanted: "Sell an X to someone" takes the player straight to that person's trade page at the sale's confirm (a
      yes/no pair of rows), never to their talk page to find trade and the item again; no modals, save the
      encyclopedia's embeds | the owner, 7 December
    Status: open (7 Dec)
    When: M22-beta, Game

  Scenario: keeps the direction's rules over random sequences of events, rapid and interrupted, with an instrument and without
    Spec: test/features/interface/attention-lifecycle.pin.test.ts
    In: Interface › The lifecycle of attention and commitment
    Test: keeps the direction's rules over random sequences of events, rapid and interrupted, with an instrument and
      without

  Scenario: goes overview, attention, transition, focused inspection, sustained focus and deliberate return, and nothing else returns it
    Spec: test/features/interface/attention-lifecycle.pin.test.ts
    In: Interface › The lifecycle of attention and commitment
    Test: goes overview, attention, transition, focused inspection, sustained focus and deliberate return, and nothing
      else returns it

  Scenario: changes its mind mid-drift: the late arrival of the first focus is not the second's
    Spec: test/features/interface/attention-lifecycle.pin.test.ts
    In: Interface › The lifecycle of attention and commitment
    Test: changes its mind mid-drift: the late arrival of the first focus is not the second's

  Scenario: takes one commitment at a time, holds its consequence through a narration, and lets the player move on
    Spec: test/features/interface/attention-lifecycle.pin.test.ts
    In: Interface › The lifecycle of attention and commitment
    Test: takes one commitment at a time, holds its consequence through a narration, and lets the player move on

  Scenario: catches a page that undoes its own focus (the sky's old return after three seconds over no row)
    Spec: test/features/interface/attention-lifecycle.pin.test.ts
    In: Interface › The lifecycle of attention and commitment
    Test: catches a page that undoes its own focus (the sky's old return after three seconds over no row)

  @OR-8196 @P1 @requirement
  Scenario: The resting scene's rows free on the painting, the telling in a black square
    Spec: test/small/place-pane.test.ts
    In: the painted place at rest
    Test: is one pane on one ground, its painting undimmed
    Wanted: The place's head and the telling on solid ground, the panel no longer a box, the rows standing on the
      painting in their own space, each on a faint ground of its own at most. Acceptance: a contact sheet at 1280 and
      390 looked at, page by page, its contrast ratchet held | the owner, 11 December (asks/2026-12-11-resting-scene.md (archived: docs-decisions-2026-12-28))
    Status: closed (12 Dec, rest-1219): the head and the telling on solid ground, the panel no box, each row on a faint ground of its own; the contact sheets at 1280 and 390, 4 lines below AA → 0.
      Superseded (31 Dec, OR-13798, DR-631): the name, the telling and the rows stand in one pane on one solid ground, and
      the painting is free of all three; a row has no ground of its own until it is considered
    When: M22-beta, Game

  @OR-8197 @P1 @requirement
  Scenario: On a phone the rail on top with the game menu in it, the four rows pinned to the foot
    Spec: test/small/place-pane.test.ts
    In: the painted place at rest
    Test: stands its rows at the foot of the pane, inside the safe zone, what is told giving way before them
    Wanted: On a phone (390 by 844): the rail at the top of the page, the game menu (GAME) one of its marks rather than a hamburger of its own; the four rows pinned to the foot of the page inside the safe zone, the telling above them. Acceptance: a contact sheet at 390 looked at page by page, the safe-zone and contrast ratchets held, test/small four-rows guards green | the owner, 11 December (asks/2026-12-11-resting-scene.md (archived: docs-decisions-2026-12-28))
    Status: closed (12 Dec, rest-1219): the rail at the top of the safe zone under the game's mark, the four at the zone's foot; the contact sheets at 390 and 820, 0 lines below AA. The game's mark joined into the rail as one control is the engine's, with OR-8198's rail.
      Its rail is behind the game's mark since 31 Dec (OR-13798); the four are at the zone's foot still
    When: M22-beta, Game

  @OR-8198 @P1 @requirement
  Scenario: Back and Yourself out of the four: a way back on the compass, the person lens from the start
    Spec: test/small/way-back-on-the-compass.test.ts
    In: the way back and the person lens
    Test: the way back no row of a page turned to, and never on the rail; the person lens on it
    Wanted: Back becomes an icon on the place's way back (a nav path), found from the compass; Yourself becomes the person lens again, given from the beginning. Both made in the engine's question (the frame controls of four-1215), every client alike. Acceptance: the four rows hold only the place's own acts at every size; a fragment proves the way back is offered on the compass and the person lens at the first page | the owner, 11 December (asks/2026-12-11-resting-scene.md (archived: docs-decisions-2026-12-28))
    Status: closed (12 Dec, back-1219, landed in batch5): the way back an icon beside the compass (place:back; a site's way in, place:came), the person lens (place:self) from the first page holding the company's own acts; neither among the four, on every client; its first half taken back by OR-8724 (19 Dec: the owner, 18 December, "There should be no 'back' icon in the rail"): the way back the last of the rows again, the person lens kept, by a glyph of its own

  @OR-8296 @P1 @requirement
  Scenario: The rail as one list: lenses in the fold, the diamond back, one highlight
    Spec: test/small/rail-marks.test.ts
    In: the rail as one list
    Test: lists the lenses, the person lens among them, then the tools, and gathers them; never the way back
    Wanted: The rail drawn from the engine's one list (each mark a lens, a tool or a way, on or lit), the way back and
      the person lens in it; the person lens (the inner sense) one of the lenses; the diamond whenever two lenses or
      more are offered; a mark on shown by its lit ground alone, the underline gone; no ground behind a mark not on.
      Acceptance: the geometry census at zero on the rail, a contact sheet at 1280, 820 and 390 looked at | the owner,
      12 December (asks/2026-12-12-rail-and-composition.md (archived: docs-decisions-2026-12-28);
      doc/design/frame-leverage-2026-12-12.md (archived: docs-prune-2026-12-28))
    Status: closed (13 Dec, frame-1223 and frame-1224): the rail drawn from the engine's one list (RailMarks: each mark a way, a lens or a tool, on or lit by its leaves), the way back and the person lens in it, every mark drawn by one component (SceneRail.Drawn), the terminal's keys and the runner's turn listing the same marks; the person lens one of the lenses, in the fold; the diamond whenever two lenses or more are offered (RailMarks.gathered; test/small/folded-rail); a mark on shown by its lit ground alone, the underline bar gone; no ground behind a mark not on (the hover's and the keys' ground gone, the keys' focus a ring). Acceptance: the geometry census at zero on the rail (the whole run of 13 December at 1280, 820 and 390: no breach names the rail, the making's edge clear of its column and the unfolded strip under the rail upright), the contact sheets at 1280, 820 and 390 looked at page by page. The Spectrum's diamond still read by Rail.drawn is OR-8302.
      The person lens and the book left it for the party's aside on 28 December (DR-382, OR-8668); the person lens is
      among the lenses again since that evening, the aside holding no row of play (DR-389, OR-9217)
    When: M22-beta, Game

  @OR-8297 @P1 @requirement
  Scenario: The frame's geometry census: no two slots overlap, no text under a slot, every slot in the zone
    Spec: test/small/sheet-geometry.test.ts
    In: the frame's geometry census
    Test: names a line of the narrative under the title block, once for the pair however many lines
    Wanted: On every page of the contact sheets at 1280, 820 and 390, the frame's slots measured as boxes; an overlap,
      text under another slot or a slot outside the safe zone a breach named by page and size; held to a ratchet that
      only falls, at zero once reached. Acceptance: the census run in the contact sheets' workflow, its first reading
      recorded, its breaches each a row or mended | the owner, 12 December (asks/2026-12-12-rail-and-composition.md (archived: docs-decisions-2026-12-28);
      doc/design/frame-leverage-2026-12-12.md (archived: docs-prune-2026-12-28))
    Status: closed (13 Dec, frame-1223 and frame-1224): the census in the contact sheets' run (scripts/contact-sheet-geometry.ts, so in the contact-sheets workflow): every page and size, the slots (data-slot and the place's title block) measured as boxes by their pieces, a breach named by page and size in the sheet's index and geometry.json: a line under or over another slot or two lines of one slot over each other (a line in no slot measured too), an overlap, a touch outside the safe zone; held by its ratchet (ratchets.json geometry.1280x800,820x1180,390x844, only falling). Its first reading 53 (38 the making's stages above the zone, 6 its edge over the column, the fight's last row past the zone, the sky over the sign's rows, the card's spread); its breaches mended in the frame (one --page-top, the making's column above its edge, the spread inside the zone, the fight's hand ending at the zone's foot, the ending one column upright) to 1, that one a row: OR-8300 (the conversation on a phone scrolled under the game's mark); and the rows the mends left, OR-8306
    When: M22-beta, Game

  @OR-8298 @P2 @requirement
  Scenario: One page template: page-specific placements counted and falling
    Wanted: The CSS rules that place a frame slot by a page's own class or a size counted (rest.css alone over 650 lines
      of overrides); a ratchet that only falls as pages move onto PageFrame's one grid, placed by the frame from the
      engine's hints. Acceptance: the count recorded and held, the resting scene and the character page the first moved
      | the owner, 12 December (asks/2026-12-12-rail-and-composition.md (archived: docs-decisions-2026-12-28);
      doc/design/frame-leverage-2026-12-12.md (archived: docs-prune-2026-12-28))
    Status: open (12 Dec)
    When: M22-beta, Game

  @OR-8299 @P1 @requirement
  Scenario: The Atlas's honesty census: every mark a row carries kept by pressing it
    Spec: test/small/atlas-honesty.test.ts
    In: the Atlas's honesty census
    Test: holds its count of breaches to only fall, and a run of some routes to no more than all may have
    Wanted: Over the golden walk and the cold-play routes, each Atlas mark on a row with its witness and whether
      pressing it keeps its promise (knowledge learnt, a way opened, a thing given, danger met) in its turn or the act
      it leads to; a mark unkept a breach by colour and place; held at zero. Acceptance: the census's first reading, its
      breaches filed as defects | the owner, 12 December (asks/2026-12-12-rail-and-composition.md (archived: docs-decisions-2026-12-28);
      doc/design/frame-leverage-2026-12-12.md (archived: docs-prune-2026-12-28))
    Status: closed (13 Dec, frame-1224): the census (scripts/atlas-honesty.ts) over the golden walk and the seven cold plays' routes: each Atlas mark a row carries (an aspect in its colour, or someone who might join) with its witness (Attest: every one witnessed) and whether pressing it keeps its promise (RunnerFidelity, the act done in a copy of the world: knowledge learnt, a way opened, a thing given, danger met); a mark unkept a breach by colour and place, a roll's promise told apart; held by its ratchet (atlas-honesty.all, only falling, at zero once reached). Its first reading: 1,142 marks over 449 turns, 10 breaches, filed as defects: OR-8303 (the reeve's talk green, nine), OR-8304 (the starstone seam violet, one); and the 60 unkept promises of rows with no colour, told apart, OR-8305
    When: M22-beta, Game

  @OR-8366 @P0 @requirement
  Scenario: The held row's fill is the row's own ground under a moving edge, never a rounded cap crossing it
    Spec: test/hold-fill-browser.test.ts
    Test: fills a held row while it is down; lifted early it reads, held it takes; a row not held is taken at a tap
    Status: closed (12 Dec): the fill a full-size layer in the row's shape masked to the hold's progress (--fill) with a feathered leading edge (row.css), chosen at 390 mid-hold against a flat clip and a fainter ground; the experiment goes on (OR-8367)

  @OR-8367 @P0 @requirement
  Scenario: Nothing drawn as a menu row stands anywhere but the four or the rail, by a census that only falls
    Wanted: The four axiom made structural: every element drawn as a choice row (.choice-row, a held press, or anything styled like one) is inside the menu's four or the rail; any other is a breach counted on the contact sheets at every size (the geometry census's own walk) and held to zero. First breach to mend: "Be born to this" under the standing's selection (a confirming row beside the four; a hold on the standing's own row takes it). And the held row's look explored further: its fill, its arming, its commit, each tried on the sheets. A selectable thing that is itself pressed (a calling's emblem with its own small progress) is allowed only where it is the same act as choosing it by its row among the four, and never drawn to look like a menu row (the owner's second note of the night) | the owner's playtest, 12 December, night (asks/2026-12-12-playtest-night.md (archived: docs-decisions-2026-12-28))
    Note: 13 Dec: the first breach mended: the row that took what was read (TakeRow: "Be born to this" and its like at
      an entry's foot, in the book, on the callings' step) is gone; a held choice is taken on itself by a hold or a second
      press (ReadTwice, test/small/read-twice.test.ts), the action census's allowance for it removed. The book's "Back to the
      cards" then drawn in the book's own quiet word, as its leaves are (creation.css), no longer in the row's look. Next:
      the census of row-looking things outside the four held to zero on the contact sheets
    Spec: test/small/sheet-geometry.test.ts
    In: the frame's geometry census
    Test: names a thing drawn as a menu row anywhere but the menu or the rail
    Status: closed (13 Dec): the geometry census names a breach of kind row for anything drawn as a menu row
      (.choice-row) outside the menu or the rail, held by the contact sheet's geometry ratchet; it found the book's
      way back to the cards (a row in the header) and the sky's All twelve (a row on the background), now the book's
      own leaf and the making's worded edge mark; "Be born to this" gone with TakeRow (12 Dec). The full contact sheet
      at 1280 and 390: no row breach, the kept one breach unchanged
    When: M22-beta, Game

  @OR-8375 @P1 @requirement
  Scenario: No browser tooltip on a menu row; a second look is our own drawing or nothing
    Wanted: No title attribute (a browser's hover text) inside the menu or the rail: a row's second look (why it bears its colour, RowDepth.look) drawn by the page's own means where it is drawn at all (an encyclopedia card on hover is welcome; a minor modal is not), never the browser's; a lint over the page's components and a census on the contact sheets. Acceptance: no [title] under [data-menu] or the rail on any sheet | the owner's playtest, 12 December, night, second (asks/2026-12-12-playtest-night-2.md (archived: docs-decisions-2026-12-28))
    Spec: test/small/row-depths.test.ts
    In: the engine's question
    Test: is drawn by the page with its title and why on a second look
    Status: closed (13 Dec): a row's second look said by the page's own look line (SecondLook, data-look-line) and, for a
      reader that reads aloud, as the label's aria-description; never a title on a row (the browser's hover text); the
      label's aria-description; since 24 December the page draws a look only where a finger opened it (DR-409)
    When: M22-beta, Game

  @OR-8379 @P2 @defect
  Scenario: The fight's rows held still, measured on a fight that grinds again
    Wanted: test/fight-rows-hold-browser (nightly) starts its fight by lighting a candle from SheetTurn's save, and a warrior made since carries none: it reaches no fight on main. Falling on the banshees in the dark (the turn walk's fallback) loses before the grind the spec reads, so the save itself needs a light again (or a fight chosen that grinds), never the claim weakened. Acceptance: the spec green in the nightly at 1280 and 390 | the lead, 13 December (the frame builder's note of round 3)
    Spec: test/fight-rows-hold-browser.test.ts
    In: the fight's rows hold still
    Test: at 1280x800, from an act to whom to the fight's turn
    Status: closed (r5, Nightly 50756729877, job 156626037062). Both the desktop and phone reached the turn
      from the candle in the saved fight and held the positions of the rows.
    When: M22-beta, Instruments

  @OR-8400 @P1 @defect
  Scenario: One light lit tells once, and lights one thing
    Wanted: In the screen census (scripts/quality/screen-census.ts), every first hour's first dark (warrior 8, mage 8, monk 8, thief 9 at region__s1_ud) shows one press, "Odo: light your torch" (or candle), telling two lights on one screen: "Odo lights your torch." and "Odo lights a torch.", both light_item's own result line. Either one act lights two of the carrier's lights (a torch burnt for nothing) or the one act is told twice; each such screen is crowded (17 clauses) and the quality gate's words, crowded screens and sentences of no sense all read it. Acceptance: one press, one light lit and one line, in a fragment; the four screens no longer crowded | the lead, 13 December (the quality gate out of band: words 1021 > 978, crowded 20 > 15, unsensed 279 > 217)
    Note: 13 Dec, corrected: not the act's Result (removed, with the parse store off: KYRIE_PARSE_STORE=0, both lines
      still told) and not a talk echo (Words.echo is talk's alone). The order on the screen is a light, the ledge's
      description, a second light, more description: two events in one move, likely the light and then the walk going
      on (a continuance) into a second dark where another light is lit, or the light's condition (torchlit's begins,
      "{target} lights a torch.") told for an event of its own. To find first: the move's events in order
      (campaign.history between the two screens), before any mend
    Spec: test/small/told-once-light.test.ts
    In: a line said again in other articles
    Test: is told once, the first kept, and a fight's blows and different lines stay
    Status: closed (13 Dec): one event, two tellings (light_item's Result "{carrier} lights {dose}." and torchlit's
      begins "{target} lights a torch."); neither can go alone (without the Result the inventory change is said, without
      the begins "gains torchlit for 1h"), so Narration.once tells a line said again in other articles once. The
      screen census's first darks tell one light; first-hour words 1021 to 1013
    When: M22-beta, Game

  @OR-8401 @P1 @defect
  Scenario: The runner leads what the page leads toward the aim
    Wanted: In the oubliette (a generated world, a warrior), the runner's account led nothing on three turns where the glance's continuance named the aim's way on and it was offered: Aled to cut loose from the wheel-shaft (gilded), the race rats and Captain Morrow (steps). RunnerLed read only the lead's next step and the gilt acts, never the continuance, so a gold-follower pressed the first row. Acceptance: the continuance's witness is led where the page leads it (the four, a way out put last), never from the rest; a frontier leads nothing | the lead, 13 December (the runner's led gap in the opening)
    Spec: test/small/led-way-out-last.test.ts
    In: the aim's way on
    Test: is led first, among the four
    Status: closed (13 Dec): RunnerLed leads the continuance's witness first (RunnerLed.glanced reads the glance once);
      the oubliette's walk is led on every turn the page leads, the road to Fendrel's (no continuance) still unled
    When: M22-beta, Instruments

  @OR-8420 @P0 @defect
  Scenario: Nothing told draws no box
    Wanted: A resting scene with no narration drew the told column's black ground and padding with nothing in it, an empty box where words would go. Acceptance: with nothing told, the column has no ground and no padding, and the rows stand where it would have been; seen at 1280 | the owner's playtest, 13 December, morning (asks/2026-12-13-playtest-morning.md (archived: docs-decisions-2026-12-28))
    Spec: test/small/glyph-and-told-ground.test.ts
    In: what is drawn only where there is something
    Test: nothing told draws no ground: the pane is the one ground of the place's words
    Status: closed (13 Dec): the told column's ground and padding only where it holds words (rest.css, :has); seen in
      the built page at 1280, the oubliette's first page with its telling emptied: no box, the rows beside the head
    When: M22-beta, Game

  @OR-8421 @P0 @defect
  Scenario: No square behind the rail's glyphs
    Wanted: The row's diamond (.act::before, a small rotated square) was drawn for every act, and a glyph (a rail mark, a likeness, a way tile, the fight's reticle, an entrance) is an act too: a little square stood behind the rail's glyphs, some glyphs having hidden it one by one. Acceptance: no glyph draws the row's diamond; the rail looked at | the owner's playtest, 13 December, morning (asks/2026-12-13-playtest-morning.md (archived: docs-decisions-2026-12-28))
    Spec: test/small/glyph-and-told-ground.test.ts
    In: what is drawn only where there is something
    Test: a glyph draws no row diamond
    Status: closed (13 Dec): .act.act-glyph::before none (reader.css), once for every glyph; the rail's person mark's
      ::before computed none in the built page
    When: M22-beta, Game

  @OR-8423 @P1 @defect
  Scenario: The diamond absorbs the lenses
    Wanted: The engine unfolded the rail's lenses after act I and whenever the diamond was lit (OR-1880's rule of 27 November), so the diamond never held what its colours showed: the lenses stood beside it with pips of their own, against the ruling of 26 November (OR-1084: the folded lenses' diamond filled with their colours, in place of pips). Acceptance: the lenses folded into the diamond whatever the act and however lit, the diamond filled with what they hold, the player unfolding them at it; seen at 1280 and 390 | the owner's playtest, 13 December, morning (asks/2026-12-13-playtest-morning.md (archived: docs-decisions-2026-12-28))
    Spec: test/small/folded-rail.test.ts
    In: the rail
    Test: is lit by what the folded lenses hold, and keeps them folded while it is
    Status: closed (13 Dec): Rail.unfolded is never the engine's own (Surfaces.rail); the rail walk at 1280 and 390:
      the landing at Lowmouth's lenses folded, the diamond filled with the knowledge blue the look lens holds
    When: M22-beta, Game

  @OR-11097
  Scenario: Who told of a question, and that it was asked, is its aside: whole beside its words, or not said
    Spec: test/small/row-words-whole.test.ts
    In: a row's words
    Test: leave who told of a question, and that it was asked, to its aside

  @OR-8558 @P1 @defect
  Scenario: A row's title is one line, on every client
    Spec: test/small/row-words-whole.test.ts
    In: a row's words
    Test: hold one line, the row one height at every width (OR-8558, OR-8485)
    Status: closed (r5). RowDepth.line supplies the shorter intent where the title would wrap.
      The warrior's walk in CI 50782725253, shard 7, fits the phone, desktop, terminal and Spectrum.
      Reviewed both widths of sheet 50781724097, 104 captures with no wrap breaches. A clipped
      restart label found by eye is fixed and rechecked on sheet 50783649287 (OR-10342).
    When: M22-beta, Game

  Scenario: is the engine's: its intent on a phone, its title where there is room, else its intent
    Spec: test/small/row-line.test.ts
    In: a row's title on one line
    Test: is the engine's: its intent on a phone, its title where there is room, else its intent

  Scenario: is brought within a phone's line from a lens's long acts by their own words (the golden walk's seven)
    Spec: test/small/row-line.test.ts
    In: a row's title on one line
    Test: is brought within a phone's line from a lens's long acts by their own words (the golden walk's seven)

  Scenario: is carried by a lens's every act, as by the four
    Spec: test/small/row-line.test.ts
    In: a row's title on one line
    Test: is carried by a lens's every act, as by the four

  Scenario: is measured against each client's line, from its own style and grid
    Spec: test/small/row-line.test.ts
    In: a row's title on one line
    Test: is measured against each client's line, from its own style and grid

  @OR-10330 @P1 @defect
  Scenario: A row's title is one line on the Spectrum on a phone
    Spec: test/label-length-walk.test.ts
    In: a row's title on the warrior's walk
    Test: holds one line on every client
    Status: closed (r5). The phone menu uses the paper through the side insets. At 390x844 and DPR 3
      the default Spectrum line holds 34 characters. CI 50782725253 shard 7 holds spectrum390 at
      zero over, down from 17. Sheet 50785649237 checks an actual 34-character attack title after
      the font loads (362.31 px in 364.34 px). OR-10343 and OR-10345 track the safe area and Larger text separately.
    When: M22-beta, Game

  @OR-8485 @P1 @defect
  Scenario: Every row is one height, its inside composed
    Spec: test/small/sheet-geometry.test.ts
    In: the frame's geometry census
    Test: names a row's words on two lines, and rows of one list of unequal height, a quiet control apart
    Status: closed (r5). Reviewed all 104 captures of sheet 50781724097 at 1280x800 and 390x844.
      The keys, marks and asides sit beside the words in the creation menus, place, lenses,
      conversation and fight. No row grew to fit an aside. The geometry census found no unequal
      heights. test/small/row-words-whole also holds the single-line composition.
    When: M22-beta, Game

  @OR-8486 @P1 @requirement
  Scenario: No solid rounded right border on a row
    Wanted: The solid rounded right-border effect on a row removed, and any hint of it, for now. Acceptance: no row in any state draws a right border, a rounded right edge or a shade standing for one; the colour grammar's spec holds it | the owner's playtest, 13 December, evening (asks/2026-12-13-playtest-evening.md (archived: docs-decisions-2026-12-28))
    Status: open (13 Dec)
    When: M22-beta, Game

  @OR-8487 @P2 @requirement
  Scenario: A row is spare: few rows carry a subtitle
    Wanted: What is inside a row is spare; few rows carry a subtitle. Acceptance: a census of the subtitles the golden walk's menus draw, held by a ratchet that only falls | the owner's playtest, 13 December, evening (asks/2026-12-13-playtest-evening.md (archived: docs-decisions-2026-12-28))
    Status: open (13 Dec)
    When: M22-beta, Game

  @OR-8488 @P2 @direction
  Scenario: Pressing a row is satisfying, and an unlocking is felt
    Wanted: Juice for pressing a row, done so many times that it must reward in itself, and an unlocking most of all: a long press that shudders, prismatic glass where the indicator is a gradient of several colours (OR-125), and kinds of press conceived for kinds of act: a heavy pull, a complex mechanism investigated, a huge door knocked on, a press contested against an opponent or a crowd, a triple press to rap on a door or cast knock. The engine names the kind of press as a render hint; the page plays it | the owner's playtest, 13 December, evening (asks/2026-12-13-playtest-evening.md (archived: docs-decisions-2026-12-28))
    Status: open (13 Dec; with OR-125)
    When: M22-beta, Game

  @OR-8579 @P1 @direction
  Scenario: Game feel on the route: an act committed, its consequence felt
    Wanted: "What do you think would broadly help things feel more like a game than a webapp?" The first hour's own
      acts made to feel like moves, not clicks, in this order: a row's commit speed its character and the press
      satisfying (OR-7270, OR-8488, OR-7454); every consequence told (the semantic spine, OR-8131); a sound for gain and
      loss driven by the typed consequences, so it never says what did not happen (OR-8142); a fight with energy
      (OR-7942, with OR-8129); then the world before the interface (OR-8556, OR-8374, OR-3178) and the chrome cut (the
      Options page, the scrolling note, the body plan by drag and drop) | the owner, 14 December
      (asks/2026-12-14-game-feel.md (archived: docs-decisions-2026-12-28))
    Status: open (14 Dec)
    How: on the reference route alone, no new surface (the external review's hold): the commit and press slice first
      on the menu rows, held by the press hint's spec and a contact sheet; the sound of gain and loss after the spine
    When: M22-beta, Game

  Scenario: A thing that holds one act is that act, on whichever page of the place or of a lens it stands (OR-8049)
    Spec: test/small/one-act-one-press.test.ts
    In: a thing that holds one act
    Test: is that act on a later page, after things of more acts

  Scenario: The one act of a thing, pressed, is done, and the place is back
    Spec: test/small/one-act-one-press.test.ts
    In: a thing that holds one act
    Test: is said in its own words, and pressed once is done, the place back

  Scenario: A thing that is its one act says what it is done to, after its name where the act's words do not (OR-8049)
    Spec: test/small/one-act-one-press.test.ts
    In: a thing that holds one act
    Test: says what it is done to in every row of it, where its act names nothing

  Scenario: On a phone the thing keeps the shortest of its names that leaves its act room
    Spec: test/small/one-act-one-press.test.ts
    In: a thing that holds one act
    Test: keeps its name on a phone, by fewer of its words, where the act goes with them

  @OR-8542 @P1 @defect
  Scenario: Scattered coins are gathered in one act, in the scene
    Spec: test/small/coins-gathered-at-once.test.ts
    In: scattered coins
    Test: are gathered in one act at the place, how much told by it
    Wanted: Collecting scattered coins is not a single action, and their taking goes to the item focus page, which is forbidden since it is not the resting scene. Acceptance: a heap or a scatter of coins gathered by one act from the scene's menu, its count told; no focus page for it | the owner, 13 December, night (asks/2026-12-13-coins-rest-combat-options.md (archived: docs-decisions-2026-12-28))
    Status: closed (21 Dec, defects13-coins-1221, with OR-8133): nothing more to see in the coins by looking closely (data/generation/deep/rooms.kyrt), so their one act is the place's row, no focus page; how much told at once ("Nine coin, all told, …"). test/small/coins-gathered-at-once fails before and passes after
    When: M22-beta, Game

  Scenario: One lens on at a time, the rail as the engine lists it saying which (OR-9216)
    Spec: test/small/one-lens-on.test.ts
    In: one lens on at a time
    Test: draws one mark pressed on the page, whichever is open

  Scenario: The check of a lens knows the aim's step by the act its look leads to (OR-12930)
    Spec: test/small/lens-kept.test.ts
    In: a lens opened
    Test: reaches a grave step of the aim's by the act its look leads to
    Status: closed (28 Dec, gate-1228). On talirawe the aim's step was a look at the river rail that leads to cutting the
      three down from it. The things lens drew that act itself, in gold, and the check had asked for the look

  Scenario: The diamond takes the colours of the pips of the lenses it folds (OR-9215)
    Spec: test/small/diamond-takes-pips.test.ts
    In: the diamond
    Test: is filled with the pips of the lenses it folds, on the page as the engine says

  @OR-8545 @P0 @defect
  Scenario: Menu rows are the frame's alone: no quasi-rows on the character sheet
    Wanted: The character sheet draws quasi-menu rows of its own. Menu rows are on every page, embedded by the page's frame; there are no other interactive items, and they are never hidden by a fold or a scroll (as a component: an absurd number of options may scroll within it). Acceptance: no interactive element outside the frame's menu on any page, held by a contact-sheet census and the design-system check (OR-8547) | the owner, 13 December, night (asks/2026-12-13-coins-rest-combat-options.md (archived: docs-decisions-2026-12-28))
    Spec: test/small/sheet-menu.test.ts
    In: the sheet's menu
    Test: is drawn beside a sheet with nothing on it to press, and its way back never scrolled away
    Status: closed (28 Dec, defects-1228): the character's page, the notes and the log are read, and what is done
      from them is the engine's own menu (SheetMenu), drawn by the frame beside them and always in view: four rows a
      page at most with its way back the last, a longer list hinted as one and scrolled in its own room, the company
      by their faces its rail. No interactive element stands outside the frame's menu and its named places on any
      page: the contact sheets' census (their stray breach, by test/support/pressable.ts, which names each other
      thing that may be pressed and why) found none on the pages walked at 1280 and 390, and
      test/small/page-controls holds the same of the page's source · before: open (13 Dec)
    How: a census of interactive elements outside the frame's menu (scripts/contact-sheet-geometry.ts' row breach, widened); the sheet's own controls made the frame's rows
    When: M22-beta, Game

  @OR-8547 @P1 @defect
  Scenario: No icon in a menu row's label; a pre-production build fails on one
    Wanted: Icons are mixed into the labels of menu rows, which the design system forbids. Acceptance: a label holding a glyph or an icon is refused by the engine's row check, and in a pre-production build (a query flag the browser walk sets) the page throws, so that one quick browser walk meets it and fails | the owner, 13 December, night (asks/2026-12-13-coins-rest-combat-options.md (archived: docs-decisions-2026-12-28))
    Spec: test/small/row-contract.test.ts
    In: the one row is made with its indicator and no sign of its own in its words
    Test: refuses a sign among the letters, in the engine's check and the page's, and every browser walk is strict
    Status: closed (28 Dec, defects-1228): a label holding a glyph or an icon is refused by the engine's row check
      (Worded.signed: a page's rows before play, and a frame's in test/frame-words); every row's emblem or figure is
      drawn beside its words, right of them, where it had stood in the label (ChoiceRow.Parts); and a build walked
      before it ships throws at the first such row, by the query flag every browser walk now sets (?strict:
      MonoBrowser.dressed, the contact sheets' too) · before: open (13 Dec)
    How: the label rule in the engine's rows (every selectable row has an intelligible label), and a strict mode for the page the walks turn on
    When: M22-beta, Game

  @OR-8546 @P1 @defect
  Scenario: The Options page rethought whole
    Wanted: The Options page is miserable on mono, worse on the Spectrum: it does not work and is deeply unpleasant. Acceptance: an engine page with no more than four promoted rows, its settings said plainly, seen on mono at 1280 and 390 and on the Spectrum, the owner's verdict asked | the owner, 13 December, night (asks/2026-12-13-coins-rest-combat-options.md (archived: docs-decisions-2026-12-28))
    Spec: test/small/options-rows.test.ts
    In: the options page
    Test: is four rows at most on every page of it, in both dresses, each setting said as it is now on the settings' own
    Status: closed (28 Dec, defects-1228): test/small/options-rows. Options is a page of the engine's, four rows at
      most on each of its pages, Back the last of them; its first page says each setting as it is now, and the page,
      the dice and saves are a page each, opened from the party's aside (DR-382; since 25 December the settings are a page of
      their own, and the first page has the crystal ball and Save and quit: OR-11377). Looked at on contact sheets at 1280 and 390 on mono and on the
      Spectrum; the owner's verdict is asked in the hand-over, and no row waits on it (AGENTS.md: no gate waits on a
      human) · before: open (13 Dec)
    How: a design pass with contact sheets before and after; Options as an engine page (Every screen is an engine page)
    When: M22-beta, Game

  @OR-8548 @P1 @defect
  Scenario: The Spectrum shows all its options at once, under one line or none
    Wanted: On the Spectrum, Options needs every option seen at once; its header takes two rows (one is enough, none better); the menu is fixed hard to the bottom (it would float a little above it); and far more than four menu rows are shown, against the basic principle. Acceptance: no Spectrum page over four promoted rows; Options one list on one screen; a one-line header or none | the owner, 13 December, night (asks/2026-12-13-coins-rest-combat-options.md (archived: docs-decisions-2026-12-28))
    Spec: test/small/options-rows.test.ts
    In: the options page
    Test: is one list on one of the Spectrum's screens, under its name alone, its menu a cell over the foot
    Status: closed (28 Dec, defects-1228): test/small/options-rows. No Spectrum page draws over four rows, More… and
      Back counted; its Options is one list on one screen, every option of the page seen at once; its header is one
      line, its name, or none, and the bright band above it goes where there is nothing to say; the menu stands a
      cell over the foot · before: open (13 Dec)
    How: the Spectrum's frame (ZxFrame) and its Options page; the four-row census extended to the Spectrum's frames
    When: M22-beta, Game

  @OR-8549 @P2 @defect
  Scenario: "Westernesse" is not said on every page
    Wanted: The setting's name is said everywhere and on every page. Acceptance: the product's identity small and once (the title's hard right, AGENTS.md), never a page's header | the owner, 13 December, night (asks/2026-12-13-coins-rest-combat-options.md (archived: docs-decisions-2026-12-28))
    Status: open (13 Dec)
    How: a census of the name on the frames of the golden walk
    When: M22-beta, Game

  @OR-8550 @P1 @defect
  Scenario: The way back says where it goes, and stands last
    Wanted: "The way back" is ambiguous and can lead in a circle. Acceptance: its label names where it takes the company; it never leads to where the company just came from in a loop; it stands last of the four | the owner, 13 December, night (asks/2026-12-13-way-back-gold-encyclopedia.md (archived: docs-decisions-2026-12-28))
    Spec: test/small/way-back-goes-on-back.test.ts
    In: the way back
    Test: goes on back when it is followed again, and never into the room just left
    When: M22-beta, Game

  @OR-8551 @P1 @defect
  Scenario: Gold leads somewhere, never in circles
    Wanted: Gold led the owner back to the shrine of Danu with nothing there, then elsewhere; and back and forth between the barrow and the standing stones three times (tazegoze, a warrior of origin map, day 2). Acceptance: a gold-follower on that life reaches what the gold promised, never the same two places three times; an aim whose gold has nowhere to lead says so | the owner, 13 December, night (asks/2026-12-13-way-back-gold-encyclopedia.md (archived: docs-decisions-2026-12-28))
    Spec: test/gold-rounds-c.test.ts
    In: the gold on tazegoze, a cleric of the map
    Test: leads between no two places over and over, and says so where it has nowhere to lead
    When: M22-beta, Game

  @OR-8553 @P1 @requirement
  Scenario: The crystal ball says what a long session needs
    Wanted: Some acts took a really long time (one of 11.2 s in 214 decisions, median 218 ms), and the crystal ball said neither which nor why. Acceptance: it names the slowest acts with their parts (engine, screen, telling, page, the crossing), the decisions' median by stretch of the session (the trend), and the worker's heap | the owner, 13 December, night (asks/2026-12-13-way-back-gold-encyclopedia.md (archived: docs-decisions-2026-12-28))
    Status: open (13 Dec)
    How: the oracle's report (Oracle) and the page's timings (Timings), each act kept with its id
    When: M22-beta, Game

  @OR-8623 @P2 @requirement
  Scenario: A lens says what it is, in words, by the rail
    Wanted: The lens under the hand or the keys named in a word or two, set against the rail on its own side, small and
      neutral, never over text; the rail's one place for a short message | the owner, 15 December (asks/2026-12-15-tethys-company-rail.md (archived: docs-decisions-2026-12-28))
    Status: open (15 Dec)
    When: M22-beta, Game

  @OR-8625 @P2 @direction
  Scenario: A caster's lens is Magic: every spell, ranked by what it would do here
    Wanted: In place of a Yourself lens worn with magic's emblem, a Magic lens holding the caster's every spell, purple
      ranked higher, and each spell's outcome on each possible target simulated in the scene and ranked by it | the owner, 15 December (asks/2026-12-15-tethys-company-rail.md (archived: docs-decisions-2026-12-28))
    Status: open (15 Dec)
    When: M22-beta, Game

  @OR-8629 @P1 @requirement
  Scenario: Every lens out from the start, folded to a quiet diamond
    Wanted: A lens audit (is there one for people?): every lens there is offered from the first page, none gated by
      level or find; the rail folded to its diamond, mostly transparent, unfolding into the whole rail when wanted and
      folding again when not, so the page stays quiet. Holds OR-8626 back for now: the owner needs the lenses in play
      to test them and to think with | the owner, 15 December (asks/2026-12-15-tethys-company-rail.md (archived: docs-decisions-2026-12-28))
    Status: open (15 Dec; 19 Dec, lenses-1219: every lens out from the start (Surfaces.rail no longer reads a lens
      earned), folded behind the diamond, which stands wherever two lenses or more are offered (OR-8296); the glance
      worked out every lens's rows already, so nothing more is computed; the perk that gave a lens early (keen_eyed)
      now changes nothing on the rail and wants an effect of its own; the specs that held the old reading rewritten:
      folded-rail, character-within-reach, one-menu-census's rail breach. Closes on the contact sheets at 1280 and 390
      and the census)
    When: M22-beta, Game

  @OR-8632 @P2 @direction
  Scenario: A focus is no separate kind of path in the engine
    Wanted: Looking closely at a thing stays an act the engine can draw, but nothing a player needs is reached only
      through a focus: an act on a thing is offered where the thing is, as any act is, and a focus is one more view of
      the same rows | the owner, 15 December (asks/2026-12-15-tethys-company-rail.md (archived: docs-decisions-2026-12-28))
    Status: open (15 Dec)
    When: M22-beta, Instruments

  @OR-8634 @P2 @direction
  Scenario: Menus as a tree where a list would be long
    Wanted: A fight's acts grouped as a tree (Magic › Abjuration › …), each level at most four (menu-items.md rules 8
      and 9), and the same principle wherever a list would otherwise be long | the owner, 15 December (asks/2026-12-15-tethys-company-rail.md (archived: docs-decisions-2026-12-28))
    Status: open (15 Dec)
    When: M22-beta, Game

  @OR-8650 @P1 @requirement
  Scenario: Heal, rest and sleep shown beside the rows that offer them
    Wanted: "we do need heal/rest icons (when relevant to your party); maybe even a campfire for places to sleep. This
      has proven really challenging in the game": a small grey indicator beside a row that heals, lets the company rest,
      or is a place to sleep (a campfire), drawn only when it matters to the company (someone hurt, the company tired,
      night coming), as the companions' indicator is, and never in the label's words (OR-8547) | the owner, 15 December
      (asks/2026-12-15-indicators-housekeeping.md (archived: docs-decisions-2026-12-28))
    Status: open (15 Dec)
    When: M22-beta, Game

  @OR-8658 @P2 @requirement
  Scenario: Yourself without the calling's emblem, and a time lens apart
    Wanted: "What is the 'sun' lens? I get it's 'yourself' but -- it's strange to use your class emblem there … 'waiting'
      doesn't count as 'yourself' (there should be a separate 'time' lens)": the self lens marked as the self, not by
      the calling's emblem; waiting and the turning of the day under a time lens of their own; part of OR-8629's audit
      | the owner's play, 15 December, night (asks/2026-12-15-playtest-night.md (archived: docs-decisions-2026-12-28))
    Spec: test/small/place-one-page-after.test.ts
    In: the rest past the four
    Test: has waits under Time, an act done at the place among its things, and neither among the company's own
    When: M22-beta, Game

  @OR-10664 @P2 @requirement
  Scenario: The place's later pages turned by a counted More…
    Wanted: past the four, a page of the place turned by a row among its four, as Yourself's pages and a focus's are
      (doc/design/menu-items.md rules 1, 2 and 6): with three acts, Back and a "Next page" control beside them, such a
      page has five things to press. Met in the dark, where no lens is out, and on the Spectrum. It costs one of the
      three acts on each page, so the pages a place takes are measured before and after | next-1228, 28 December
      (split from OR-8658)
    Status: open (28 Dec)
    When: M22-beta, Game

  @OR-8667 @P1 @requirement
  Scenario: Nothing interactive on a page but its four rows and the frame's own controls
    Wanted: "it feels like it should be possible to enforce that nothing else is interactive on the page": a census
      over the rendered pages of the census walks counting every interactive element, allowed only the engine's rows
      (at most four), the rail's diamond and ways' marks, and the party's aside with its mark (DR-382); lens-walking rows ("Ways…", "People…") are
      the lenses' work, never rows | the owner's play, 16 December (asks/2026-12-16-playtest-rows-aside-focus.md (archived: docs-decisions-2026-12-28))
    Status: open (16 Dec)
    When: M22-beta, Game

  @OR-8668 @P1 @requirement
  Scenario: The game menu unfolds an aside worth leaving open
    Wanted: "What if the 'game' hamburger was actually a genuine hamburger and unfolded an aside?": an engine page
      drawn beside the scene, never a modal: the character large in a round portrait, a reactive run-down worth
      leaving open in play, and the existing Options and retirement | the owner's play, 16 December
      (asks/2026-12-16-playtest-rows-aside-focus.md (archived: docs-decisions-2026-12-28)); asked a third time, 28
      December (asks/2026-12-23-playtest-you-and-aside.md, DR-382)
    Spec: test/small/party-aside.test.ts
    In: the party's aside
    Test: is unfolded and put away with nothing else changed: play is neither left nor paused
    Status: closed (28 Dec, aside-1228): a hamburger with no word on it, and the game's own page gone: pressed, or by
      Escape at rest, it unfolds one page of the engine's (PartyAside) in both of the page's dresses and the terminal
      (`party`): the first of the company large and round, their health the ring about them, the rest a line each,
      what ails them and who is down; light, food, coin, the hour and the aim followed, made afresh of every frame, in
      a fight from the fight's own standing; Options, a new life, the
      crystal ball and Save and quit at its foot. Beside the scene where 880 px are left to it, over the page on any
      other window. Looked at, at 1280 and 390, painted and in the Spectrum (the contact sheets' walk `aside`). Its rows
      of the book and Yourself, kept there a day, went the same evening (DR-389): each likeness opens the character, the
      aim the page the aims are kept on, and Yourself is one of the rail's lenses
    When: M22-beta, Game

  Scenario: The aside says who is in the company and how each is, what they go by, the hour and the aim
    Spec: test/small/party-aside.test.ts
    In: the party's aside
    Test: says who is in the company and how each is, what they go by, the hour and the aim

  Scenario: The aside follows play: a wound, what ails them, and one down, with why
    Spec: test/small/party-aside.test.ts
    In: the party's aside
    Test: follows play: a wound, what ails them, and one down, with why

  Scenario: The aside holds no row of play: a face opens the character, and the aim the page the aims are kept on
    Spec: test/small/party-aside.test.ts
    In: the party's aside
    Test: has no row of play: a face opens the character, and the aim the page the aims are kept on

  Scenario: A game come into is seen: the aside is put away where it covers the page, and left as it was beside the scene
    Spec: test/small/party-aside.test.ts
    In: the party's aside
    Test: is put away where it covers the page as a game is come into, and left as it was beside the scene

  Scenario: Over the report of a fight that has ended, the aside answers as it does at rest (OR-11070)
    Spec: test/small/party-aside.test.ts
    In: the party's aside
    Test: opens the character and the notes over the report of a fight that has ended, and the report is there again after

  Scenario: What is new is marked in the aside, by the aim, and never on the way in (OR-11071)
    Spec: test/small/party-aside.test.ts
    In: the party's aside
    Test: marks what is new by the aim, where it is read, and never on the way in; read, the mark is gone

  @OR-11075 @P3 @requirement
  Scenario: The company's order is managed from the aside
    Wanted: "It would be nice to be able to manage party formation more directly here but I'm not sure exactly what that
      means" | the owner's play, 28 December (of the party's aside)
    Status: open (28 Dec): an idea with no design yet. Settled first, what an order would change: a search of the source
      found no rule that reads a front or a back of the company. It keeps the aside free of rows of play (DR-389)
    When: M22-beta, Game

  Scenario: The terminal prints the aside, its foot's rows numbered
    Spec: test/small/party-aside.test.ts
    In: the party's aside
    Test: is printed by the terminal, its foot's rows numbered

  @OR-8670 @P2 @requirement
  Scenario: One-off page templates counted, the count only falling
    Wanted: "It would even be nice to have a ratchet for 'one-off pages' that can only go down": the page draws one
      template the engine fills, or a few stable layouts it hints; a census of the page's templates and layouts beyond
      the frame, held by a ratchet | the owner's play, 16 December (asks/2026-12-16-playtest-rows-aside-focus.md (archived: docs-decisions-2026-12-28))
    Status: open (16 Dec)
    When: M22-beta, Instruments

  @OR-8681 @P2 @requirement
  Scenario: Body copy readable at a glance on every page
    Wanted: Body copy on creation's pages, the pack, the character page and the fight is small and grey on near black: a larger base size and line height, warm ivory rather than mid-grey, every body line at 4.5:1 or more on the contact sheets (scripts/contact-sheet-contrast.ts the measure, its ratchet only falling) | the outside UI review the owner passed on, 17 December (asks/2026-12-17-ui-review.md (archived: docs-decisions-2026-12-28))
    Status: open (17 Dec): the external design review of 24 December finds the pack and character page dim
      (asks/2026-12-17-design-review.md); at 1920x1440 every line on them measures AA, so the size and warmth are what remain
    When: M22-beta, Game

  @OR-8682 @P2 @requirement
  Scenario: One plate for words over a painting
    Wanted: The plates of words over a painting (the opening, a talk, the town, the rest, the ways within the hex, the climb, the lenses) differ in width, padding and opacity: one plate, the frame's, with one measure, padding, hairline edge and scrim, held by the contact sheets; with OR-8669 and OR-8670's one template | the outside UI review the owner passed on, 17 December (asks/2026-12-17-ui-review.md (archived: docs-decisions-2026-12-28))
    Status: open (17 Dec): the external design review of 24 December asks it again (asks/2026-12-17-design-review.md); the plates measured
      on its sheets at 1920x1440 hold AA over the brightest paintings (0 lines below), so what is left is the one plate
    When: M22-beta, Game

  @OR-8683 @P2 @requirement
  Scenario: A row's states unmistakable everywhere
    Wanted: Hover, the keys' focus, chosen, shut and taken told apart at a glance on every page that offers rows, creation's decks (sign, calling, specialty, learn, perk, card) and both fights among them; read by OR-8667's census over the rendered pages | the outside UI review the owner passed on, 17 December (asks/2026-12-17-ui-review.md (archived: docs-decisions-2026-12-28))
    Status: open (17 Dec): the external design review of 24 December asks the rows' hover and focus plainer
      against the told plate (asks/2026-12-17-design-review.md)
    When: M22-beta, Game

  @OR-8684 @P2 @requirement
  Scenario: A fight ends in its own telling, and the page after it sums it up
    Wanted: The end of a fight and the page after it are too sparse: won or lost, the wounds, what was taken and what was gained, and on, told from the fight's typed consequences (OR-8131), its last act said (OR-6306) | the outside UI review the owner passed on, 17 December (asks/2026-12-17-ui-review.md (archived: docs-decisions-2026-12-28))
    Status: open (17 Dec): the external design review of 24 December finds the page after a fight empty
      (asks/2026-12-17-design-review.md)
    When: M22-beta, Game

  @OR-8685 @P2 @requirement
  Scenario: Conversation portraits framed alike
    Wanted: The portrait on a conversation's page is cropped tall, half-length or wide by its painting: one matted plate of fixed proportion and margin, the portrait chosen for it (with OR-149) | the outside UI review the owner passed on, 17 December (asks/2026-12-17-ui-review.md (archived: docs-decisions-2026-12-28))
    Status: open (17 Dec)
    When: M22-beta, Game

  @OR-8686 @P2 @requirement
  Scenario: The fight's acting one and target unmistakable, at every aspect
    Wanted: Who acts and whom they aim at drawn plainly, the order of turns shown, the life bars in the page's warm palette, and the larger company's stack holding at 16:9 and 16:10 (a Steam Deck) without overflow | the outside UI review the owner passed on, 17 December (asks/2026-12-17-ui-review.md (archived: docs-decisions-2026-12-28))
    Status: open (17 Dec): asked again by the external design review of 24 December: whose turn it is hard to
      read on the company's stack, its only sign a thin tick at the bar's end (asks/2026-12-17-design-review.md)
    When: M22-beta, Game

  @OR-9680 @P2 @requirement
  Scenario: The action area anchored: the rows never bounce as the words above them change length
    Wanted: "Anchor the action area in a predictable position; it must not bounce as dialogue or narration changes
      length." The four rows (and the More… and Back among them) held at one place in the frame on every page: a long
      narration or a short line of speech scrolls or is laid out above them, and never moves the first row's top.
      Acceptance: a walk of the reference loop at 1280 and 390 reading the first row's position on every frame, held
      within a few pixels across talk, narration, a fight's telling and a store; the contact sheet looked at | the
      owner, 23 December (asks/2026-12-17-design-threads.md)
    Status: open (23 Dec): Beta-adjacent, outside the exit's scope
    How: the frame's slots (PageFrame, OR-2540): the menu slot a fixed region of the frame, the told column scrolling
      within its own; the Spectrum's menu already never moves (OR-2550), the reference
    When: M22-beta, Game

  @OR-9682 @P2 @requirement
  Scenario: The coin balance always to hand
    Wanted: "Show the player's current coin balance in a consistent, readily accessible place. This is a proving case
      for the later five-resource economy, not a reason to implement that whole economy during beta." The company's coin
      shown in one place every page keeps (as the Spectrum's status line shows the purse), quiet and neutral, changing
      as a receipt changes it. Acceptance: the coin read on the resting scene, a talk, a store and a fight at 1280 and
      390, the same number as the world's quantity(party, gold), and the same on every client | the owner, 23 December
      (asks/2026-12-17-design-threads.md)
    Status: open (23 Dec): Beta-adjacent, outside the exit's scope
    How: an engine hint in the frame (the place the Spectrum's status line already gives it), never a page's own count;
      the five-resource economy kept a hypothesis (topic-economy), not begun here
    When: M22-beta, Game

  @OR-11130 @P1 @requirement @met
  Scenario: Nothing done to a thing at hand leaves the scene
    Wanted: Everything a player does to a thing where they stand is a row of the scene and is told on it | the owner's
      play, 24 December ("Still encountering 'forbidden' screens that aren't the resting screen for 'interacting' with
      items/things deeply. Again it should all just be options on the one screen";
      asks/2026-12-24-playtest-footpads-more-combat.md, DR-397). A thing of several acts had been one row, which asked
      them on a page of its own: over three led lives of sixty pages 12 rows did, and none does now
    Spec: test/small/thing-focus-one-frame.test.ts
    In: a thing of several acts, looked at
    Test: is asked nowhere: its acts are rows of the four, the one it is led for first, each done at one press

  @OR-11185 @P1 @requirement
  Scenario: Nothing done to a thing in the hand or the pack leaves the scene
    Wanted: The other half of OR-11130: what is done to a thing carried is a row of the scene or of the pack's own lens on
      it, and is told there; the pages that stand apart are a talk, a fight, a book read and the character's own | the
      owner's play, 24 December (asks/2026-12-24-playtest-footpads-more-combat.md, DR-397)
    How: a census of the page's phases and titles over the led walks (each page that is not the scene, by what opened it),
      then each folded into rows or struck out, and the count held at the four named
    Status: open (24 Dec): not counted yet
    When: M22-beta, Game

  @OR-11376 @P2 @requirement
  Scenario: A row of the party says the level, ancestry and calling of whoever it is
    Wanted: "Party member rows should show their level/ancestry/class combination" | the owner's play, 25 December
      (asks/2026-12-25-friday-playtest.md; DR-422)
    Spec: test/small/party-aside.test.ts
    In: the party's aside
    Test: says of each of the company their level, their people and their calling, every one alike
    Status: closed (25 Dec): "Level 3 dwarf warrior" under the lead's name and under every other's (PartyAside.member),
      on both of the page's dresses and in the terminal's `party`; the lead's alone had been said, with no level
    When: M22-beta, Game

  @OR-11635 @P2 @requirement
  Scenario: A lens for the surroundings, with a glyph of its own, shows the things and the land's features to be worked with
    Wanted: "lenses for 'things' (a box glyph??), or maybe even a glyph for mountains/hills/rivers indicating
      'environment' that would indicate things around you to interact with": opened, it lists the objects here and the
      features of the place itself (a river, a scree, a hearth, a draught from the dark), each a row that can be looked
      at; the glyph says surroundings at a glance, and is judged at full size with its neighbours on the rail | the
      owner, 25 December (asks/2026-12-25-things-lens-and-meditation.md)
    Status: open (25 Dec)
    How: the look lens grown ("things here"; RailMarks, LensSubjects), and no second lens beside it; a feature of the
      land stands on it only where the engine has something to do with it, so that no row opens on nothing (DR-008)
    When: M22-gamma, Game

  Scenario: The spells to prepare are the caster's own page's, and no row of the place's (OR-12934)
    Spec: test/small/rows-to-you.test.ts
    In: the rows of a page
    Test: are named so on the page's own menu too, and the spells to prepare are the caster's own page's
    Sources: DR-501
    Status: closed (28 Dec, gate-1228). The row opened the character's page and did nothing, on 62 pages of the 164 of four
      first hours; "Prepare another spell" stands first on that page

  Scenario: An aim to take up waits till a danger here is settled (OR-12935)
    Spec: test/small/led-unchosen.test.ts
    In: an aim to take up, with a danger here
    Test: waits till it is settled, or a step away, but not one that is about them
    Sources: OR-163; DR-501
    Status: closed (28 Dec, gate-1228). In the grave-robbers' camp, beside five ways of meeting them, the page had asked
      whether to go out to Magot about a heifer

  @OR-11667 @P2 @requirement
  Scenario: A row's why gives the reason that made its mark, in both clients
    Wanted: A row is chosen by its identity, the reason that put its mark there is read, and "why" answers with that
      reason: for a gold row, for one in danger, and for one with no mark, which says that nothing marks it. The client
      says only which row is chosen | a review the owner passed on, 25 December
      (asks/2026-12-25-twenty-problems.md; DR-433, 2)
    How: one spec over the engine's pages and both clients' keys, on a page holding all three
    Status: open (25 Dec): the painted client's key is mended for gold and red (test/small/press-twice); the contract
      across both is not written
    When: M22-beta, Game

  @OR-9218 @P2 @direction
  Scenario: Yourself says what it is for, by an icon and an act of its own
    Wanted: Yourself unclear: what it does in practice is not said, and its icon is the calling's; reconceived, perhaps as a lens with an icon of its own and a clear act ("Gather your thoughts" the paradigm) | the owner, 21 December (asks/2026-12-16-rail-kinds.md)
    Status: open (21 Dec): direction
    When: M22-beta, Game

  @UI-14 @P3 @requirement
  Scenario: A ware says how many of its kind the company carries already
    Wanted: Buying ignores what the company already carries | UNT-105
    Status: open · progress (19 Nov, audit): a purchase of something worn says it beside what its buyer wears (src/ui/purchase-compare.ts on buy_item's row). Open: buy_item takes no account of what the company carries; nothing compares a carried-not-worn thing or a consumable (a second coil of rope); no spec holds the comparison (none names PurchaseCompare)
    When: M21, playability

  @OR-12911 @P2 @defect
  Scenario: A row past the four is titled by the words it stands alone in
    Wanted: "Make much of", with nobody named, and "Up to the old quarry pit — look at the padlock on the adit gate — Listen
      at it": a row's words in its fold were drawn where it stood with no fold about it | iscoed's warrior, page 56, and
      thorn's mage, pages 42 and 51; eight led lives read page by page, 565 pages, reader-1228, 27 December
    Spec: test/small/row-depths.test.ts
    In: the engine's question
    Test: gives a row past the four the words it stands alone in
    Status: closed (27 Dec, reader-1228): RowDepths titles every row past the four by the words it has alone, as the four
      are; 3 on 565 pages, and none on the same lives read again
    When: M22-beta, Game

  @OR-12912 @P2 @defect
  Scenario: The rows that answer a companion say whom and what they are about
    Wanted: "Have Sarra Godsell set the egg down for her", "Walk faster", "Draw it yourself", "Help him up": on the page a
      companion's asking is answered from, hours of road may lie between the asking and the row | eight led lives read page
      by page, 565 pages, reader-1228, 27 December
    Spec: test/small/rows-say-whom.test.ts
    In: what a companion asks
    Test: is answered by rows that each name somebody or something, and never only him, her or them
    Status: closed (27 Dec, reader-1228): five of the country's favours reworded (the left wedding, the warm egg, the white
      horse, the bad tooth, the tin bird); 8 on 565 pages, and none on the same lives read again
    When: M22-beta, World

  @OR-12917 @P3 @defect
  Scenario: A journey held is not gone on with beside the way that already leads to its end
    Wanted: "To the old corn-store", in gold, over "Go on to the old corn-store": one step to one door, on two rows | iscoed's
      warrior; eight led lives read page by page, 565 pages, reader-1228, 27 December
    Spec: test/small/one-way-one-row.test.ts
    In: a journey held
    Test: is gone on with first, but where its end is a step off and led to already
    Status: closed (27 Dec, reader-1228): the row that goes on with a journey is left out where an act by the way to its end
      leads the page (Glance.held); 2 on 565 pages, and none on the same lives read again
    When: M22-beta, Game

  @OR-12957 @P2 @defect
  Scenario: A row that asks somebody along names them, however narrow the page
    Wanted: "Ask whether she would come along", with nobody named, and its note cut at "T…" | careful-reader-v3-14,
      P48, 27 December
    Spec: test/small/row-depths.test.ts
    In: a row's intent
    Test: gives a row past the four the words it stands alone in
    Status: closed (27 Dec, cold14-1228): where the whole is too wide it is "Ask Tolman to come along"; what the line
      under the rows cuts, the key that asks why says whole (OR-12950)
    When: M22-beta, Game

  @OR-13045 @P3 @defect
  Scenario: What is said of one who is down stands under their row in the side panel, as wide as it
    Wanted: "Down. Senseless: no cure reaches them …" in twelve lines of two words beside a name | impatient-presser-v3-9,
      P155, 28 December
    Spec: test/small/party-aside.test.ts
    In: the party's aside
    Test: draws hit points on the hurt alone, its word for a reader; in words what ails them, and one down
    Status: closed (28 Dec, forecast-1229): a passage under the row, six lines in the Spectrum and three on the painted page
    When: M22-beta, Game

  @OR-12959 @P2 @defect
  Scenario: A page of a book asked for by its name goes back to where it was asked for
    Wanted: Escape from the aims, opened by the side panel, came to "Something else…", a page never opened, and the
      scene was two presses further | careful-reader-v3-14, P82 to P89, 27 December
    Spec: test/small/sheet-menu.test.ts
    In: the sheet's menu
    Test: goes back from a page asked for by its name to where that was, never to the page it is folded under
    Status: closed (27 Dec, cold14-1228): the same of a rehearsal gathered from the character's page, a development or
      a spell asked for from a place, and the pack by its key
    When: M22-beta, Game

  @OR-12675 @P1 @defect
  Scenario: The light is on the row the engine lights after every press, on a page that stands too
    Wanted: Enter takes the lit row, and after an act that took a few minutes the light had stayed at the height it
      was, on whatever row had moved up there: a way back past the gold, a way out to the town, a shop an hour and more
      away | impatient-presser-v3-9, P40, P66 and P100, 28 December
    Spec: test/lit-anew-browser.test.ts
    In: the light on a page that stands while acts are done
    Test: is on the row the engine lights, after every press
    Status: closed (28 Dec, join-1229): the page of a place says which offer its rows are of (the game's revision), and
      a new offer lights the engine's own row, a page that stands while an act is done as much as one drawn anew
    When: M22-beta, Game

  @OR-12676 @P2 @defect
  Scenario: Enter takes the lit row of a page that the party's aside opened
    Wanted: "Back to the scene", lit, with "ENTER takes" under it, did nothing twice on the aims' page opened from the
      side panel | impatient-presser-v3-9, P71 and P73, 28 December
    Spec: test/lit-anew-browser.test.ts
    In: the light on a page that stands while acts are done
    Test: is what Enter takes on a page the aside opened
    Status: closed (28 Dec, join-1229): the side panel's row pressed by the hand keeps no focus, so that Enter takes the
      lit row of the aims' page; it had pressed the panel's own row again, and nothing came of it. Since 30 December
      the Spectrum has no panel, and the same is held of the page opened from how the company stands (DR-630)
    When: M22-beta, Game

  @OR-12268 @P3 @defect
  Scenario: The party's aside is read from its head at the next place, whoever leads the company first
    Wanted: Her own portrait cut to a sliver under the hour, through a day of play | returner-v3-3, photograph 012,
      29 December
    Spec: test/lit-anew-browser.test.ts
    In: the light on a page that stands while acts are done
    Test: is what Enter takes on a page the aside opened
    Status: closed (29 Dec, doubles-1229): it had stayed scrolled where a row of its foot had been pressed; come to another
      place, or to a fight, it is at its head again, and left where it was read while the company stays
    When: M22-beta, Game

  @OR-12677 @P1 @defect
  Scenario: What the aim waits on, once it lies at the company's feet, leads the page before any help is asked for
    Wanted: The box that the dead man's map had marked was dug up, and lay only under "Time" beside a wait of an hour;
      the page said "Your aim's fight is beyond you alone: ask Emeny Crane", and no fight was there |
      impatient-presser-v3-9, P12 and P94, 28 December
    Spec: test/map-origin-find.test.ts
    In: the dead man's map, its cross dug
    Test: leads to the box once it is dug up, before any help is asked for
    Status: closed (28 Dec, join-1229): what the aim waits on, done here at no danger, comes before help, unless a band
      or a keeper stands in the way, so that the box dug up leads the page in gold and no fight is spoken of; and such an
      act gives its place among the four to nothing (RestingPage.stays), where the way to the town had put it under Time
    When: M22-beta, Game

  @OR-13014 @P3 @defect
  Scenario: Whoever a page has just told of takes a place its rows leave empty
    Wanted: Somebody the page has just told of stands in an empty place of the first page, and is not left behind the turn
    Spec: test/small/told-of-first.test.ts
    In: whom a page has just told of
    Test: gives them the places its own rows leave empty
    Status: closed (28 Dec, join-1229): whoever the page has just told of takes the places its first page leaves empty, and stands behind no turn (PlaceRest.pages); the Master of the college of Dun Ri had spoken, and the page of two rows had her on the next
    When: M22-beta, Game

  @OR-13424 @P3 @defect
  Scenario: An order to somebody who has come along is no row of the place
    Wanted: The empty places of a first page hold no order to a companion, which stands among the company's own rows |
      one-menu-census, the healer's house, 29 December
    Spec: test/small/commander.test.ts
    In: a commander
    Test: has the hand among the company's own rows, and the order on no page of the place's
    Status: closed (29 Dec, talk-x-1228): an order to a companion stands among the company's own rows, on the pages of
      Yourself (PlaceRest.rank, TalkFocus.orders); the healer's first page had two empty places, filled by "Ask Avelina Read to stay here" and the pedlar's
    When: M22-beta, Game

  @OR-13161 @P2 @defect
  Scenario: A turn to further pages is called by every kind they hold, from a later page too
    Wanted: "Ways ›", pressed for a way, turned to a chest to break open and to a trap | impatient-presser-v3-10, P39,
      28 December
    Spec: test/small/place-one-page-after.test.ts
    In: the rest past the four
    Test: turns on from a later page by every kind the pages after it hold
    Status: closed (28 Dec, cold15-1229): "Things and time ›" (PlaceQuestion.pager), as the turn from the four has been
      since OR-11202. Since 29 Dec (OR-12258) the kinds are the turn's note, and its name is one at every visit
    When: M22-beta, Game

  @OR-13181 @P2 @defect
  Scenario: A row says the half hour that it takes
    Wanted: a stove stoked and cabinets gone through, half an hour each, and neither row said it | careful-reader-v3-15,
      P64 and P66, 28 December
    Spec: test/small/check-once.test.ts
    In: a check tried once
    Test: says on its row the half hour an act of a story takes, whatever comes of it
    Status: closed (28 Dec, untils-1229): from an hour it was, and of tries and paid acts alone (ChoiceWording.spends); a
      search of the place stays as it was, at twenty minutes
    When: M22-beta, Game

  @OR-13350 @P2
  Scenario: sets the page’s tokens in the foundations alone, the type’s roles under one prefix
    Spec: test/design-constraints.test.ts
    In: the design system, held by the stylesheets
    Test: sets the page’s tokens in the foundations alone, the type’s roles under one prefix
    Sources: OR-13350 (the review of the foundations, 28 December, doc/reviews/2026-12-28-ui-foundations.md: two
      sheets had defined the tokens, foundations.css read first and menu.css eighteenth, and three a type scale,
      --type-*, --t-* and --fs-*; the lookbook had shown the one the rows are not set by)
    Status: closed (28 Dec): every token set on the root is foundations.css's (160 declarations, from seven sheets'
      heads), scale.css alone setting one again for a size and a theme its own inks; the type's roles fifteen under
      --type-* (--t-title is --type-title), the folio's four sizes there in the folio's own scope; the twenty tokens
      nothing read taken out, and none may be added (the same spec: names no token in the foundations that nothing
      reads); the lookbook's type section lists all fifteen. Proof of no change: 2,514 resolved values (every token
      on the root, in the folio and in the books, at six sizes) equal before and after; of the core contact sheet's
      twenty pictures at 1280 and 390, seventeen equal pixel for pixel, and the title at 1280 and creation at both
      differ in the embers alone, which drift (0.14% to 0.42% of their pixels). No name kept as an alias: nothing
      outside the sheets read one

  @OR-13367 @P2
  Scenario: writes no corner of its own: every radius is square, round or a step of the scale
    Spec: test/design-constraints.test.ts
    In: the design system, held by the stylesheets
    Test: writes no corner of its own: every radius is square, round or a step of the scale
    Sources: OR-13367 (the owner, 28 December: "go through the design system as a whole and find ways to add polish
      broadly"; DR-535, asks/2026-12-28-design-system-polish.md; the review of the foundations, §5: 87 corners in 20
      values)
    Status: closed (28 Dec): six steps in the foundations (--radius, -mark, -control, -row, -panel, -pill); every
      corner of the page's sheets is one of them, square or round, and a leaf set inside a face a step less a hairline

  @OR-13368 @P2
  Scenario: sets the dark about a word by a halo, and writes out no more than the shadows kept
    Spec: test/design-constraints.test.ts
    In: the design system, held by the stylesheets
    Test: sets the dark about a word by a halo, and writes out no more than the shadows kept
    Sources: OR-13368 (DR-535, asks/2026-12-28-design-system-polish.md; the review of the foundations, §5: twenty text
      shadows each saying "legible over a painting" in different numbers)
    Status: closed (28 Dec): three halos in the foundations (--halo, --halo-wide, --halo-soft); every text shadow is
      one of them or none, but two outlines of four shadows, counted

  @OR-13369 @P2
  Scenario: rings where the keys stand with the one ring
    Spec: test/design-constraints.test.ts
    In: the design system, held by the stylesheets
    Test: rings where the keys stand with the one ring
    Sources: OR-13369 (DR-535, asks/2026-12-28-design-system-polish.md)
    Status: closed (28 Dec): an outline drawn at :focus-visible is the foundations' (--focus, at --focus-gap or the
      place's own inset), on the page, the aside, the book's board, a fight's card and the resting rail

  @OR-13372 @P3 @requirement
  Scenario: A lifted thing's shadow and a thing's layer are steps of a scale
    Wanted: box shadows are written 106 times in 65 values with five by a token, and z-index 113 times in 17 values
      to 2147483000 with none | the review of the foundations, 28 December (doc/reviews/2026-12-28-ui-foundations.md,
      §5); left by DR-535, which gave corners, halos, the ring and ink their scales
    Status: open (28 Dec): acceptance: a short scale of lifts and one of layers in the foundations, the sheets snapped
      to them, and a spec that refuses a value outside each (test/design-constraints.test.ts)
    How: as the corners were (DR-535): count, name the steps from what is drawn most, snap, look at the contact sheet;
      the two drawers' cast shadows are pinned by test/small/no-flash and move with that spec
    When: M22-beta, Instruments

  @OR-13351 @P3 @requirement
  Scenario: A word is set by its role, never by hand
    Wanted: 57 declarations set a word by a role token and 608 by hand; the ten core pages draw 59 text styles in 26
      sizes, the one small label in twelve, a name in five | the review of the foundations, 28 December
      (doc/reviews/2026-12-28-ui-foundations.md)
    Status: open (28 Dec): acceptance: the words set by hand (test/design-constraints.test.ts) under 150; the small
      label one style at 12 px or more; a place's name and a person's each one style by frame, shown in the lookbook
    How: a sheet at a time after OR-13350, the label first, then names, a row's aside, a note; each lowers the count in
      its own commit and is looked at on a contact sheet
    When: M22-beta, Instruments

  @OR-13352 @P2 @requirement
  Scenario: A row's ground is its surface's, the same on every page of that surface
    Wanted: the one row has one face, height and corner on every page, and six grounds: an opaque slab over a place's
      painting (rest.css), a faint one in a fight, none in a conversation, a ring on the sheet, each set by a rule that
      names its page; a fight's rows are the faintest things on its page | the review of the foundations, 28 December
      (doc/reviews/2026-12-28-ui-foundations.md)
    Status: open (28 Dec): acceptance: three surfaces (over a painting, on glass, on paper) each bind the row's and the
      panel's ground once; no rule of a page's sheet sets a row's ground; the lookbook shows the row on each surface; a
      fight's rows measure the contrast a place's do
    How: the frame sets the surface on its slot; row.css reads --row-ground; the rules at rest.css:660, row.css:137 to
      146 and stage.css:165 go
    When: M22-beta, Game

  @OR-13353 @P3 @requirement
  Scenario: Ink and shade come in named steps, and a token is named for its role
    Wanted: 478 colours are written out in the sheets, 263 of them distinct: the page's ivory at 37 alphas, black at
      14; a token named for its hue serves a role (--ivory is a dark brown on the books' paper) | the review of the
      foundations, 28 December (doc/reviews/2026-12-28-ui-foundations.md)
    Status: open (28 Dec): acceptance: the colours written out (test/design-constraints.test.ts) under 150; a ladder
      of named steps for ivory and for black; the inks read by role names that the books' paper binds
    Note: 346 written out on 28 December, from 478: the ladder is in the foundations (DR-535: ivory at nine named
      strengths, black at three) and 106 alphas name a step; gradients' stops and the grounds' near-blacks are next
    How: after OR-13350; the sheet of colours (OR-11375) lists the written ones by sheet, the order to take them in
    When: M22-beta, Instruments

  @OR-13354 @P3 @requirement
  Scenario: A sheet wins by its layer, and the page turns at five named widths
    Wanted: 385 rules begin with a bare :root to outweigh an earlier sheet, 129 double a class and 18 declarations
      are !important; the media queries turn at 26 widths, five pairs of them a pixel apart (at 600 px wide some
      sheets hold the page for a phone and some do not) | the review of the foundations, 28 December
      (doc/reviews/2026-12-28-ui-foundations.md)
    Status: open (28 Dec): acceptance: the sheets in cascade layers (foundations, components, pages, themes, scale),
      under 50 lifts left; five widths, each written one way, and a spec that refuses another
      (test/design-constraints.test.ts: the widths at five)
    How: a sheet moved whole into its layer at a time, its lifts dropped in the same commit; the widths after
    When: M22-gamma, Instruments

  @OR-13392 @P2 @defect
  Scenario: Two rows of one page whose words differ never read alike
    Wanted: "Leave an offering for Hilary" and "Leave an offering for Averne". Both had read "Leave an offering", at one
      price, and for whom each was said only of the row lit | the impatient presser's cold play of the live village,
      28 December (v3-11, P116)
    Spec: test/small/row-depths.test.ts
    In: a row's intent
    Test: says what it is for that another of its page is not, where the two would read alike (OR-13392)
    Status: closed (29 Dec, played-pages-1229): a page's rows cut to the same words are told apart by what one title says
      and the others do not (RowsApart), on a place's pages, a talk's and a lens's
    When: M22-beta, Game

  @OR-13461 @P2 @defect
  Scenario: An attack says on its row how the fight would go
    Wanted: The Spectrum had said it only of the row lit, and whoever looked for it before the first fight of a life found
      it on no row | careful-reader-v3-16, P78, P79, 29 December (DR-539)
    Spec: test/small/row-depths.test.ts
    In: the engine's question
    Test: says on an attack's row how the fight would go, once, whether or not the row is lit (OR-13461)
    Status: closed (29 Dec, first-fight-1229): "easily won" stands at the right of "Attack the dead cat", as a price does
      (RowStakes, Depth.stake), and the line under the rows no longer says it over again
    When: M22-beta, Game

  @OR-12463 @P2 @defect
  Scenario: A row with no room for all it stakes keeps how its try looks
    Wanted: At 390 the odds of a check gave way to its words: a row said "2h", or nothing, where at a desk it said "2h · one try
      · unlikely", and in a talk and on a lens's page no phone's row said them | the cold plays of 28 and 29 December, looked
      at again on a phone, 29 December
    Spec: test/small/row-depths.test.ts
    In: the engine's question
    Test: keeps a check's odds on a row with no room for all it stakes, in one word at the least (OR-12463)
    Status: closed (29 Dec, beside-fight-1229): the few words of a row are given in order, the longest first, and it says the
      first there is room for (RowDepth.few, RowAside): "2h · unlikely", then "unlikely"; for "an even chance", "even". A
      talk's row and a lens's have their few words as a place's do. A row stays one line, so the longest of them on a phone
      say no odds until they are lit
    When: M22-beta, Game

  @OR-12466 @P2 @defect
  Scenario: A counter's rows keep their price and their odds on a phone
    Wanted: At 390 a candle, a lantern and a flask of oil stood on the trader's counter with no price, since what each is for
      had no room beside it; and "Haggle with Myriil · Pernel tries it · an even chance" was cut at the edge of its row | the
      counter photographed for OR-12463 and OR-12464, 29 December
    Spec: test/small/row-depths.test.ts
    In: the engine's question
    Test: keeps a ware's price on its row whatever more is said of it, and the odds of a haggle over it (OR-12466)
    Status: closed (29 Dec, beside-fight-1229): a ware's few words are its price and how many are left, then its price
      (TalkStage.traded); and a counter's other rows have the depths the engine gives them, as the talk's own rows do
    When: M22-beta, Game

  @OR-13512 @P3 @requirement
  Scenario: A linked word in play brings its card of the books, in dark glass
    Wanted: Where a word of the telling or of a sheet is one the encyclopedia explains, the books' card comes beside
      it, as in the books and in play's own glass, by a press or a hand at rest on it; nothing moves for it, and
      nothing that must be known is there alone | the owner, 29 December (asks/2026-12-29-playtest.md, DR-546)
    Status: open (29 Dec)
    When: M22-gamma, Game

  @OR-13518 @P2 @requirement
  Scenario: Nothing on the page is shown only on hover, and nothing flickers
    Wanted: A census of the page's sheets and parts finds every rule that shows, hides or moves something under a
      hand alone, and every one that blinks or comes and goes by itself. Each is mended or is one of a few named
      exceptions with why, and the number only falls | the owner, 29 December (asks/2026-12-29-playtest.md, DR-546)
    Spec: test/small/hand-alone.test.ts
    In: nothing shows only under a hand, or comes and goes by itself
    Test: shows, hides and moves nothing under a hand alone, and has nothing blink or go, but what is named here with why
    Status: closed (29 Dec, hero-pages-1229): of 49 found, 19 are mended and 30 named, each with why, a number that only
      falls. Nothing breathes while the engine works: the step under way is lit, and those done are ticked. In a fight
      the words of a condition come at a press and never as a hand goes by, when the turn's own words had gone from
      under it. The lenses' diamond keeps one strength, a face no longer lifts, everyone in a crowd is named, and the
      panel's line and the Spectrum's hex and diamond wait for no hand. Named still: the making's choices, where the
      hand is the cursor as the keys are; the places' names on the map; the help of a move in a fight; and what the
      owner asked for (a mark of the rail named under the hand, a card's slight turn)

  @OR-12474 @P3 @requirement
  Scenario: A room seen and empty leaves its place among the four to the way out
    Wanted: A room seen and empty stands among the four before the way out | the repetition census's wanderer under the
      village's church, 29 December
    Status: open (29 Dec): tried, and not shown to help. With such rooms left to the rest wherever the way out is one
      walk, thirty-two lives of the wanderer stood in 16.8 places each against 16.3, a difference that chance alone
      gives about one time in two; trips repeated 10 against 8, lines told again 37 against 39 in a hundred turns (On
      demand 52543524711). Sixteen lives read before had seemed to show two places more
    How: another mend than leaving them to the rest (the branch emptied-rooms-1), read on lives and by a test fixed
      beforehand (DR-543)

  @OR-12467 @P2 @defect
  Scenario: A ware's words are whole or not there, to a part of a pixel
    Wanted: On the counter at 390 a torch read "1 coin · 8 left · a light, burned in the usi…": its words were 220 pixels wide
      in a row that left them 219, and the row forgave one pixel, so the browser cut them | the counter photographed for
      OR-12463, 29 December
    Spec: test/small/row-depths.test.ts
    In: the engine's question
    Test: says a ware's use whole or not at all, were it a part of a pixel too wide (OR-12467)
    Status: closed (29 Dec, book-weight-1229): the words' own width is read beside their box's (RowAside.runs), and one
      too wide by anything says its price and how many are left
    When: M22-beta, Game

  @OR-13531 @P2 @defect
  Scenario: Somebody the company was sent to has a row on the page where they stand, before an idle way
    Wanted: Clovis named three who might come along ("For a healer, Emeny Godsell …"). At the church "Talk to Emeny
      Godsell" was a page further, under "Something else…", with "To Aiden's house" and "To Brookland green" above it,
      which nothing asked for; so was Joyce, so was Ziven at the gate, eleven presses of it in 150 | careful-reader-v3-17,
      P79, P87, P140
    How: a claim on the four places of its own among FourSeats' passes, before the ways on are counted (src/frame/four-seats):
      who a kept word names, or the aim does, and is here and not yet spoken with since, takes the place of the last way
      with no mark
    Status: open (29 Dec)
    When: M22-beta, Game

  @OR-13797 @P1 @requirement
  Scenario: What there is to look at on a page is counted in every dress, and only falls
    Wanted: For a place at rest, a talk, a counter, a fight and the character, at 1280 by 800 and 390 by 844, painted and
      Spectrum: the boxes apart, the columns, the sizes of letter, the facts said twice, the facts said with no bearing on a
      row, and how long after a press the new words can be read; read from the page itself, set side by side, and held by
      ratchets | the owner, 30 December (asks/2026-12-30-learn-from-the-spectrum.md; DR-631)
    Spec: test/small/places-to-look.test.ts
    Test: the worse of a page's sizes is held, a count to the letter and a wait within a tenth of a second
    Status: closed (30 Dec, small-three-1230): scripts/looks/looks-census reads the five pages from the same two saves in
      both dresses at both sizes, prints them side by side with the facts named, and holds the worse size of each count in
      sixty ratchets (looks.*); test/places-to-look-browser holds them at night. The first reading, painted against
      Spectrum: a place at rest has five boxes in both at a desk and five against three on a phone; five sizes of letter
      against one; and six facts with no row that turns on them against three (the town, the country, the day, the
      weather, the coin, the food; the town, the day, the weather). The Spectrum says the day at the foot of all five

  @OR-13798 @P1 @requirement
  Scenario: The painted place at rest has three places to look, in one column
    Wanted: Where one is, what is told and what one can do, one under another, in three sizes of letter; the date, the food
      and the coin said only where they bear on a row; the painting seen the better for it; and a press as soon read as in
      the Spectrum | the owner, 30 December (asks/2026-12-30-learn-from-the-spectrum.md; DR-631)
    How: after OR-13797; three compositions drawn and looked at before one is built
    Spec: test/small/place-pane.test.ts
    In: the painted place at rest
    Test: has three sizes of letter and no other
    Test: says its name over what is told, and neither the day, the weather, the coin nor the food
    Test: stands beside a row's words only what it costs, takes or risks, and leaves the rest to a second look
    Test: never cuts a row's words: they go on to a second line
    Test: holds a long telling to eight lines on a phone, read in its own room, the painting and the rows left standing
    Status: closed (31 Dec, place-within-1230): the composition called "within". One pane stands in the painting, in the
      menu's column at a desk and across the foot of an upright window, with its foot at one height: the name, what is told
      and the rows, in three sizes of letter, on one ground. The painting is not dimmed. The lenses, the compass and the map
      are rows of the menu, with the day, the weather, where the place stands, the food and the coin; their keys are as they
      were. By the census (OR-13797) the painted place went from five boxes to two, from two columns to one, from five sizes
      of letter to three and from six idle facts to none, at both sizes. The first row had been cut short on a painted phone
      ("Set out to ask Owain how many head c…"): it is now whole, on two lines. A telling longer than eight lines on a phone
      is read in its own room, the newest first in view, with a sign that it goes on
    When: M22-beta, Game

  @OR-13765 @P1 @requirement
  Scenario: The painted talk and counter are composed as the painted place is
    Wanted: Who is spoken with, what is said and what can be said back, one under another, in the place's column, its three
      sizes of letter and its rows, standing on the place's foot, at a desk and on a phone; the likeness as tall as it was |
      the lead, 31 December (OR-13798's second part; DR-631)
    Spec: test/small/place-pane.test.ts
    In: the painted place at rest
    Test: has the same rows and the same three sizes in a talk and at a counter, on the same foot
    Status: closed (31 Dec, talk-within-1231): the last row stands where a place's last row does, so that from the place to
      the talk, and from one answer to the next, the rows keep their place and the words go up. A row of a talk is a place's
      row: its mark on its edge, its words never cut (the way on had been, on a phone: "how many head cam"). The leave has
      no edge of its own, the purse no capitals, and whoever would join no box about what they bring. On a phone whoever is
      spoken with has all the height the words leave, and a ware's facts are under its name on every row of a counter. A try
      at a trader's prices is Trade's first row, whose colour it gives Trade, and stands no more over the question the
      company came with, though the page led it there for that (test/small/needs-answered)
    When: M22-beta, Game

  @OR-13762 @P2 @defect
  Scenario: One lock has one row, its ways inside
    Wanted: In Porthalen's market street two of the four rows get one door open, "Wrench the padlock's hasp out of the old
      door" and "Push and pull at the corn-store padlock". OR-12909 keeps two tries on one thing, a push and an ear, from
      both taking a place, and these are a try and a deed, on the lock and on its door. Acceptance: every way of getting one
      lock open is one press inside one row, which names the door, in every dress; the aim's own way keeps its row |
      the lead, 31 December, looking at the pictures of OR-13798
    How: in the engine, as a thing's acts are behind its look where a place has too many rows (Gathering.folds, ThingAsked),
      the lock and its door read as one thing
    Spec: test/small/lock-row.test.ts
    In: one lock
    Test: has one row, which names its door, and asks for each way of getting it open at one press
    Test: leaves the aim its own row for the way it goes on by
    Status: closed (31 Dec, one-lock-1231): all that is done to a barred way and to the lock on it is behind one row that
      names the door ("The corn-store door…"), where there are two acts or more, on the page and in every dress (LockRow, a
      pass of FourSeats). It asks for each at one press, under how the door is barred. The aim's gold, the act that takes an
      aim up and what is begun keep their own rows. A riddle on a door, which has a page of its own, is not among them
    When: M22-beta, Game

  @OR-13761 @P2 @requirement
  Scenario: A fight has fewer places to look, in every dress
    Wanted: A fight has the most to look at of any page. In the Spectrum it has ten boxes at a desk and nine on a phone, and
      six facts said twice; painted, seven and nine, with two said twice at a desk and seven on a phone (whom each foe is
      about to strike, and for how much, once in the order of the turns and once under the foe). On a phone it comes to be
      read 1.1 seconds after the press. Acceptance: each fact of a fight said once; the boxes and the facts said twice lower
      in both dresses at both sizes, by looks-census, and their ratchets with them; the foes still the picture of a fight |
      the count of OR-13797, 31 December (DR-631; asks/2026-12-30-learn-from-the-spectrum.md)
    How: looks-census --list names each box and each fact said twice
    Status: open (31 Dec)
    When: M22-beta, Game

  @OR-14111 @P2 @requirement
  Scenario: The menu's row stands in the lookbook beside two closer ones, in every state it has
    Wanted: "a _tiny_ pass over the menu action item as a component. Maybe think about it in the lookbook. We could experiment
      with a more compact layout" | the owner, 31 December (asks/2026-12-31-a-row-a-classical-look-and-four-slots.md; DR-682)
    How: one page of the lookbook, on the engine's rows: today's row and two closer, each neutral, lit, shut, with an aside,
      with a cost and with a figure, at 1280 and 390. Acceptance: the page says how many lines four rows take in each; no
      state is told by colour alone; a thumb has 44 px or more; nothing in play is changed by it
    Spec: test/lookbook.test.ts
    In: the lookbook
    Test: shows the menu's row at four densities in every state it has, and no page of the game's has a density
    Status: closed (31 Dec, row-1231): lookbook/rows.html, with a fourth for play (DR-682). Four rows take 7.4 lines of the
      telling at 1280 as they are, 5.6 closer, 4 at a line each and 4.6 for play; at 390, 8.4, 7.3 and 6.9, for a finger's
      44 px holds there. The game has no switch for it
    When: M22-beta, Game

  @OR-14064 @P2 @requirement
  Scenario: By a mouse, the rows of a place and of a conversation touch, each little more than a line of the telling
    Wanted: "Currently a fan of the most compact but please do murderboard" | the owner, 31 December, of OR-14111's sheet
      (DR-682, amended)
    Spec: test/small/place-pane.test.ts
    In: the painted place at rest
    Test: stands its rows touching by a mouse, a wrapped one with more air, and a finger's height under a finger
    Status: closed (31 Dec, row-1231): 32 px a row for 46 and nothing between for 8, drawn and measured in
      test/row-spacing-browser. Four rows and all that is told stand in a window of 640 by 400, where the fourth had been out of it
    When: M22-beta, Game

  @OR-14112 @P2 @direction
  Scenario: A classical look, its telling a low band along the foot of the screen and its choices lines of it
    Wanted: "world log as a thin horizontal layer along the bottom where choices live, more or less inline with text and not
      differentiable from it; and conversation as a vertical aside" | the owner, 31 December (asks/2026-12-31-a-row-a-classical-look-and-four-slots.md;
      DR-682)
    How: three pages in the lookbook: a place, a talk, and a hall of the survival game, each drawn twice, its choices with
      their small mark and with none until lit. Acceptance: the owner has seen both and said which; a choice is reached by
      key, by thumb and by a reader that reads aloud in either; the rows are the engine's, four at most
    Note: both are drawn (31 Dec): the lookbook's classical.html, held by test/lookbook. What waits is the owner's choice.
      Left, should it become a dress: in a talk on a phone on its side a long answer is cut at a line with no sign of more
    Status: open (31 Dec)
    When: M22-gamma, Game
