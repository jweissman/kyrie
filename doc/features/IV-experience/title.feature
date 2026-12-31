# IV. Experience › Beginning.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: The title and Play

  Scenario: the embers varied: the fire's heart wanders, a few sparks go up together now and then
    Spec: test/features/interface/embers-varied.pin.test.ts
    In: Interface › The embers varied
    Test: sends a few sparks up together now and then, from one place, coming up out of the dark

  @OR-13361 @P2
  Scenario: puts no spark anywhere while it is seen, and brings no light at once
    Spec: test/small/ember-trials.test.ts
    In: the embers, tried in other motions
    Test: puts no spark anywhere while it is seen, and brings no light at once
    Sources: OR-13361 (the owner, 28 December: "It would be interesting to explore some motion design with the
      particles ... they could scatter and become stars, or fall to become rain/meteors"; DR-532,
      asks/2026-12-28-one-template-and-the-embers.md)
    Status: closed (28 Dec): the lookbook's fourth instrument (web/lookbook/embers-instrument.tsx): the game's one
      field of sparks alone on the flat dark, the fire's motion and five trials of the lookbook's (EmberTrial: stars,
      a sign's own stars, a sky turning, rain, stars and a meteor), each begun from the fire after a beat and given
      back at a press; the title's page with its embers in each (`lookbook/specimen.html#title/mono/-/-/-/-/stars`).
      The field has a seam for a motion (EmberField.motion); the stars were given to the game the same day
      (OR-13365, DR-533), the motions moved beside the field (EmberWay)

  @OR-13365 @P2
  Scenario: is the same every time, and the game is given the stars alone, by the engine's hint
    Spec: test/small/ember-trials.test.ts
    In: the embers, tried in other motions
    Test: is the same every time, and the game is given the stars alone, by the engine's hint
    Sources: OR-13365 (the owner, 28 December: "Build star passage"; DR-533,
      asks/2026-12-28-the-star-passage.md)
    Status: closed (28 Dec): New Game lets the title's fire go into a sky. The engine says so
      (PageHints.backdrop: embers on the title, the sky on New Game's page and the making's), the frame draws it, and a motion reaches the field by no other way; the title's veil is drawn up off the sparks and let
      down again on the way back; Back gives them to the fire

  Scenario: offers New Game alone with nothing kept; New Game and Continue over a kept game
    Spec: test/features/interface/play.pin.test.ts
    In: Interface › Ways in
    Test: offers New Game alone with nothing kept; New Game and Continue over a kept game

  Scenario: then asks one thing: create a character, or a new life at once, never which map (OR-1271)
    Spec: test/features/interface/play.pin.test.ts
    In: Interface › Ways in
    Test: then asks one thing: create a character, or a new life at once, never which map (OR-1271)

  Scenario: pauses a game with two ways, both of Options: back to it, or Save and quit to the title
    Spec: test/features/interface/play.pin.test.ts
    In: Interface › Ways in
    Test: pauses a game with two ways, both of Options: back to it, or Save and quit to the title

  Scenario: knows the terminal's kept game, and refuses one it cannot open
    Spec: test/features/interface/play.pin.test.ts
    In: Interface › Ways in
    Test: knows the terminal's kept game, and refuses one it cannot open

  Scenario: A life begun with nothing named begins in every client where the page's new life at once begins, by creation
    Spec: test/set-out-unnamed.test.ts
    In: a life begun with nothing named
    Test: is the page's own new life at once, in the terminal and the runner alike
    Sources: OB-21 (ar05-1201); a life scripted --as keeps its fixed start (the lead's ruling)

  @OR-4850 @P1 @requirement
  Scenario: offers New Game and Continue, in that order, Continue only with a life to continue
    Spec: test/features/interface/title-four.pin.test.ts
    In: Interface › The title's two
    Test: offers New Game and Continue, in that order, Continue only with a life to continue
    Status: closed (30 Nov, title-1130): the owner's play, 30 November, night ("Title still has too many options …
      'Encyclopedia' shouldn't be a fake menu action item but just a book icon by itself, down near the Rail … options
      could become a tool/hammer … New and Continue should be the stars of the show. Quit … safe to remove it"): the
      title's rows are New Game and Continue, larger than any menu's; Options (a hammer) and the encyclopedia (a book)
      are the engine's rail (OpeningPages.rail), drawn at the corner by both clients (the Spectrum's as cells of its
      graphics in the console line); Quit is the terminal's own (TerminalPlay.quit)

  Scenario: is drawn as those rows and its rail's three marks, and nothing else to press
    Spec: test/features/interface/title-four.pin.test.ts
    In: Interface › The title's two
    Test: is drawn as those rows and its rail's three marks, and nothing else to press

  Scenario: takes Quit honestly where it is still offered: the game put away, kept, and a way back to the title
    Spec: test/features/interface/title-four.pin.test.ts
    In: Interface › The title's two
    Test: takes Quit honestly where it is still offered: the game put away, kept, and a way back to the title

  Scenario: gives the title its rows, rail and hints: the ways in, Options and the encyclopedia, over the embers, its name
    Spec: test/features/interface/engine-pages.pin.test.ts
    In: Interface › Pages the engine draws
    Test: gives the title its rows, rail and hints: the ways in, Options and the encyclopedia, over the embers, its name

  Scenario: is drawn by the page as the engine gives it, no row of the page's own
    Spec: test/features/interface/engine-pages.pin.test.ts
    In: Interface › Pages the engine draws
    Test: is drawn by the page as the engine gives it, no row of the page's own

  Scenario: is asked in the terminal by the same rows, and the terminal's own way out after them
    Spec: test/features/interface/engine-pages.pin.test.ts
    In: Interface › Pages the engine draws
    Test: is asked in the terminal by the same rows, and the terminal's own way out after them

  Scenario: carries its act, the engine's, on every page before play
    Spec: test/small/page-acts.test.ts
    In: a row before play
    Test: carries its act, the engine's, on every page before play

  Scenario: sets what its act names, never what its id says
    Spec: test/small/page-acts.test.ts
    In: a row before play
    Test: sets what its act names, never what its id says

  Scenario: is done by its act in both of the page's clients alike
    Spec: test/small/page-acts.test.ts
    In: a row before play
    Test: is done by its act in both of the page's clients alike

  Scenario: asks every page of the beginning with a row, or says that it waits
    Spec: test/features/interface/the-beginning-says-how.pin.test.ts
    In: Interface › The beginning says how to go on
    Test: asks every page of the beginning with a row, or says that it waits

  Scenario: draws them so on the page: the title's rows, and the wait's row and words
    Spec: test/features/interface/the-beginning-says-how.pin.test.ts
    In: Interface › The beginning says how to go on
    Test: draws them so on the page: the title's rows, and the wait's row and words

  Scenario: draws each page of the opening with its way on, or the answers to whoever is met
    Spec: test/features/interface/the-beginning-says-how.pin.test.ts
    In: Interface › The beginning says how to go on
    Test: draws each page of the opening with its way on, or the answers to whoever is met

  Scenario: is asked so in the terminal: the title's rows numbered, and the wait said
    Spec: test/features/interface/the-beginning-says-how.pin.test.ts
    In: Interface › The beginning says how to go on
    Test: is asked so in the terminal: the title's rows numbered, and the wait said

  Scenario: holds nothing on the title, how a game begins, creation's rows or the opening's Continue
    Spec: test/features/interface/play.pin.test.ts
    In: Interface › No long presses on the way in
    Test: holds nothing on the title, how a game begins, creation's rows or the opening's Continue

  Scenario: takes every press at once, a quick second tap on the page just drawn among them
    Spec: test/features/interface/play.pin.test.ts
    In: Interface › No long presses on the way in
    Test: takes every press at once, a quick second tap on the page just drawn among them

  Scenario: blows by one cycle of breath, gust and lull that crosses the dark from the left
    Spec: test/features/interface/embers-wind.pin.test.ts
    In: Interface › The title's embers in the wind
    Test: blows by one cycle of breath, gust and lull that crosses the dark from the left

  Scenario: carries the near sparks further than the far, and none at all for less motion
    Spec: test/features/interface/embers-wind.pin.test.ts
    In: Interface › The title's embers in the wind
    Test: carries the near sparks further than the far, and none at all for less motion

  Scenario: is played only while the engine is starting, once a session, never to less motion
    Spec: test/features/interface/identity-stabs.pin.test.ts
    In: Interface › The studio's stab, a seal and then a cover
    Test: is played only while the engine is starting, once a session, never to less motion

  Scenario: is decided by the page's first words of script by the engine's rule itself, which begin the engine there
    Spec: test/features/interface/identity-stabs.pin.test.ts
    In: Interface › The studio's stab, a seal and then a cover
    Test: is decided by the page's first words of script by the engine's rule itself, which begin the engine there

  @OR-4851 @P1 @requirement
  Scenario: draws the mage's figure in one ink, the studio's name and the game's in a ring about him
    Spec: test/features/interface/identity-stabs.pin.test.ts
    In: Interface › The studio's stab, a seal and then a cover
    Test: draws the mage's figure in one ink, the studio's name and the game's in a ring about him
    Status: closed (30 Nov, title-1130): the owner, 30 November ("The wizard is aces; we should make that the entire
      studio stab (Westernesse guy, maybe some juice around some of it)"): one stab for both clients. Made again 28
      December (OR-11139): the prism he was drawn in gone, a ring struck about him

  Scenario: strikes the seal about the wizard, puts it out, and has him the figure of the cover
    Spec: test/features/interface/identity-stabs.pin.test.ts
    In: Interface › The studio's stab, a seal and then a cover
    Test: strikes the seal about the wizard, puts it out, and has him the figure of the cover

  Scenario: moves every part by its opacity and transform alone, which no script beneath it can hold
    Spec: test/features/interface/identity-stabs.pin.test.ts
    In: Interface › The studio's stab, a seal and then a cover
    Test: moves every part by its opacity and transform alone, which no script beneath it can hold

  Scenario: cuts to the title whole: nothing of its name, rows or rail rises, fades or comes after another
    Spec: test/features/interface/first-seconds.pin.test.ts
    In: Interface › The first five seconds
    Test: cuts to the title whole: nothing of its name, rows or rail rises, fades or comes after another

  Scenario: fades only the embers up from the dark behind it, and hides the page under the stab
    Spec: test/features/interface/first-seconds.pin.test.ts
    In: Interface › The first five seconds
    Test: fades only the embers up from the dark behind it, and hides the page under the stab

  Scenario: offers nothing it cannot yet use: its two rows at most and the rail's three marks, each a way somewhere
    Spec: test/features/interface/first-seconds.pin.test.ts
    In: Interface › The first five seconds
    Test: offers nothing it cannot yet use: its two rows at most and the rail's three marks, each a way somewhere

  Scenario: draws the embers on a flat dark, with no light at all behind them
    Spec: test/features/interface/embers-particles.pin.test.ts
    In: Interface › The embers, a field with depth
    Test: draws the embers on a flat dark, with no light at all behind them

  @OR-4853 @P2 @direction
  Scenario: lets heat rise and cool: the hot quicker, each slowing, paling to blue-white and going out
    Spec: test/features/interface/embers-particles.pin.test.ts
    In: Interface › The embers, a field with depth
    Test: lets heat rise and cool: the hot quicker, each slowing, paling to blue-white and going out
    Status: closed (30 Nov, title-1130): the owner, 30 November, night ("explore a few different effects"; "do a
      murderboard yourself"): five fields built and set side by side on the title at 1366×650 and 390×844, a still and
      two seconds' exposure each (as they were; slower; fewer and larger; wind-borne; a breathing glow at the edge of
      sight); the slower kept (EmberField's account), the others deleted

  Scenario: gives the dark depth: the near larger, brighter and quicker, most far; a few sparks thrown up fast
    Spec: test/features/interface/embers-particles.pin.test.ts
    In: Interface › The embers, a field with depth
    Test: gives the dark depth: the near larger, brighter and quicker, most far; a few sparks thrown up fast

  Scenario: is the same every time, and cheap: a minute of a desk's field stepped in well under a frame a second
    Spec: test/features/interface/embers-particles.pin.test.ts
    In: Interface › The embers, a field with depth
    Test: is the same every time, and cheap: a minute of a desk's field stepped in well under a frame a second

  Scenario: stops while the page is put away and goes on where it was, never leaping
    Spec: test/features/interface/embers-seen.pin.test.ts
    In: Interface › The embers drawn only while seen
    Test: stops while the page is put away and goes on where it was, never leaping

  @OB-17 @P1 @requirement
  Scenario: M22's first phase is done only when several cold-play reports in a row are positive (the…
    Wanted: M22's first phase is done only when several cold-play reports in a row are positive (the owner, 17
      November evening): a cold player has no code or register, plays a representative generated first hour, reports
      boredom and why
    Status: open (19 Nov, re-checked)
    How: six cold-play reports since, none positive: 6, 6, 6.5, 6.5, 5, 6 out of 10 (mission-22/cold, cold plays 2–7);
      the last two ended in sudden deaths (SI-01, CB-03)
    When: M22, lead

  @OR-133 @P1 @requirement
  Scenario: Stories made plain on the page
    Wanted: Stories made plain on the page: the brief's Story/Incident block for an authored title and problem line
      (adventure-structure-brief.md); a story-begins marker on the page for the atlas review (split from OR-74, 20
      November)
    Status: open (20 Nov)
    When: M22

  @OR-2082 @P1 @requirement
  Scenario: The owner's reading aloud of the roadside vignettes (FM-03's Gate 2)
    Wanted: The owner's reading aloud of the roadside vignettes (FM-03's Gate 2): who, what is at risk and what the
      offered act attempts, intelligible before the choice; "not yet" on 25 November ("I'm still being bounced off the
      ui/experience/content with multiple issues every time I play") | FM-03, closeout.md
    Spec: test/small/road-meeting-words.test.ts
    In: the meetings on the road in, before the choice
    Test: are each told whole, naming whom the company meets
    Status: closed (16 Dec, the lead's drill-down): who, what is at risk and what the act attempts held for every meeting on the road in, by the words' pin; open only on the owner's reading aloud, which no longer gates (the owner, 7 December: humans are never the gate; a person's reading, when it comes, is evidence to file, never the close)
    How: a requirement, the owner's acceptance; read again when play stops bouncing. The words themselves are pinned
      (test/small/road-meeting-words)
    When: M22

  @OR-677 @P1 @requirement
  Scenario: Every new life in the reference game (the owner's playtest, 25 November)
    Wanted: Every new life in the reference game (the owner's playtest, 25 November): play still feels chaotic and
      overburdened; once a world starts it is unclear how to reach the dungeon, if there is one; and a site reached
      with a party is over in seconds, with one fight. Wanted: every new life begins in the reference game's
      settlement (OR-640: only a forest country's first town is one), its dungeon plain from the town, and an
      expedition there more than one fight | doc/design/playtest-2026-11-25.md (archived: docs-prune-2026-12-28)
    Spec: test/fresh-seeds.test.ts
    In: a new life's world
    Test: always begins in the reference game's settlement, with the way down findable in its woods
    Status: closed (16 Dec, the lead's drill-down): each of its three wanted held, each spec green on main's nightly: every new life begins in the reference game's settlement (test/fresh-seeds, six fresh draws); its dungeon plain from the town, every life led by gold into the deep within a dozen acts (test/features/world/gold-to-the-deep.pin); an expedition more than one fight, down, out, rested and down again (test/features/world/the-reference-loop.pin). "Chaotic and overburdened" is the four rows' and the seam's (OR-8098, OR-8671)
    When: M22-beta, World

  @TO-03 @P1 @direction
  Scenario: The studio stab, the title and creation as one designed passage
    Wanted: The studio stab, the title and creation as one designed passage: a few composed seconds of deliberate
      timing, typography and image flowing into the title and the title into creation; skippable; reduced motion
      respected **Partly:** studio mark, title and setting out as one passage under the title's sky with opacity fades
      only (0e56d865, look-7, IG-12); creation still cards plus Continue: the interaction research's
    Status: open (20 Nov, tribunal)
    How: held, unpinned: studio mark, title and setting out as one passage under the title's sky with opacity fades
      only (0e56d865, look-7, IG-12; test/steady-start-browser holds no slide, scroll or wipe, not the passage's
      timing); the mark plays whole (test/studio-mark-browser.test.ts:52-71). 25 Nov (title-1125): the stab's lights
      in the Atlas tones on neutral towers (OR-528), the title's emblem and line (OR-529), and the embers on one clock
      from the title into creation's first page, going out as its painting comes up (OR-530; the sky's own stars
      OR-535). Open: creation still cards plus Continue; the proof wanted is a CI browser recording with reduced
      motion on and off, its sheets checked in (the S1-3 phone frames are only in /var/tmp/kyrie/m22/rec-s13/phone)
    When: M21, aesthetic

  @TO-06 @P1 @requirement
  Scenario: Evaluated as one experience at desktop and tablet, by keyboard, touch and reduced motion, with…
    Wanted: Evaluated as one experience at desktop and tablet, by keyboard, touch and reduced motion, with the
      transitions watched in motion and not only screenshotted; beautiful at rest and in motion **Partly:** taken up
      by the interaction research (timing, focus, touch, keyboard, reduced motion, repetition, recordings), whose
      first find, key repeat sending three commands, is IG-17
    Status: open (19 Nov, re-checked)
    How: no evaluation of the whole as one experience at desktop and tablet, by keys, touch and reduced motion, is
      recorded after the interaction research's first find (IG-17); doc/architecture/mission-22/recordings/s1-3-opening.md (archived: docs-compact-2026-12-28) covers the
      opening by keys and touch only, without reduced motion. Wants the lead's browser lane or the owner's eye
    When: M21, aesthetic

  @FH-01 @P2 @requirement @deferred
  Scenario: No person has accepted the first hour
    Wanted: No person has accepted the first hour: PD-14's five cold players have never been run
    Status: deferred (20 Nov, the owner's ruling)
    How: no human player recruited while the experience breaks quickly ("it doesn't make sense to recruit human
      players while the experience is still this miserable. It may be months or years before we're ready for that");
      the owner plays meanwhile, and the work is burning down what the owner and the robot plays report until the
      owner's own play stops meeting gamebreakers (Gate 1). A gate, not a defect: it returns when Gate 1 holds. Was:
      P0, open (19 Nov): one independent human session after AT-07's steps 1 to 4
    Sources: PD-14, BRF-01, BRF-14, BRF-40, opening-brief §5, opening-design.md, H status, M19 closure §1,
      mem:m20-owner-before-closure §6
    When: M21, owner

  @IG-20 @P2 @requirement
  Scenario: The buttons' feel unasserted
    Wanted: The buttons' feel unasserted: the three states (rest, lit, pressed) differ on each surface (title,
      creation, scene, talk, fight), the hit area is generous (at least 44 px), and the press shows at once, measured
      in a browser spec rather than stills; then the owner's feel of them (Gate 2) (split from IG-16, 20 November)
    Status: open (20 Nov) Awaiting the owner's feel (closeout.md); its engineering half split as OR-180 · **25 Nov,
      the owner's reading: not yet** ("I'm still being bounced off the ui/experience/content with multiple issues
      every time I play"); held open, read again when play stops bouncing
    When: M22, aesthetic

  @OR-1270 @P2 @requirement
  Scenario: The studio's stab passes too quickly to carry weight
    Wanted: The studio's stab passes too quickly to carry weight: drawn out, it would give the opening a moment, and
      could cover the first frame's asynchronous loading, so that it ends when the game is ready rather than by a
      clock | The owner's playtest, 26 November, night
    Status: open (26 Nov); 30 Nov (title-1130): the stab is now the wizard alone (OR-4851), 3.5 s by a clock, the
      dark held its last 0.6 s
    When: M22-beta, Game

  @OR-2255 @P2 @requirement
  Scenario: The engine begun at the first paint, measured where it matters
    Wanted: The engine begun at the first paint, measured where it matters: its 20 MB now come in beside the page's
      own 5 MB from the first frame, where they had come after; on a slow connection the title might come later for
      it, and on Pages neither the time to the title nor the time to the country drawn ahead has been measured since.
      Measured here: idle sooner at full speed (13.7–14.1 s cold against 14.4–14.7) and warm at a quarter of it, but
      later cold at a quarter of the speed (16.8–18.2 s against 15.9–16.6), the worker's reading contending with the
      page's | OR-2252's making, 28 November
    Status: open (28 Nov)
    How: acceptance: on Pages, and under a throttled network (Chromium's Slow 4G), the time from the address to the
      title's ways in and to the engine's idle, with the worker begun at the first paint and after the page's script,
      written here; begun later again if the title comes later for it
    When: M22-beta, Instruments

  @OR-290 @P2 @requirement
  Scenario: FM-01's remainder
    Wanted: FM-01's remainder: record the way in frame by frame on the deployed build (remounts, opacity animations,
      background loading, competing transitions) from the title through creation into the opening; then name the
      title's remaining weaknesses, refined not redesigned, each a row of its own | FM-01, 24 Nov
    Status: open (24 Nov)
    When: M22-beta, the page

  @TO-05 @P2 @direction
  Scenario: A vocabulary of exceptional responsive interactions with particular things (a lock's…
    Wanted: A vocabulary of exceptional responsive interactions with particular things (a lock's mechanism, an
      armillary sphere, an instrument, an architectural mechanism): read-only projections of engine state and the
      player's focus, committed through the engine; rare moments in a painterly game, not 3D for every object
    Status: open (19 Nov, re-checked)
    How: the observatory (TO-04) is the one exceptional responsive interaction; none yet for a lock's mechanism, an
      armillary sphere or an instrument
    When: M22, aesthetic

  @OR-2254 @P3 @direction
  Scenario: The stab's prism turned by the start-up's own stages
    Wanted: The stab's prism turned by the start-up's own stages: its turns are timed (from 1.3 s, 0.7 s apart), not
      turned as the engine's worker is begun, its parsed texts opened, its rules read and the catalog answered; turned
      by them, the stab would say what is being done, and a start slower than the stab would show its prism part
      turned | OR-2252's making, 28 November (Kyr's console then; the console went with the Kyr studio's mark, OR-4851)
    Status: open (28 Nov); 30 Nov (title-1130): carried from the console's four facets to the wizard's prism
    How: a direction; acceptance: the worker says each stage as it is done, the page turns the prism a layer for each
      that is done while the stab plays (never holding the stab for one), and a spec over the order
    When: M22-beta, Game

  @OR-2442 @P3 @direction
  Scenario: The embers on the title and in creation stand against a plain light
    Wanted: The embers on the title and in creation stand against a plain light; a volumetric fog behind them would
      set them off (the owner, 29 November: "Maybe some volumetric fog could set off the embers better than a simple
      light") | the owner, 29 November
    Status: open (29 Nov)
    How: acceptance: the embers' field (press-1128's canvas particles) drawn before a slow fog, still where motion is
      reduced, held under its frame budget (the embers' 0.2–0.3 ms a frame and the fog's together under 1 ms at 1280),
      looked at on a contact sheet and a short frame sequence
    When: M22-beta, Game

  Scenario: is a book on the title's rail, the engine's row with its own act, beside Options and never one of the rows
    Spec: test/features/interface/encyclopedia-four.pin.test.ts
    In: Interface › The encyclopedia, brought back subtly
    Test: is a book on the title's rail, the engine's row with its own act, beside Options and never one of the rows

  Scenario: sets out a book's subjects as cards, most urgent first, each opened here, and back to the books
    Spec: test/features/interface/encyclopedia-four.pin.test.ts
    In: Interface › The encyclopedia, brought back subtly
    Test: sets out a book's subjects as cards, most urgent first, each opened here, and back to the books

  Scenario: gives each calling its page a page deep in the frame, drawn by both clients
    Spec: test/features/interface/encyclopedia-four.pin.test.ts
    In: Interface › The encyclopedia, brought back subtly
    Test: gives each calling its page a page deep in the frame, drawn by both clients

  Scenario: changes nothing in play: the encyclopedia stays unearned there until a library is stood in
    Spec: test/features/interface/encyclopedia-four.pin.test.ts
    In: Interface › The encyclopedia, brought back subtly
    Test: changes nothing in play: the encyclopedia stays unearned there until a library is stood in

  @OR-2518 @P2 @requirement
  Scenario: press-1128's ember field looked at against the owner's no wavy lights
    Wanted: press-1128's ember field (turbulence of a few slow waves, the wind's gusts, sparks thrown up as streaks)
      looked at against the owner's "No wavey lights" of 29 November: OR-2510's ratchet exempts the embers as
      particles, and the field's waves and streaks may read as the wavy lights the owner saw
    Status: open (29 Nov)
    How: look at the title and creation on a frame sequence and quieten the field's waves if they read as light moving
    Sources: OR-2510's remainder, 29 November
    When: M22-beta, Game

  @OR-2901 @P3 @direction
  Scenario: The encyclopedia's other three cards open pages in the frame, as the callings' does
    Wanted: The encyclopedia's other three cards open pages in the frame, as the callings' does: from the title's
      four, Wonders, Ancestries and Perks open their chapters of the static encyclopedia apart (a new tab), while
      Callings opens the engine's pages in the one frame; a reader moves between two kinds of page
    Spec: test/features/interface/encyclopedia-four.pin.test.ts
    In: Interface › The encyclopedia, brought back subtly
    Test: opens the ancestries and the perks in the frame, each a chapter and each thing a page
    Status: closed (13 Dec): the Ancestries and the Perks open their chapters in the one frame as the Callings do
      (BookPages: each a chapter of its things from the catalog, each thing's page a page deep, the pages either side
      and the way back), on the page and on the Spectrum; a people's page its six, what it is born with and its
      account (CreationEntries.people), a perk's what it is, what it buys and its family by what it is about. The
      encyclopedia walk at 1280 and 390 looked at, painted and in the Spectrum. The Wonders split to OR-8440
    How: the peoples' pages from the catalog's entries as creation's book draws them (CreationEntries.people), the
      perks' from the catalog's perks, the wonders' from the item catalog, each a BookPages leaf both clients draw
    Sources: callport-1129, porting OR-2514 onto main (29 Nov)
    When: M22-beta, Game

  Scenario: is the engine's rows: Options, with Save and quit in it, and A new life held over a life in play
    Spec: test/features/interface/way-out.pin.test.ts
    In: Interface › The way out of play
    Test: is the engine's rows: Options, with Save and quit in it, and A new life held over a life in play

  Scenario: asks once: a new life let go of by the hold opens how it begins, which asks nothing of it again
    Spec: test/features/interface/way-out.pin.test.ts
    In: Interface › The way out of play
    Test: asks once: a new life let go of by the hold opens how it begins, which asks nothing of it again

  Scenario: is opened by its quiet mark, the engine's row, drawn in play alone and never among the four
    Spec: test/features/interface/way-out.pin.test.ts
    In: Interface › The way out of play
    Test: is opened by its quiet mark, the engine's row, drawn in play alone and never among the four

  Scenario: lets Escape pass in the Spectrum where its screen has no way back of its own, to the page's
    Spec: test/features/interface/way-out.pin.test.ts
    In: Interface › The way out of play
    Test: lets Escape pass in the Spectrum where its screen has no way back of its own, to the page's

  @OR-4855 @P2 @requirement
  Scenario: Options keeps a Save and quit a browser has no use for
    Wanted: Options keeps a Save and quit a browser has no use for: the title's Quit went for that reason (the
      owner, 30 November, night: Quit "makes little sense in a browser game … safe to remove it"; OR-4850), and a
      game's Options (OpeningPages.options; the foot of the party's aside until OR-11377) still offers Save and quit, which puts the game away to a page that
      says it may be closed; the game is kept as each act is done, so the row does nothing a closed tab would not
    Status: open (30 Nov, title-1130)
    How: drop it from Options in the browser (the terminal keeps its own way out); the closed page with it if
      nothing else leads there; test/features/interface/way-out.pin holds the page's rows
    When: M22-beta, Game

  @OR-7765 @P2 @direction
  Scenario: The studio stab and the title one continuous field of embers
    Wanted: The studio stab and the title continuous, the embers begun on the stab and kept; a tiny first stab as the
      studio's identity (a player's default "made with <3 in kyrie"); a tiny wizard icon replays the stab; the embers
      intensified, transformed and varied | the owner, 6 December (asks/2026-12-06-studio-stab-embers.md (archived: docs-decisions-2026-12-28))
    Status: open (7 Dec, register-1207)
    How: a contact sheet of the stab into the title
    When: M22-beta, Game

  @OR-7940 @P2 @requirement
  Scenario: Embers hot, quick and alive
    Wanted: The embers hotter and faster, rising quickly and dispersing, distinctly alive, never lingering; a short
      gradient from the bottom, warm light to the void; never so far up the screen as to distract from the inputs |
      the owner, 6 December
    Status: open (7 Dec)
    When: M22-beta, Game

  Scenario: lets the fire's heart wander slowly along the foot of the dark, the sparks born about it
    Spec: test/features/interface/embers-varied.pin.test.ts
    In: Interface › The embers varied
    Test: lets the fire's heart wander slowly along the foot of the dark, the sparks born about it

  Scenario: sends a few sparks up together now and then, from one place, coming up out of the dark
    Spec: test/features/interface/embers-varied.pin.test.ts
    In: Interface › The embers varied
    Test: sends a few sparks up together now and then, from one place, coming up out of the dark

  Scenario: is the same field from the same seed
    Spec: test/features/interface/embers-varied.pin.test.ts
    In: Interface › The embers varied
    Test: is the same field from the same seed

  @OR-8372 @P2 @requirement
  Scenario: The embers alive: wind, flicker, snap, heat; and the tiny gradient at the foot
    Wanted: The title's embers motion-designed: gusts of wind, flicker, the snap of a spark, intensity and heat, mobile and powerful, still nothing behind the title (no glow, no band); the owner's earlier tiny gradient at the bottom tried and judged against distraction. Acceptance: the embers looked at in motion; the frame budget held | the owner's playtest, 12 December, night (asks/2026-12-12-playtest-night.md (archived: docs-decisions-2026-12-28))
    Status: open (12 Dec)
    When: M22-beta, Game

  @OR-8440 @P3 @direction
  Scenario: The Wonders open their chapter in the frame, as the other three do
    Wanted: From the title's four, the Wonders still open their chapter of the static encyclopedia apart (a new tab): the catalog of a life's making holds no wonders. Their chapter and each wonder's page drawn in the one frame from the item catalog's wonders, as BookPages draws the ancestries, the callings and the perks. Split from OR-2901 (closed 13 December) | the lead, 13 December
    Spec: test/features/interface/encyclopedia-four.pin.test.ts
    In: Interface › The encyclopedia, brought back subtly
    Test: opens Wonders and each wonder in the frame, drawn by both clients
    Status: closed (15 Dec): the Referee’s Guide’s Wonders card opens the generated Wonders chapter in the one
      frame; its sections open there, and every wonder is a leaf drawn by the painted page and the Spectrum
    When: M22-beta, Game

  Scenario: opens Wonders and each wonder in the frame, drawn by both clients
    Spec: test/features/interface/encyclopedia-four.pin.test.ts
    In: Interface › The encyclopedia, brought back subtly
    Test: opens Wonders and each wonder in the frame, drawn by both clients

  Scenario: opens the ancestries and the perks in the frame, each a chapter and each thing a page
    Spec: test/features/interface/encyclopedia-four.pin.test.ts
    In: Interface › The encyclopedia, brought back subtly
    Test: opens the ancestries and the perks in the frame, each a chapter and each thing a page

  Scenario: asks which book first, the referee's guide once a life has gone past its first few scenes, in both clients
    Spec: test/features/interface/encyclopedia-four.pin.test.ts
    In: Interface › The encyclopedia, brought back subtly
    Test: asks which book first, the referee's guide once a life has gone past its first few scenes, in both clients

  @OR-8654 @P1 @requirement
  Scenario: The title with character: motion, depth and juice, tried
    Wanted: "the title page needs a lot more character": motion design that is never garish; embers multiplied, or
      several effects lashed together to suggest elemental chaos; three.js tried lightly for depth in the rows and the
      rail, in things the rest of the game can take up; and little upgrades kept coming. Tried as small experiments,
      each looked at in a contact sheet and kept or dropped, within the rule of no lights or glow behind the title
      | the owner, 15 December (asks/2026-12-15-playtest-evening.md (archived: docs-decisions-2026-12-28))
    Status: open (15 Dec)
    When: M22-beta, Game

  @OR-8688 @P2 @direction
  Scenario: A heroic title as the menu's laboratory
    Wanted: "a version with a huge stylized \"westernesse.\" hero text and centered menu items; ... a 'heroic' version of the
      menu action item rack that's extra large and centered ... a good lab for m22": built beside the standing title as an
      engine hint, compared on contact sheets; it amends "the title has no hero wordmark" (29 November) for the
      experiment, the standing ruling kept until the owner chooses | the owner, 17 December (asks/2026-12-17-cleanse-title.md (archived: docs-decisions-2026-12-28))
    Spec: test/features/interface/engine-pages.pin.test.ts
    In: Interface › Pages the engine draws
    Test: gives the title its rows, rail and hints: the ways in, Options and the encyclopedia, over the embers, its name
    Status: closed (17 Dec, title-1217): made the title, not a version beside it (the owner: "don't create feature flags or gate on human verification -- just adjust main to the new style if you think it's better"): the engine's hint heading: 'hero', "westernesse." across the middle and a large centred rack, looked at 1280x800, 1920x1080 and 390x844; AGENTS.md's ruling replaced
    When: M22-beta, Game

  @OR-8690 @P2 @direction
  Scenario: The hero title worth its place
    Wanted: "The new hero title needs some work. Even 'large' menu action items should not have different typefaces or styling (if they're always small caps in the game it should be the same here). The title is underwhelming somehow": the rack's styling mended the same day (the rows' one face and small caps, only larger); what would make the title land is a design question, its composition, scale and motion within the rulings (no light behind it) | the owner's play, 17 December, evening (asks/2026-12-17-playtest-title-tethys.md (archived: docs-decisions-2026-12-28))
    Status: open (17 Dec)
    When: M22-beta, Game

  @OR-8725 @P2 @requirement
  Scenario: The title as a product identity, its sigil each world's own
    Wanted: "The title still needs some significant design thinking to bring it together. I'm not sure the title needs to
      be so large; or at least we could consider some artful treatment of the text to make it feel more like a product
      identity. In general it would be nice to only show the 'Westernesse' prism-mage for Westernesse itself, not Tethys
      (or eventually Cosmopolite)". The name's treatment designed as an identity (looked at by contact sheet), and the
      prism-mage shown only for Westernesse, each world its own sigil or none | the owner's playtest, 18 December, night (asks/2026-12-18-playtest-night.md (archived: docs-decisions-2026-12-28))
    Status: open (18 Dec)
    When: M22-beta, Game

  Scenario: answers a rail press during the reveal as its own way, so one click opens the encyclopedia
    Spec: test/features/interface/first-seconds.pin.test.ts
    In: Interface › The first five seconds
    Test: answers a rail press during the reveal as its own way, so one click opens the encyclopedia

  @OR-9684 @P2 @direction
  Scenario: The title's choreography: the atmospheric field first, then the identity and the choices together
    Wanted: "Revisit the title's choreography explicitly. The existing specification cuts to a fully composed title
      before its embers fade in; the owner's new preferred experiment establishes the atmospheric field first, then
      reveals the identity and choices together. The embers should appear intentional and alive from the earliest
      drawable frames, without waiting for world initialization. Presentation must never obstruct command readiness or
      produce a long mandatory transition. Retain an excellent static composition where motion is unavailable." Tried
      beside the standing cut (OR-4852, closed 30 November) as an experiment, compared on contact sheets and in motion;
      the ruling amended only when the owner chooses. Acceptance: the embers drawn on the first frame the page can draw,
      before the engine has answered; a row pressable as soon as the engine is ready, whatever the reveal is doing; the
      reduced-motion composition looked at | the owner, 23 December (asks/2026-12-17-design-threads.md)
    Status: open (23 Dec)
    How: the embers' field (OR-8372, OR-8654) drawn by the page shell before the worker boots; the reveal an engine
      hint, so every client times it alike; no light behind the title
    When: M22-gamma, Game

  @OR-11138 @P2 @direction
  Scenario: The title as an edition: a plate, the name under it, its line down the side
    Wanted: The game's name drawn as an identity, a royal stamp or the masthead of a pulp serial ("Vol 1 | Iss 1"
      somewhere on it), and "A History of Emprise" set down its left side (vertical-rl) in place of under it; tried as
      several compositions side by side at 1280 and 390, one kept | the owner, 28 December
      (asks/2026-12-24-title-as-an-edition.md, DR-399)
    Spec: test/title-restraint-browser.test.ts
    In: the title, its name and its ways in
    Test: has its name over its ways in and nothing else at ${w}×${h}
    Status: closed (28 Dec): eleven studies at both sizes (a line beside the old name, a masthead, stamps with and without
      their teeth); kept, after the owner's "maybe we lose the corrugated stamp guttering": an engraved plate straight to
      its edge, the game's wizard in the middle of its rays, Vol. 1 and Iss. 1 in its corners (Identity.edition), the name
      under it as wide as the plate and the ways in under both; the tower's sigil gone. Superseded (27 Dec, OR-12571):
      the title is its name and its ways in, and the plate became the cover of the studio's stab (OR-12572)

  @OR-11139 @P2 @direction
  Scenario: The studio's stab made again
    Wanted: The stab before the title made new ("the studio stabs too which seem a bit tired to me now"), of a piece with
      the title it goes out into | the owner, 28 December (asks/2026-12-24-title-as-an-edition.md, DR-399)
    Spec: test/features/interface/identity-stabs.pin.test.ts
    In: Interface › The studio's stab, a seal and then a cover
    Test: strikes the seal about the wizard, puts it out, and has him the figure of the cover
    Status: closed (28 Dec): the wizard in one ivory, where he stands in the title's plate; the studio's name and the
      game's in a ring turning to rest about him; the ring goes, and the plate is cut to about him. The embers begun on
      the stab stay OR-7765's, the field before the identity OR-9684's

  Scenario: leaves the keys to an entry of the encyclopedia open over the Spectrum, which Escape puts away
    Spec: test/features/interface/way-out.pin.test.ts
    In: Interface › The way out of play
    Test: leaves the keys to an entry of the encyclopedia open over the Spectrum, which Escape puts away

  @OR-12571 @P2 @requirement
  Scenario: The title is the game's name and the ways in
    Wanted: "go back to very simple layout, it's currently too noisy and chaotic". The name, New Game and Continue under
      it, the rail's marks at the corner, and the embers under the words, in both dresses | the owner, 27 December
      (asks/2026-12-27-simple-title-and-a-world-that-answers.md)
    Spec: test/title-restraint-browser.test.ts
    In: the title, its name and its ways in
    Test: has its name over its ways in and nothing else at ${w}×${h}
    Status: closed (27 Dec, title-1227): the plate, the line down its side and the edition are off the page; the name and
      the ways in under it, in words with no box, about the middle of the screen, in the painted page and the Spectrum
      alike; the embers in the page's lower part alone

  @OR-12572 @P2 @requirement
  Scenario: The cover and its rays are a sequence of the studio's stab
    Wanted: "Some of those elements (rays, 'cover' styling) could go into a sequence for the studio stab though" | the
      owner, 27 December (asks/2026-12-27-simple-title-and-a-world-that-answers.md)
    Spec: test/features/interface/identity-stabs.pin.test.ts
    In: Interface › The studio's stab, a seal and then a cover
    Test: strikes the seal about the wizard, puts it out, and has him the figure of the cover
    Status: closed (27 Dec, title-1227): the seal about the wizard, the seal gone, then the cover of an issue about him
      where he stands, its rays opening, its name, number and line struck on it (IssueCover), in the 3.7 s the stab had

  Scenario: sets the cover as an issue: its number, its name, the wizard in the clear of his rays, and what the game is
    Spec: test/features/interface/identity-stabs.pin.test.ts
    In: Interface › The studio's stab, a seal and then a cover
    Test: sets the cover as an issue: its number, its name, the wizard in the clear of his rays, and what the game is

  @OR-13383 @P3 @requirement
  Scenario: A company stands across the title, their gazes going round whoever looks
    Spec: test/small/title-ways.test.ts
    In: the company across the title
    Test: is drawn once a visit, and begins at the left with somebody who looks left
    Wanted: "Try the party/character spread (ie as in combat, the aside, backstage etc) on the homepage ... left-to-right
      with their gazes going in a circle around the viewer". Acceptance: each sitter's gaze is
      written down; a circuit is drawn at each visit, those who look left at the left and those who look right at the
      right, and holds while the page is up; a dozen draws in the lookbook at 1280, 820 and 390, looked at; it is put on
      the title only if the name and New Game are still what is seen first (DR-484) and the first frame is no
      later | the owner, 28 December (asks/2026-12-28-the-company-on-the-title.md, DR-537)
    How: the company's own drawing, as a fight and the fire have it; each sitter's gaze (left, at the viewer, right)
      written beside what they show
    Status: closed (28 Dec, title-company-1228): a company stands behind the game's name (the lead's ruling on the
      photographs), drawn by Together from a circuit of heroes (Circuit), one a visit; fetched after the name and New
      Game are drawn, faded in once when all of it has come, and never there where one likeness fails. The lookbook
      keeps a dozen draws of it (lookbook/company.html). The Spectrum's title and the terminal's are as they were:
      their page is the name and the ways in, with no pictures. Wanted of the owner's next plates, looking left: a mage,
      a monk, a man who is a thief, a woman who is a commoner, a man of the nobility
    When: M22-beta, Game

  @OR-13640 @P3 @requirement
  Scenario: The title's company is drawn by a kind: by hue in order, by a theme, or by their glances alone
    Spec: test/small/title-spread.test.ts
    In: a spread of sitters
    Test: goes round the wheel from red to violet where hue drew it, a colour to each
    Wanted: "Why not have a character spread organized by atlas colors, or just in hue order?" Acceptance: the
      colour of what each sitter wears is measured from the picture by a script and kept with the registry; every kind
      keeps the glances of DR-537; nine draws of each looked at, at 1280 and 390, and only the good ones kept |
      the owner, 29 December (asks/2026-12-29-the-title-spread.md, DR-610)
    Status: closed (29 Dec, title-spread-1229): the title draws by glances, hue, divinities, people of story or
      archetypes (Spread.kinds), hue twice as often as each other. Without its
      russet the hue spread is the Atlas's five; the Atlas's own order and the virtues were tried and are not drawn, one
      sitter alone having been able to begin each (OR-13646). The lookbook has three draws of every kind
    When: M22-beta, Game

  @OR-13642 @P3 @requirement
  Scenario: Nobody in the title's company is seen cut off, or seen through
    Spec: test/small/title-spread.test.ts
    In: a spread of sitters
    Test: shows nobody's picture cut off: not at either end, nor two cut ones together, nor one cut on both sides
    Wanted: "The transparency looks a _bit_ messy sometimes ... we could exclude those from the lineup". Acceptance:
      how much of each side the painting's edge cuts is measured of every figure; nobody cut on both sides stands in the
      line, and whoever is cut on one side has a neighbour before it; no fade is laid between two of them |
      the owner, 29 December (asks/2026-12-29-the-title-spread.md, DR-610)
    Status: closed (29 Dec, title-spread-1229): twenty of the 221 are kept out (Spread.whole), and an end is whole on
      its outer side. The fade at the sides is gone, and the one left goes down behind the name
    When: M22-beta, Game

  @OR-13644 @P3 @requirement
  Scenario: The oracle says who stood across the title
    Spec: test/small/title-ways.test.ts
    In: the company across the title
    Test: is told by the oracle, by what drew it and what each picture is called, once they have come
    Wanted: "It would be nice to show the spread you got (just the titles) in the oracle somehow" |
      the owner, 29 December (asks/2026-12-29-the-title-spread.md, DR-610)
    Status: closed (29 Dec, title-spread-1229): a line of the oracle's and the crystal ball's report, "title by
      hue: Bradamante, Beatrice, Green Knight, ...", the page's own fact, said once they have come
    When: M22-beta, Game

  @OR-13646 @P3 @requirement
  Scenario: The title is drawn by the virtues too, once more of them look left
    Wanted: Temperance alone of the virtues looks left and is whole on that side, so that a spread of virtues had her first
      every time. Acceptance: two more are painted so, and Spread.kinds has the virtues with nothing else changed |
      the owner, 29 December (asks/2026-12-29-the-title-spread.md, DR-610)
    Status: open (31 Dec): two more plates to be painted looking left, by whoever paints next
    When: M22-beta, Game

  @OR-13966 @P3 @requirement
  Scenario: Two who look well side by side are brought together on the title
    Spec: test/small/title-spread.test.ts
    In: a spread of sitters
    Test: has two who look well side by side in a good part of its companies, and no two of them time after time
    Wanted: "Orestes immediately to the right of ariadne looks like they're 'together' or even holding one another,
      their heads close ... possibly encouraging certain ones that look nice" | the owner, 30 December
      (asks/2026-12-30-who-stands-by-whom.md, DR-662)
    Status: closed (30 Dec, r6-batch17): forty-one pairs chosen by eye (data/paintings/pairs.json), each with who
      stands before; one title in two has a pair where it is drawn by glances or a theme, and none where hue draws it
    When: M22-beta, Game

  @OR-13967 @P2 @requirement
  Scenario: The title's company is a group in one dark, with room over their heads
    Spec: test/small/title-spread.test.ts
    In: a company composed
    Test: hides nobody's face, and leaves no two of them apart
    Wanted: "It might be good just to review the title page overall too; it's starting to come together but somehow
      not quite there". Seen on eight draws at three sizes: the highest hats ten pixels from the window's top and two
      fifths of the page empty under them; every face of one size at one height; a dark shade about each figure, the
      paintings' black being warm and the page's blue; and a grey button in the middle of a painting | the owner, 30
      December (asks/2026-12-30-who-stands-by-whom.md, DR-662)
    Status: closed (30 Dec, r6-batch17): the whole stands lower (--title-low); whoever is behind is a little higher,
      smaller and dimmer; the page is the paintings' own dark; and a way in is its words and its mark, the one
      considered in full ink. Looked at from 390 to 1920 wide, with one way in and with two
    When: M22-beta, Game
