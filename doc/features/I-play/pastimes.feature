# I. Play › Scenes and their acts.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Pastimes and pleasures

  Scenario: is sat down to for a penny, is the whole frame while dealt, and ends in two tricks, told and kept
    Spec: test/features/pleasure/the-window-table.pin.test.ts
    In: a hand at the window table
    Test: is sat down to for a penny, is the whole frame while dealt, and ends in two tricks, told and kept

  Scenario: is laid down for the penny, or walked out on and remembered
    Spec: test/features/pleasure/the-window-table.pin.test.ts
    In: a hand at the window table
    Test: is laid down for the penny, or walked out on and remembered

  Scenario: may be cheated at, hand after hand, and a cheat caught is never dealt in again
    Spec: test/features/pleasure/the-window-table.pin.test.ts
    In: a hand at the window table
    Test: may be cheated at, hand after hand, and a cheat caught is never dealt in again

  Scenario: is answered by the character's own people: the drover's and the weir's heir's differ
    Spec: test/features/pleasure/a-letter-home.pin.test.ts
    In: a letter home
    Test: is answered by the character's own people: the drover's and the weir's heir's differ

  Scenario: is written for a penny, and its answer is under the stone a day later, read for nothing
    Spec: test/features/pleasure/a-letter-home.pin.test.ts
    In: a letter home
    Test: is written for a penny, and its answer is under the stone a day later, read for nothing

  Scenario: has someone invite the company to sit before it asks anything
    Spec: test/features/pleasure/evening-at-the-inn.pin.test.ts
    In: an evening at the Stone Horn
    Test: has someone invite the company to sit before it asks anything

  Scenario: passes half an hour pleasantly in listening, the song itself in the telling
    Spec: test/features/pleasure/evening-at-the-inn.pin.test.ts
    In: an evening at the Stone Horn
    Test: passes half an hour pleasantly in listening, the song itself in the telling

  Scenario: lets the company join in, stand a round, and be thanked for it, and the room warms
    Spec: test/features/pleasure/evening-at-the-inn.pin.test.ts
    In: an evening at the Stone Horn
    Test: lets the company join in, stand a round, and be thanked for it, and the room warms

  Scenario: is remembered: Gwenllian knows the singer, and Hywel talks of his songs
    Spec: test/features/pleasure/evening-at-the-inn.pin.test.ts
    In: an evening at the Stone Horn
    Test: is remembered: Gwenllian knows the singer, and Hywel talks of his songs

  Scenario: is taken down, tuned, played badly then well, and its tune is whistled on the green after
    Spec: test/features/pleasure/the-fiddle.pin.test.ts
    In: the fiddle over the settle
    Test: is taken down, tuned, played badly then well, and its tune is whistled on the green after

  Scenario: is watched at dusk, until the vixen and her cubs come out, and the path remembers
    Spec: test/features/pleasure/the-fox-earth.pin.test.ts
    In: the fox's earth below the hill-path
    Test: is watched at dusk, until the vixen and her cubs come out, and the path remembers

  Scenario: is the whole frame once stopped for: its answers together, the ways off, and nothing else
    Spec: test/features/pleasure/the-old-womans-riddle.pin.test.ts
    In: the old woman's riddle
    Test: is the whole frame once stopped for: its answers together, the ways off, and nothing else

  Scenario: is drawn on the page as the runner offers it, her answers first
    Spec: test/features/pleasure/the-old-womans-riddle.pin.test.ts
    In: the old woman's riddle
    Test: is drawn on the page as the runner offers it, her answers first

  Scenario: is refused by walking off, and remembered
    Spec: test/features/pleasure/the-old-womans-riddle.pin.test.ts
    In: the old woman's riddle
    Test: is refused by walking off, and remembered

  Scenario: is a walk of a morning, its birds and its view
    Spec: test/features/pleasure/the-point-and-the-seal.pin.test.ts
    In: the point beyond the sea-wall
    Test: is a walk of a morning, its birds and its view

  Scenario: has a seal come up to look at whoever sits still, and nearer the next time
    Spec: test/features/pleasure/the-point-and-the-seal.pin.test.ts
    In: the point beyond the sea-wall
    Test: has a seal come up to look at whoever sits still, and nearer the next time

  Scenario: is the stars by night, and the point remembered from the green
    Spec: test/features/pleasure/the-point-and-the-seal.pin.test.ts
    In: the point beyond the sea-wall
    Test: is the stars by night, and the point remembered from the green

  Scenario: are each played through, and remembered on coming back
    Spec: test/features/pleasure/pleasures-in-town.pin.test.ts
    In: three pleasant things on Edderwick's green
    Test: are each played through, and remembered on coming back

  Scenario: is dealt for a penny and played through the four to its stake, won or lost
    Spec: test/features/pleasure/fog.pin.test.ts
    In: Pleasure › Fog at the window table
    Test: is dealt for a penny and played through the four to its stake, won or lost

  Scenario: says shorter odds on its rows for every card of the arcana carried, to two
    Spec: test/features/pleasure/fog.pin.test.ts
    In: Pleasure › Fog at the window table
    Test: says shorter odds on its rows for every card of the arcana carried, to two

  Scenario: is led by the card worn: masked, she plays straight; with the Fool, a hand laid down is free
    Spec: test/features/pleasure/fog.pin.test.ts
    In: Pleasure › Fog at the window table
    Test: is led by the card worn: masked, she plays straight; with the Fool, a hand laid down is free

  Scenario: catches a black card won with, and takes it, unless it is pledged in the book's bonds
    Spec: test/features/pleasure/fog.pin.test.ts
    In: Pleasure › Fog at the window table
    Test: catches a black card won with, and takes it, unless it is pledged in the book's bonds

  Scenario: stakes her Fool against three pennies once beaten, and the Fool may be won
    Spec: test/features/pleasure/fog.pin.test.ts
    In: Pleasure › Fog at the window table
    Test: stakes her Fool against three pennies once beaten, and the Fool may be won

  Scenario: reads the old cards for a penny, once a day, to one who has sat a hand: three said, the last the omen
    Spec: test/features/pleasure/fog.pin.test.ts
    In: Pleasure › Fog at the window table
    Test: reads the old cards for a penny, once a day, to one who has sat a hand: three said, the last the omen

  Scenario: is dealt at the fire in the house where the woods' finds are sold, through the four
    Spec: test/features/pleasure/fog-in-the-first-town.pin.test.ts
    In: Pleasure › Fog in the first town
    Test: is dealt at the fire in the house where the woods' finds are sold, through the four

  Scenario: has a tell at the second sitting, watched by it once, and dropped
    Spec: test/features/pleasure/fog.pin.test.ts
    In: Pleasure › Fog at the window table
    Test: has a tell at the second sitting, watched by it once, and dropped

  Scenario: has a tell at the second sitting; is walked out on and remembered; and a caught cheat is never dealt in again
    Spec: test/features/pleasure/fog-in-the-first-town.pin.test.ts
    In: Pleasure › Fog in the first town, sat at again
    Test: has a tell at the second sitting; is walked out on and remembered; and a caught cheat is never dealt in again

  Scenario: shifts the share won by each card carried within its band
    Spec: test/features/pleasure/fog-odds.pin.test.ts
    In: Pleasure › Fog's odds, by play
    Test: shifts the share won by each card carried within its band

  @OR-6162 @P2 @requirement
  Scenario: The cards themselves to hand: a card looked at is turned over, and a card can be turned sideways
    Wanted: The cards themselves to hand at Morwen Ashlock's table (the owner's play, 1 December: "excited to flip
      some cards and turn them sideways"): each card of the company's hand an act of its own, looked at and turned
      over, its face said (the arcana's faces, data/arcana/faces.json) and drawn face up by every client
      (Screen.engaged.table, ZxCards.table); and turned sideways as a move with a meaning in Fog's rules (the
      reading's "turned about" already reads a card turned; the hand's has none yet). Written as acts and
      consequences in neighbours.kyrt's table, never as a client's control; split from OR-6160, which made the
      hand's moves the four
      Archaeology (21 Dec, I06): Fog designed until it is worth playing again: its deck, choices, collecting,
      strategies and rewards, so that a second and a third game are played by choice | the owner's archaeology, 21
      December (asks/2026-12-16-archaeology.md, I06).

  Scenario: tells a thief on s0 the moon and the weather in the sky's own terms, and opens the sky
    Spec: test/features/pleasure/fog-in-the-first-town.pin.test.ts
    In: Pleasure › The night sky, for every life
    Test: tells a thief on s0 the moon and the weather in the sky's own terms, and opens the sky

  Scenario: is played from the four, every row doing something, and left where the way out says (OR-6160)
    Spec: test/features/pleasure/fog-in-the-first-town.pin.test.ts
    In: Pleasure › Fog in the first town
    Test: is played from the four, every row doing something, and left where the way out says (OR-6160)

  Scenario: asks the room made over one way, keeps it, and takes the company after the elk next morning
    Spec: test/features/pleasure/fog-in-the-first-town.pin.test.ts
    In: Pleasure › The antler tavern (a Fun Friday)
    Test: asks the room made over one way, keeps it, and takes the company after the elk next morning

  Scenario: is seen at the landing, asked of the innkeeper, named, and opens the map toward the boats
    Spec: test/features/pleasure/fog-in-the-first-town.pin.test.ts
    In: Pleasure › A lead to the waterside
    Test: is seen at the landing, asked of the innkeeper, named, and opens the map toward the boats

  Scenario: is a boat lent, rowed out in the mist and at sunset, and a fish brought home
    Spec: test/features/pleasure/rowing-out.pin.test.ts
    In: Pleasure › Rowing out
    Test: is a boat lent, rowed out in the mist and at sunset, and a fish brought home

  Scenario: is not lent while the lender is away, nor rowed in the dark
    Spec: test/features/pleasure/rowing-out.pin.test.ts
    In: Pleasure › Rowing out
    Test: is not lent while the lender is away, nor rowed in the dark

  Scenario: is read as an engagement, answered in chalk, and answered back a day later
    Spec: test/features/pleasure/the-chalked-riddle.pin.test.ts
    In: Pleasure › The chalked riddle
    Test: is read as an engagement, answered in chalk, and answered back a day later

  Scenario: crosses out a wrong answer the next day, with the right one under it
    Spec: test/features/pleasure/the-chalked-riddle.pin.test.ts
    In: Pleasure › The chalked riddle
    Test: crosses out a wrong answer the next day, with the right one under it

  Scenario: waits for another day when left, or walked away from
    Spec: test/features/pleasure/the-chalked-riddle.pin.test.ts
    In: Pleasure › The chalked riddle
    Test: waits for another day when left, or walked away from

  Scenario: is drawn for each waterside by its seed, two wrong words of its kind beside the answer
    Spec: test/features/pleasure/the-chalked-riddle.pin.test.ts
    In: Pleasure › The chalked riddle
    Test: is drawn for each waterside by its seed, two wrong words of its kind beside the answer

  Scenario: is drawn, kept, noticed, given and hung, and talked about the next day
    Spec: test/features/pleasure/drawing-the-waterside.pin.test.ts
    In: Pleasure › Drawing the waterside
    Test: is drawn, kept, noticed, given and hung, and talked about the next day

  @OR-9700 @P2 @requirement
  Scenario: is drawn where the engine opens it, by its own reading, and put away by the next act
    Spec: test/small/sky-open-drawn.test.ts
    In: the sky instrument, opened
    Test: is drawn where the engine opens it, by its own reading, and put away by the next act
    Status: closed (24 Dec, defects21-1224): lying back to watch the sky opens the sky instrument for the next frame
      (Instrument.open), and the page drew nothing of it. Now the page draws it where the engine's frame says it is
      open, and nowhere else (SkyOpen): Imbar's one night sky (NightSky, the catalogue the stars page at creation
      draws) as the scene's surface for that frame, in place of the painting (nothing set over a painting), drawn once
      and still; the moon by the age the engine reads (Instrument.phase, a share of the month, carried only when open);
      its reading in the head as the engine says it (SkySense), the sign's emblem only for one who reads the stars;
      put away by the next act. test/small/sky-open-drawn renders the scene's surface and the head from a fragment's
      frames (a thief and a mage on a field at dark), red before; the contact sheet's sky walk (scripts/contact-sheet-
      sky.ts, --walks sky) pictures it at 1280 and 390. The month's bright star where it stands and the sign's figure
      in the open sky are OR-9790; the Spectrum's open sky is OR-9791 · before: open (24 Dec) | the owner, 20
      November: "does the night sky use our sky instrument?"; the Fun Friday review of 23 December

  @OR-9790 @P3 @requirement
  Scenario: The open sky shows the month's bright star where it stands, and the sign's figure to one who reads it
    Wanted: The sky opened by lying back (OR-9700) draws the moon by the engine's age of it, and says the month's
      bright star ("the Whetstone in the south") and the sign only in its reading. The engine hints where each stands
      in the open sky, as creation's stars page is told where the signs stand (PageHints.sky), and the page marks the
      star there for anyone and draws the sign's figure from its own stars and lines (data/imbar/sky.json) for one who
      reads the stars, reckoning nothing of its own | the defects helper (defects21-1224), the remainder of OR-9700
    Status: open (24 Dec)
    How: Instrument carries the star's and the sign's places when open; SkyOpen draws them on NightSky's sky
    When: M22-beta, Game

  @OR-9791 @P3 @requirement
  Scenario: The Spectrum draws the sky opened by lying back, as the painted page does
    Wanted: One projection: the painted page draws the open sky instrument (OR-9700) and the terminal says it, but
      the Spectrum (?render=spectrum) draws no instrument in play, the sky sense nor the open sky. It draws the open
      sky in its own cells from the same Instrument (open, phase, said, emblem), put away by the next act | the defects
      helper (defects21-1224), from OR-9700
    Status: open (24 Dec)
    How: web/reader/spectrum draws the leaf's open sky instrument; a contact sheet of the sky walk with render=spectrum
    When: M22-beta, Game

  @OR-9701 @P3 @requirement
  Scenario: The window table's Iscoed spec retired, its cases carried onto the s0 table
    Wanted: test/features/pleasure/the-window-table.pin.test.ts starts Iscoed, a kept world no life is given, to
      prove Morwen Ashlock's game, which Fog in the first town now proves on the s0 table every life sits at: its walked
      out on and remembered, and its caught cheat never dealt in again (fog-in-the-first-town's "sat at again", 24
      December). Retired by the lead's REVERTS_OK gate, never to hide a red | the Fun Friday review of 23 December
    Status: open (24 Dec)
    How: the lead deletes the spec and its three scenarios above, the whole-world count lowered by one
    When: M22-beta, Instruments

  @OR-7887 @P3 @requirement
  Scenario: The elk hunt yields meat as the five-colour economy counts it
    Wanted: Oswy Hart's elk hunt (data/generation/town/uneasy.kyrt's antlers) yields four days of rations; where
      the five-colour economy has meat (the owner, 5 December), the haunch is meat, sold or eaten as meat is | the
      owner's town encounters, 6 December
    Status: open (6 Dec)
    How: once meat is a good of its own, the hunt's success gives it in place of rations
    When: M22-beta, World

  @OR-9792 @P3 @requirement
  Scenario: The open sky's header leaves the narration its top at 390
    Wanted: At 390 the open sky's header is a line taller (its reading wraps to two lines) and the narration under it
      sits flush against it, its first line cut where main's town scene keeps a gap (contact sheets 50098717071
      against main's 50027036601, the lead's reading of 24 December): the geometry census read no breach, so the
      reading is a scroll position or a reserve not grown with the header; wanted: the sheet read again on the night's
      run, and the narration's top shown whole under the header | the lead
    Status: open (24 Dec)
    When: M22-beta, Game
