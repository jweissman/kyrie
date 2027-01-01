# I. Play › Travel.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Journeys over known ways

  Scenario: A site and the ground of its name are one place to set out for, the one the map draws (OR-9212)
    Spec: test/small/one-stonegate.test.ts
    In: a site and the ground of its name
    Test: are one place to set out for, the ground the map draws, and the journey goes there

  Scenario: the land is revealed as a journey crosses it, hex by hex, not after it
    Spec: test/small/board-lit-along.test.ts
    In: the board lit along a journey
    Test: lights each hex the journey came to know as the mark passes it, the first passed first, not all at the end

  Scenario: exploring a region is an act of its own, rolled on the region's table of finds
    Wanted: exploring a region is an act of its own, rolled on the region's table of finds
    Toward: test/features/world/exploration.pin.test.ts (World › Non-linear traversal: it.todo)

  Scenario: crossing into a new hex draws from what that hex may hold
    Wanted: crossing into a new hex draws from what that hex may hold
    Toward: test/features/world/exploration.pin.test.ts (World › Non-linear traversal: it.todo)

  Scenario: revealing a hex earns experience
    Wanted: revealing a hex earns experience
    Toward: test/features/world/exploration.pin.test.ts (World › Non-linear traversal: it.todo)

  Scenario: a Cartographers' guild pays for and honours what the company has mapped
    Wanted: a Cartographers' guild pays for and honours what the company has mapped
    Toward: test/features/world/exploration.pin.test.ts (World › Non-linear traversal: it.todo)

  Scenario: is on the map alone, its aim leading there in gold, and the map sets out on it
    Spec: test/features/world/map-crossing.pin.test.ts
    In: a way to another hex
    Test: is on the map alone, its aim leading there in gold, and the map sets out on it

  Scenario: From every place out of doors, nothing the page offers goes to a place on another hex, and the map can take each way out
    Spec: test/hex-ways.test.ts
    In: a way to another hex is the map’s alone
    Test: in kahitude

  Scenario: Nor in a second country, kite, does the page offer a place on another hex
    Spec: test/hex-ways.test.ts
    In: a way to another hex is the map’s alone
    Test: in kite

  Scenario: The campaign refuses a way into another hex sent alone, and takes it as a journey
    Spec: test/hex-ways.test.ts
    In: the campaign crosses into another hex only on a journey
    Test: refuses the way sent alone, takes it as a journey, and keeps ways within the hex

  Scenario: tells the frontier from the retreat underground, and sees an aim through
    Spec: test/small/frontier.test.ts
    In: the laboratory walked straight at its aim
    Test: tells the frontier from the retreat underground, and sees an aim through

  Scenario: never draws a way back as worth a look for another aim, and says which aim
    Spec: test/held-ways.test.ts
    In: the laboratory walked curious
    Test: never draws a way back as worth a look for another aim, and says which aim

  Scenario: takes a second expedition down to where the first made sure, in one act, by the same legs
    Spec: test/features/world/the-way-made-sure.pin.test.ts
    In: World › The way made sure
    Test: takes a second expedition down to where the first made sure, in one act, by the same legs

  @NM-01 @P1 @requirement
  Scenario: No road junctions
    Wanted: No road junctions: a road out goes into a town and back out (16–23 ways a seed, at most 2 hexes); tracks
      are straight lines
    Status: open (19 Nov, re-triaged from deferred)
    How: no road junctions in the land's drawing yet (no junction, fork or crossroads in src/world; the owner asked
      for credible rendered routes with junctions before M20's closure); a road out still enters a town and leaves it,
      tracks straight. On the map, the first thing a player uses. Was: Left for M21 (11 Nov)
    Sources: E126 (left), E132 (left), H §2.7, mem:m20-owner-before-closure §1
    When: M21

  @OR-344 @P2 @requirement
  Scenario: Journeys over known ways
    Wanted: Journeys over known ways: the capability as its pins hold it (the land is revealed as a journey crosses
      it, hex by hex, not after it; exploring a region is an act of its own, rolled on the region's table of finds;
      crossing into a new hex draws from what that hex may hold; revealing a hex earns experience; a Cartographers'
      guild pays for and honours what the company has mapped; tells the frontier from the retreat underground, and
      sees an aim through …) | the feature map, 24 Nov (doc/architecture/feature-map.md: a capability pinned that no
      request asked for)
      Archaeology (21 Dec, H07): a journey changes with its means: a caravan, a ship, a road, a guide, a trained
      mount, a portal or a spell each a different kind of journey with its own constraints, not one movement renamed |
      the owner's archaeology, 21 December (asks/2026-12-16-archaeology.md, H07).
    Status: open (24 Nov)
    How: 2 of 7 pins met; open: the land is revealed as a journey crosses it, hex by hex, not after it; exploring a
      region is an act of its own, rolled on the region's table of finds; crossing into a new hex draws from what that
      hex may hold; revealing a hex earns experience
    When: M22-beta, feature map

  @OR-1540 @P3 @requirement
  Scenario: What is left blank in the reference game's first level, after the way on was marked (OR-1502)
    Wanted: What is left blank in the reference game's first level, after the way on was marked (OR-1502): beside the
      robbers' captain, the recess's way back is the retreat, drawn plain, and the robbers' room shut by its own way
      out leads only to the forecourt, plain; in the barrow's passage a way on led twice with nothing changed is held
      (OR-417) and drawn bare (9, 6 and 5 moves over fifteen lives, median 1 a life) | scripts/quantity/leads.ts, 27
      November (OR-1502's remainder)
    Status: open (27 Nov)
    How: a requirement; whether a way held for going round may still bear its mark is the call to make (OR-417 holds
      the lead, not the mark), and the shut room is the world's to open or say
    When: M22-beta, Game

  @OR-1912 @P3 @direction
  Scenario: In play only the barrow's counterweight makes a place below sure
    Wanted: In play only the barrow's counterweight makes a place below sure. The ropes (the dead-shaft, the king's
      chimney) need a rope, and the delver never carries one down: it buys torches, a ration and a firebomb. The
      review's other staging points (a camp secured, a companion recruited below, a shaft opened) make no place sure |
      the way down made sure (OR-1910), 28 November
    Status: open (28 Nov)
    How: a direction; acceptance: on a fragment spec, a camp made in a deep room, or a companion met below, secures
      that room (securedBy, secureWhen); and the town gives a reason to carry a rope down
    When: M22-beta, World

  Scenario: never goes round between two places, nor stops without a word (sixteen heroes in four countries)
    Spec: test/led-lives.test.ts
    In: the lives led by night
    Test: are led by gold that never goes round, nor breaks its word, nor stops without one

  Scenario: never goes round between two places, nor stops without a word (a ranger, a prince, an aristocrat and a commoner)
    Spec: test/gold-rounds.test.ts
    In: the gold over the lives that nobody else walks
    Test: never goes round between two places, nor stops without a word

  Scenario: never draws a retreat as worth a look
    Wanted: never draws a retreat as worth a look
    Toward: test/small/frontier.test.ts (the laboratory walked straight at its aim: it.failing)

  @OR-11511 @P3 @requirement
  Scenario: A small pleasure on a road is gone by without a word
    Wanted: A journey stops where something is staged only if what is there asks something of the player
      (ArrivalAttention.asks: a threat, an answer owed, a payoff, a companion, a sign), and an offer of a scene is none of
      them; so a duck with nine ducklings on a road is begun only once the company has stopped there for something else.
      A journey should say that it is there as it goes by, or stop the first time | pleasure-1225, 25 December
      (OR-11379)
    Status: open (25 Dec)
    How: a line told with the leg, as a word called across is (OR-11113), or a reason of its own in
      ArrivalAttention, measured against the journeys' stops (the owner's trust contract G); then the lane's pleasures
      may stand on the roads too (src/world/region-pastimes.ts)
    When: M22-beta, Game

  @OR-9203 @P2 @direction
  Scenario: Within a hex, places in the open are minutes apart, and a door takes no time
    Wanted: Outside, above ground, the hex's adjacent places are walked between in minutes (or seconds), and entering or leaving a building takes no time unless contested | the owner, 21 December (asks/2026-12-16-topology-compass.md)
    Status: open (21 Dec): direction, designed with OR-9204 and OR-9205
    When: M22-beta, Game

  @OA-06 @P2 @requirement
  Scenario: A journey of several hexes gives a short account of what was crossed and shows its land
    Wanted: Review T2, interrupt only for a decision or a material event: a journey of several hexes gives a concise account of what was crossed and reveals its landscape; injected events stop it only with an act, a typed consequence or a change of route
    Status: open · progress (19 Nov, re-checked): a journey is told with what each leg brought, in every client (bd68853a3, TR-01; test/journey-brought). Remains: what was crossed and its landscape said concisely, and injected events stopping a journey only with an act or a change of route (see AR-15, NM-06)
    When: M22 (with NM-06, travel as passage), playability

  @OR-773 @P2 @requirement
  Scenario: A fixture road where a band sets upon the company holds the journey's receipt to the whole frame
    Wanted: A journey's receipt is held to the whole frame (test/journey-receipt) on no leg with a fight: since a journey stops for a threat that blocks the way (ArrivalAttention), kite's twenty-five journeys meet no company set upon on a leg, and the receipt's telling of a fight met on the way is checked nowhere else. Wanted: a fixture road where an unseen band sets upon the company mid-journey, the receipt and the whole frame compared there | test/journey-receipt.test.ts
    Status: open (25 Nov)
    When: M22-beta, Instruments

  @OR-13389 @P2 @defect
  Scenario: Words of somebody going with the company stop no journey
    Wanted: Godwin Sallow, led home, says "Take me to Aiden's" on the green, and the journey to Aiden's house goes on
      to its door. It had stopped there, a step short, for what he said | the impatient presser's cold play of the
      live village, 28 December (v3-11, P146)
    Spec: test/small/arrival-attention.test.ts
    In: where a leg comes
    Test: asks the player for what the page would, read from the rows and never from a page
    Status: closed (29 Dec, played-pages-1229): whoever says each part of a rule's words is read, and not only the one
      an Event is near (Travel.speakers); a question put to the player stops the journey still
    When: M22-beta, Game

  @OR-13390 @P3 @defect
  Scenario: A journey stopped by what is said or happens on the way says so in its own line
    Wanted: "You stopped short of Aiden's house to listen." It had said no more than that it stopped, over four
      paragraphs, the last of them the reason | the impatient presser's cold play of the live village, 28 December
      (v3-11, P146)
    Spec: test/small/came-legs.test.ts
    In: a journey just made
    Test: says that it stopped to listen, or to look, where the page tells what for further down
    Status: closed (29 Dec, played-pages-1229): the line says "to listen" of words somebody speaks and "to look" of
      anything else told on the page, as it says "warned off" of a warning (Glance.came)
    When: M22-beta, Game

  @OR-13391 @P2 @defect
  Scenario: A journey whose end is next door is gone on with by one row, the way there
    Wanted: "To Aiden's house", once, first of the four. "Go on to Aiden's house" had stood over it, lit, two rows for
      the one place | the impatient presser's cold play of the live village, 28 December (v3-11, P146)
    Spec: test/small/one-way-one-row.test.ts
    In: a journey held
    Test: is gone on to by the way itself where its end is a step off, first, though nothing else leads there
    Status: closed (29 Dec, played-pages-1229): the journey held is that way, its words, its command and what it risks,
      wherever the place offers it (Offers.nextDoor); it had been so only where the way was led with (OR-12917)
    When: M22-beta, Game

  Scenario: A light gone out on a journey is followed by the next the company carries, and the journey goes on
    Spec: test/small/light-on-the-way.test.ts
    In: a light gone out on a journey
    Test: is followed by the next the company carries, lit on the way and told, and the journey goes on

  @OR-13928 @P2 @requirement
  Scenario: A journey is offered only where its first leg can be gone, by the test that will be made of it
    Wanted: A place known of, a way known, and a journey that can be begun now are three things. The third is what a
      mark on the map and "Take the road to" promise, and it is reckoned by Itinerary apart from Travel.step | the
      owner, 30 December (asks/2026-12-30-defects-by-cause.md, DR-639)
    How: the departures that can be made from here, worked out once for a state of the world and read by every offer:
      it should cost less than now, and is measured. A journey broken off on its way is no fault. Acceptance: OR-10747
      and OR-11053 by their own; an act's time no longer than before
    Spec: test/first-leg.test.ts
    In: a journey whose first leg cannot be gone now
    Test: is not offered, and is known on the map with what stands in the way, as the journey itself would say it
    Status: closed (31 Dec, dark-1231): one test of a leg (LegBars), made by the journey as it comes to each (Travel) and
      of the first by every list of journeys (Departures), read of the frame's own rows, so that no act is worked out for
      it: 0.8 ms a page at most, of 640 an act takes there. A place the map draws whose journey cannot be begun says why there,
      whole, under the words of its one row, which is shut (docking-ring-1231, test/map-card-rows: beside them a long
      reason had been dropped)
    When: M22-beta, Game

  @OR-14182 @P1 @requirement
  Scenario: A way with nothing on it is gone in one press, and stops where there is something to choose
    Wanted: fewer presses between two things worth deciding | the lead, 31 December, from eight led lives of a hundred moves (run
      53057615617): 388 of 800 presses went from place to place, 227 of them single steps, and 78 walks went on for two presses or
      more with nothing between them; a story takes about a quarter of a life's presses
    How: the lead's row names where it goes and how long it takes, and goes the whole way over ground gone over before, streets and
      open country first seen, which are told in a line as they are passed. It stops at a room first seen, and where there is danger,
      a find, somebody never met, something asked, or a light going out, and says first why it stopped.
      Acceptance: over the same eight lives at least 100 of the 278 presses such walks took are saved; they miss no find, meeting,
      offer or fight that they had; no story is acted in less; each place that is passed first is told in a line. (Presses and not
      walks, the lead, 31 December: ten of the walks read page by page had half their pages on rooms first seen, which are what one
      walks for, so that a walk is often two presses still, and a count of walks would ask for those rooms to be passed.)
    Status: open (31 Dec)
    When: M22-beta, Game
