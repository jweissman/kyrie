# II. World › Places to explore.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Adventures and their endings

  Scenario: an adventure reaches different endings by different deeds, each told as its own
    Wanted: an adventure reaches different endings by different deeds, each told as its own
    Toward: test/features/choice/consequence.pin.test.ts (Choice & Consequence › Multiple endings: it.todo)

  Scenario: lints clean
    Spec: test/features/pleasure/the-rain-gourd.pin.test.ts
    In: the rain-gourd at Palla
    Test: lints clean

  Scenario: is carried up for Oyelle, filled behind the falls with Tobi, and poured with her, and the rain comes
    Spec: test/features/pleasure/the-rain-gourd.pin.test.ts
    In: the rain-gourd at Palla
    Test: is carried up for Oyelle, filled behind the falls with Tobi, and poured with her, and the rain comes

  Scenario: takes water from the goats' pool too, and the waterfront knows it
    Spec: test/features/pleasure/the-rain-gourd.pin.test.ts
    In: the rain-gourd at Palla
    Test: takes water from the goats' pool too, and the waterfront knows it

  Scenario: is the keeper's to tell, the town's to give, and rung before dark it calls them home
    Spec: test/features/world/silent-bell-staged.pin.test.ts
    In: the Silent Bell, staged
    Test: is the keeper's to tell, the town's to give, and rung before dark it calls them home

  Scenario: without a bell, a fire brings most of them home; with neither, the dark
    Spec: test/features/world/silent-bell-staged.pin.test.ts
    In: the Silent Bell, staged
    Test: without a bell, a fire brings most of them home; with neither, the dark

  Scenario: draws its bell, its people and its gifts by the country, the same for the same staging
    Spec: test/features/world/silent-bell-staged.pin.test.ts
    In: the Silent Bell, staged
    Test: draws its bell, its people and its gifts by the country, the same for the same staging

  Scenario: a hand aboard at the hour meets the trouble, and is paid at the far end
    Spec: test/features/world/short-handed-staged.pin.test.ts
    In: the Short-Handed Passage, staged
    Test: a hand aboard at the hour meets the trouble, and is paid at the far end

  Scenario: she does not wait, and a trouble not met costs her cargo
    Spec: test/features/world/short-handed-staged.pin.test.ts
    In: the Short-Handed Passage, staged
    Test: she does not wait, and a trouble not met costs her cargo

  Scenario: draws the vessel, the trouble and the pay by the country, the same for the same staging
    Spec: test/features/world/short-handed-staged.pin.test.ts
    In: the Short-Handed Passage, staged
    Test: draws the vessel, the trouble and the pay by the country, the same for the same staging

  Scenario: after the first return, a sign on the green is asked of one person, and its aim leads a life into the province
    Spec: test/features/world/the-second-expedition.pin.test.ts
    In: World › The town leads out
    Test: after the first return, a sign on the green is asked of one person, and its aim leads a life into the province

  Scenario: after the first return, a waymark on the old ride is noticed, nobody asked, and its track leads into the Lull
    Spec: test/features/world/the-second-expedition.pin.test.ts
    In: World › The town leads out
    Test: after the first return, a waymark on the old ride is noticed, nobody asked, and its track leads into the Lull

  Scenario: a life on talirawe led by the page through the village, the crypt and the deep never leaves the hex
    Spec: test/features/world/the-town-leads-out.pin.test.ts
    In: World › The town leads out
    Test: a life on talirawe led by the page through the village, the crypt and the deep never leaves the hex

  Scenario: on s0 writes one for each province that has one, nearest first, each read only after the first return
    Spec: test/small/town-leads.test.ts
    In: the town's leads
    Test: on s0 writes one for each province that has one, nearest first, each read only after the first return

  Scenario: tells of every adventure once, two new to each of the three a day, and gives no aim
    Spec: test/small/town-leads.test.ts
    In: what the town has heard of the country round
    Test: tells of every adventure once, two new to each of the three a day, and gives no aim

  Scenario: is told for the asking, stands on the map as heard of, gives no aim, and is come to by its track
    Spec: test/aims-across-the-hex.test.ts
    In: an adventure heard of in the first town
    Test: is told for the asking, stands on the map as heard of, gives no aim, and is come to by its track

  Scenario: the room is not in the field before the company has been below, and is there when it comes up
    Spec: data/adventures/house-that-grows/specs/growing.kyr
    Test: the room is not in the field before the company has been below, and is there when it comes up

  Scenario: a room left unlooked at for four hours has grown when the company comes back
    Spec: data/adventures/house-that-grows/specs/growing.kyr
    Test: a room left unlooked at for four hours has grown when the company comes back

  Scenario: a room looked at the whole while does not grow
    Spec: data/adventures/house-that-grows/specs/growing.kyr
    Test: a room looked at the whole while does not grow

  Scenario: the room it grows is new ground, and holds what it grew
    Spec: data/adventures/house-that-grows/specs/growing.kyr
    Test: the room it grows is new ground, and holds what it grew

  Scenario: a true drawing sells once, and the room outgrows it
    Spec: data/adventures/house-that-grows/specs/growing.kyr
    Test: a true drawing sells once, and the room outgrows it

  Scenario: left four times, it grows through to the stair below
    Spec: data/adventures/house-that-grows/specs/growing.kyr
    Test: left four times, it grows through to the stair below

  @OR-5950 @P2 @requirement
  Scenario: on s0, the room in the barley grows between the company's visits, and each return sees it grown
    Spec: test/features/world/the-room-in-the-barley.pin.test.ts
    In: the room in the barley
    Test: on s0, grows between the company's visits, and each return sees it grown

  @OR-5600 @P2 @requirement
  Scenario: gives every province of the country a lead
    Spec: test/small/town-leads.test.ts
    In: the town's leads
    Test: gives every province of the country a lead

  @OR-5820 @P2 @requirement
  Scenario: reads the provinces the town's leads take each life into, summed, with the heap each life keeps (OR-5820)
    Spec: test/small/quantity.test.ts
    In: the quantity gate
    Test: reads the provinces the town's leads take each life into, summed, with the heap each life keeps (OR-5820)

  @AI-07 @P1 @requirement
  Scenario: Cold play on the branch
    Wanted: Cold play on the branch: one of three blind players entered a new module; none played one to an ending or
      fought its dangerous opponents
    Status: open (19 Nov, re-checked)
    How: cold plays 2–7 (mission-22/cold) all played Iscoed's golden route by bin/kyrie run; cold play 4 saw three of
      its scenarios to their ends (the drove, the crown, the sea-gate). No cold player has entered The Lull, What
      Tessary Owes or another adventure module and played it to an ending or fought its dangerous opponents
    Sources: final report §3
    When: M21, playability

  @OR-1783 @P2 @requirement
  Scenario: A returning name is not a returning person (ES-F02)
    Wanted: A returning name is not a returning person (ES-F02): the Empty Seat's Gosse, Tallis, Bet or Agnes are
      seeded standalone appearances, not the person the company met in their own adventure; death, employment, carried
      objects and an estrangement do not survive convergence at Dun Rìerdan | the Empty Seat branch's friction log, 27
      Nov
    Status: open (27 Nov). Wanted
    How: one reunion in the city that reads the actual instance (a witness's install), proved with a dead witness, a
      hired witness and one whose local outcome was adverse; the provincial `seat_witness` facts are its hooks
      (test/succession-witnesses)
    When: M22-beta, World

  @OR-2105 @P2 @direction
  Scenario: The adventures are not yet consequential situations
    Wanted: The adventures are not yet consequential situations: the owner's study, with the intervention matrix
      (doc/design/direction-2026-11-28-intervention-matrix.md (archived: docs-prune-2026-12-28): physical, social,
      economic, intellectual and magical
      intervention against the five Atlas promises), of two or three adventures in the compact start, their situation
      maps, and one adventure improved from the findings | the owner, 28 November (a commission for Gamma's
      preparation, never interrupting Beta)
    Status: open (28 Nov)
    How: acceptance: a one-page situation map for each of two or three compact-start adventures (participants,
      material circumstances, motives, evidence, developments without the player, interventions marked on the matrix,
      persistent consequences), naming missing opportunities, misleading Atlas promises and fictional acts Kyr cannot
      express (each filed as a row); then ONE playable adventure improved from them, its play compared with the
      current version by a cold round and the owner's eye
    When: M22-beta, World

  @CP-10 @P3 @requirement @deferred
  Scenario: Unplayed content
    Wanted: Unplayed content: the anthology's endings; Low Water never played Begin to ending; the circus played only
      by its author; the library tour (every adventure entered); the principal adventure within a day; a second
      adventure told of
    Status: deferred (19 Nov, re-checked)
    How: narrower than it reads: Low Water is played to its endings by spec (test/low-water.test.ts's census_ended,
      test/low-water-beyond.test.ts's two endings) and the circus by its act-four and journey specs; what is unplayed
      is by a cold player: the anthology's endings, the library tour (scripts/library-tour.ts, last changed 28 Oct), a
      second adventure told of. M23 candidate: breadth past the golden route
    Sources: M19-133, BRF-24, BRF-25, BRF-35, WPC-X08, NAV-10
    When: later

  @CP-11 @P3 @direction @deferred
  Scenario: Grand Tour and planes
    Wanted: Grand Tour and planes: the Rose, canonical locations, a premise for any protagonist, two adventures on one
      plane, the Door of Doors, daily rounds, an accusation the player builds
    Status: deferred (19 Nov, re-triaged)
    How: M23 candidate: the Grand Tour's planes, the Rose and the Door of Doors are planes breadth. Was: Deferred,
      unverified since 8 Nov
    Sources: OWN-34, OWN-36, OWN-37, OWN-38, GTR-26, GTR-27, GTR-X20, GTR-X21
    When: later

  @OR-1110 @P3 @requirement @deferred
  Scenario: Wet Drusilla's thin parts (doc/adventures/wetdrusilla/friction.md (archived: docs-compact-2026-12-28))
    Wanted: Wet Drusilla's thin parts (doc/adventures/wetdrusilla/friction.md (archived: docs-compact-2026-12-28)): the cleric and performance lines are
      thin (one Observe for rites, nothing for a bard, who should lead the song); verses four and nine want a poet, by
      its author's word; fighting the sledge-folk is written and never walked, and loses Jessamy's verse with no
      remedy; it has no `after` entry in countries.json, so the Ebb's neighbours never say whether the sea came; casks
      can be bought only before sailing; its author looked at no page and no human has played it (AU-23). Mended at
      integration, 26 Nov: Bartle's question was put to every group in the world and offered nowhere (two lint
      warnings), and is the company's to ask now; listening to the crust through the planks told the right-hand lane
      in every world, whatever lane the world's dice chose (an act that lied), and tells the true one now; the lane
      the goat or the ear showed is a note the Captain reads aloud; Captain Pomfret's hands' pay, three coin at the
      Silver, promised on the quay and never paid, is paid; Sunniva's warmth, a hidden measure that only the endings
      read, is told as a quiet note as it crosses one and two; Bartle's story of Drusilla's one grace can be said over
      the rail, and warms her; A Hand's Depth, the one ending without a journey, has one; its pitch said the
      template's words and says the story's (test/wetdrusilla, test/wetdrusilla-placed) |
      doc/adventures/wetdrusilla/friction.md (archived: docs-compact-2026-12-28)
    Status: deferred (28 Dec): to decomposition (DR-344). Was: open (26 Nov)
    How: the performance line, the raiders fought and the neighbours' after remain
    When: M22-beta, World

  @OR-1114 @P3 @requirement @deferred
  Scenario: Over Exall's thin parts (doc/adventures/over-exall/friction.md (archived: docs-compact-2026-12-28))
    Wanted: Over Exall's thin parts (doc/adventures/over-exall/friction.md (archived: docs-compact-2026-12-28)): its rolls (arguing Saley, spiking the
      gun, swaying the Alderman), the gust on the ladder, Judith's topics, the arithmetic endings with and without
      Dorcas, and the fall with Dorcas aboard are written and never walked; the peat bought for fifteen coin is out of
      reach of its own test company's ten; time is cheap (talk is free and the ways minutes long), so a competent
      company finishes on the first afternoon and waits for a dawn; Sab and Judith have no stake; the kite ride, its
      most wondrous way, is a bare passage (OR-1116); it overlaps the Going Bank in an iron in a living creature's
      shoulder; its author looked at no page and no human has played it (AU-23). Mended at integration, 26 Nov: it was
      in no country (test/small/every-adventure-placed), and is a province now, north on heath and fell, its marker
      Dorcas; four of its names were another adventure's (Holle and Thord the Tail-Race's, Tolt the Tail-Race's
      village, Brack Let One Remember's: test/adventure-names), and are Scarth, Sowden, Fother and the Brackmoor; six
      talks whose words were all they did teach what they tell, Dorcas's word on the shoulder borne out there,
      Perrin's crock and his refusal leading to Dorcas's story of it, Marta's, Letty's and the Alderman's refusals
      saying what each wants; a single lift is felt as it comes, not counted unseen (OR-1113); the Lodger staying with
      Dorcas on it, which no ending told, has an ending of its own (test/overexall, test/overexall-placed) |
      doc/adventures/over-exall/friction.md (archived: docs-compact-2026-12-28)
    Status: deferred (28 Dec): to decomposition (DR-344). Was: open (26 Nov)
    How: the rolls, Saley's price, the ladder's gust and time's slackness remain
    When: M22-beta, World

  @OR-2261 @P3 @direction
  Scenario: 94 Rules latched by hand on a flag only they write and read, and 3 latches beside one the…
    Wanted: 94 Rules latched by hand on a flag only they write and read, and 3 latches beside one the language keeps,
      are left as written because something outside the corpus names the flag: an adventure's spec asserts or reads it
      (kings-players-2, thrume-depth, gosses-company-voices, hollins, liberty-of-the-ice-small, quittance-voices,
      skeel-company, the-third-night-small and others), a fixture under test/fixtures, a generator in src/world or a
      baseline under doc/architecture. Each is written `once` with its spec reading what the flag stands for (the
      words heard, the state that follows) rather than the latch's name, and the census's baseline lowered; `bun
      scripts/kyr-modern.ts --left` lists them | OR-2260's remainder (28 Nov, modern-1128)
    Status: open (28 Nov)
    How: direction
    When: M22-beta, World

  @OR-670 @P3 @requirement @deferred
  Scenario: Windfall's thin parts (doc/adventures/windfall/friction.md (archived: docs-compact-2026-12-28))
    Wanted: Windfall's thin parts (doc/adventures/windfall/friction.md (archived: docs-compact-2026-12-28)): every ending waits for seven on the fourth
      morning, so a company that settles the orchard on the first day waits or rests three days for it (a
      settled-then-dawn ending would answer, OR-671); the orchard walks by a measure, not from room to room, and the
      map does not show it move; Harrowby's reprieve and Bryony's easing both lead to Midwinter Blossom, so the two
      answers are not told apart; its author looked at no page in the browser, and no human has played it. Checked on
      main, 25 Nov: its listening Wonder does fire (Listen at it, by the orchard, teaches the salt: test/windfall),
      and reach only missed it | doc/adventures/windfall/friction.md (archived: docs-compact-2026-12-28)
    Status: deferred (28 Dec): to decomposition (DR-344). Was: open (25 Nov)
    When: M22-beta, World

  @OR-780 @P3 @requirement @deferred
  Scenario: The Calf in the Tail-Race's thin parts (doc/adventures/tailrace/friction.md (archived: docs-compact-2026-12-28))
    Wanted: The Calf in the Tail-Race's thin parts (doc/adventures/tailrace/friction.md (archived: docs-compact-2026-12-28)): the Dam is a sound and a
      shape, never met but by answering a horn; the tide is the clock in hand-set watch numbers (168, 276, 372, 408,
      414), and "the tide is too low" a refusal, not a fact the sill is read against; Mabet's reading is a refrain
      that does not change as the calf thrives or fails; Waric's oil deal is paid in a fate line, not a keg the
      company can hold, and nothing checks the rape-oil after; Sixty Barrels costs the company nothing beyond its
      prose; its author looked at no page and no human has played it (AU-23). Mended at integration, 25 Nov: six
      topics whose words were all they did each teach what they tell (test/small/inert-acts), Mabet's offer to hold
      the calf's head now what drawing the splinter waits on, her question what her answers ask after, the calf's name
      and Ulkin's knocking sea heard again at the race and the sill, Waric's word on the Dam and his refusal of the
      oil in the Notes; the finder's fifth Waric speaks of is paid (twelve coin), where it had been said and never
      given; the knives route, written and never walked, has its journey; placed as a province of the first country
      (test/tailrace-placed, set out for on the map) | doc/adventures/tailrace/friction.md (archived: docs-compact-2026-12-28)
    Status: deferred (28 Dec): to decomposition (DR-344). Was: open (25 Nov)
    When: M22-beta, World

  @WB-06 @P3 @direction
  Scenario: The report's premise laboratories and its six-work portfolio (a city, a romance, a wilderness…
    Wanted: The report's premise laboratories and its six-work portfolio (a city, a romance, a wilderness epic, a
      religious adventure, a criminal adventure, a planar expedition), each sending a force into another, judged first
      on imaginative distance
    Status: open (18 Nov)
    How: M23, the owner's to commission
    When: M22, lead

  Scenario: hides the First Count's coin in the place, found by a search its country draws
    Spec: test/features/world/ash-count-staged.pin.test.ts
    In: the Ash's count, staged
    Test: hides the First Count's coin in the place, found by a search its country draws

  Scenario: brings the collectors down the road once the count begins, and sends them off by the coin, the oath or the board
    Spec: test/features/world/ash-count-staged.pin.test.ts
    In: the Ash's count, staged
    Test: brings the collectors down the road once the count begins, and sends them off by the coin, the oath or the
      board

  Scenario: is settled by the place's own way past as by the kit's, and stays settled
    Spec: test/features/world/ash-count-staged.pin.test.ts
    In: the Ash's count, staged
    Test: is settled by the place's own way past as by the kit's, and stays settled

  Scenario: may be fought; a force with no captain binds both parts to itself
    Spec: test/features/world/ash-count-staged.pin.test.ts
    In: the Ash's count, staged
    Test: may be fought; a force with no captain binds both parts to itself

  Scenario: says what the staging gives in place of a draw, and draws the rest by the country given
    Spec: test/features/world/ash-count-staged.pin.test.ts
    In: the Ash's count, staged
    Test: says what the staging gives in place of a draw, and draws the rest by the country given

  Scenario: refuses a relation it is not given, and a line it does not say
    Spec: test/features/world/ash-count-staged.pin.test.ts
    In: the Ash's count, staged
    Test: refuses a relation it is not given, and a line it does not say

  @OR-2161 @P3 @requirement
  Scenario: The kits' seeding adventures are not yet stagings of their kits
    Wanted: The kits' seeding adventures are not yet stagings of their kits: The Eel Bell and A Voice for Hexworth
      keep their own bell (a temper and bulk read by colour in one, an alloy and a carry in the other, neither the
      Silent Bell's metal count), and Wet Drusilla its own five-leg passage; re-expressed, their pins and journeys
      would read the kit's installation's ids (eelbell__frame becomes eelbellbellnight__…) and their play would change
      wherever their mechanics are not the kit's | OR-2151's split (kits-1128)
    Status: open (28 Nov)
    How: acceptance: a design call for each seed (the kit grows to hold the seed's mechanic as a drawn variant, or the
      seed keeps it as its own beside a staging of the kit's shared spine: the clock, the fallback light, the ends),
      then the seed's Kyr stages the kit with authored bindings, every replay that changes said exactly how and why
    When: M22-beta, World

  @OR-2165 @P3 @requirement
  Scenario: The Dun Rì line is said in each adventure's rumour, not once by the succession arc
    Wanted: The Dun Rì line is said in each adventure's rumour, not once by the succession arc: "Word from Dun Rì is
      that the succession is open and the Ash is advancing." ends 37 of the 41 countries' rumours, and "The Rì's
      succession is open as the Ash advances." 36 of their heard lines (prose economy); but test/encyclopedia holds
      that every adventure carries the succession crisis and the Ash in its rumour and heard (the Empty Seat's pass,
      36085797d), and in 13 of the 41 (thrume, wrayford, hessel, hume, lull, larum, hollins, ombra, tallow, hexworth,
      leaving, raingourd, tailrace) only the formula names the contest, so striking it breaks that contract |
      OR-2151's split (kits-1128; the whole suite on run 46174783214)
    Status: open (28 Nov)
    How: acceptance: the arc says it once where the company first hears of the far countries (the first rumour a
      town's keeper tells carries the arc's line, the others not: a topic's words by what the company knows, as
      ModuleSource.topic's values, without a second topic per country and town, its start cost read on the ratchet),
      those 13 local lines naming the contest in their own words, and test/encyclopedia's claim rewritten to that (the
      crisis carried once by the arc and in each adventure's own person), said why
    When: M22-beta, World

  @OR-3987 @P3 @direction
  Scenario: Five contrasting short situations
    Wanted: Five contrasting short situations, each judged by its emotional effect in play: a childhood errand, a
      physical predicament, a social confrontation, an encounter with wonder, a return home
    Status: open (29 Nov)
    Sources: the owner, 20 Nov (doc/design/directions-2026-11-20.md), §15, a proving experiment of the seven programs
      (kept whole, not commissioned; filed by the asks audit of 29 Nov)
    When: a direction kept whole

  Scenario: pays the rest of Hester's purse once there is blue to show for it
    Spec: test/woadsel.test.ts
    In: The Blue Hour at Woadsel
    In: mended at integration
    Test: pays the rest of Hester's purse once there is blue to show for it

  Scenario: tells a company away from the Ridge that the town waits for it there
    Spec: test/woadsel.test.ts
    In: The Blue Hour at Woadsel
    In: mended at integration
    Test: tells a company away from the Ridge that the town waits for it there

  @OR-4140 @P3 @requirement @deferred
  Scenario: The Blue Hour at Woadsel's thin parts (doc/adventures/woadsel/friction.md (archived: docs-compact-2026-12-28))
    Wanted: The Blue Hour at Woadsel's thin parts: no danger and no fight (the Ice Stair asks a rope or a climb, and
      nothing else resists); no reward but experience and two purses; no beat reads the company's calling (a painter's
      eye, a bard who can name the colour for Isaure, a ranger on the scree's prints is the one); its endings are told
      wherever in the vale the company stands at the hour; the Ash only as Fustian's pennants; its author looked at no
      page and nobody has played it (AU-23) | doc/adventures/woadsel/friction.md (archived: docs-compact-2026-12-28) (adventure/woadsel), integrated 29
      November
    Status: deferred (28 Dec): to decomposition (DR-344). Was: open (29 Nov): mended at integration: it was in no country, and is a province now (west, the Woadsel vale,
      on fell and heath, its marker Hester); seven talks whose words were all they did teach what they tell; the glasses
      opened wide with the town agreed, a company elsewhere is told the town waits for it on the Ridge (it had stood
      at the Seam unseen); Hester's "the rest when there is blue" is paid once an ending brings the blue back; its prose
      cut to the axe's standard; a witness for the Empty Seat (Ludo Greaves)
    How: a fight or a real danger on the Ice Stair or the Seam (a fall, the cold after dark); a calling's own beat at
      the hut; endings that need the company at the Ladder or the Ridge where they say it is
    When: M22-beta, World

  @OR-4142 @P3 @direction
  Scenario: A kit from the Blue Hour: the diverted gift
    Wanted: A kit from the Blue Hour at Woadsel: a shared gift of the place (an hour's light, a spring, a wind) taken
      by one person for a human reason; the town's loss told by a daily occasion that fails; the taker found by
      evidence (a flash, a mended plank, a supply-carrier's silence); a buyer who profits by the loss; and five ends
      drawn from what the company asked (restore with consent, restore over her, share, widen the room, sell it to
      nobody, or nothing in time). Woadsel stays its own staging; the kit draws the gift, the taker's need and the
      buyer by the country | the integration of the Blue Hour at Woadsel, 29 November
    Status: open (29 Nov)
    How: data/situations/<id>, as the Short-Handed Passage (OR-2151): the spine (the failing occasion, the deadline,
      the five ends) the kit's, the gift and its people drawn; Woadsel restaged on it once the kit holds
    When: M22-beta, World

  Scenario: drowns the lamps and tells Ilsabet, without the gleaning: the drowned lamps
    Spec: test/seventhdark.test.ts
    In: The Seventh Dark
    In: mended at integration
    Test: drowns the lamps and tells Ilsabet, without the gleaning: the drowned lamps

  Scenario: has Ilsabet, told what burns, put out the herald's candle herself, as she says she will
    Spec: test/seventhdark.test.ts
    In: The Seventh Dark
    In: mended at integration
    Test: has Ilsabet, told what burns, put out the herald's candle herself, as she says she will

  @OR-4143 @P3 @requirement @deferred
  Scenario: The Seventh Dark's thin parts (doc/adventures/seventhdark/friction.md (archived: docs-compact-2026-12-28))
    Wanted: The Seventh Dark's thin parts: the felt's leak is a dice gamble no seed's journey holds; of the night's
      four tempers only wind and dew change play (mist hides the cutters' boots, and is otherwise words); a company's
      own light is read only in Selve's open places, never indoors; the scattering and the stubble are at once, and a
      company that breaks the dark cannot try to mend it; no Ash staging, no `after` talk in countries.json, no painting
      asked for; its author looked at no page and nobody has played it (AU-23) | doc/adventures/seventhdark/friction.md (archived: docs-compact-2026-12-28)
      (adventure/seventh-dark), integrated 29 November
    Status: deferred (28 Dec): to decomposition (DR-344). Was: open (29 Nov): mended at integration: it is a province (west, the Selve country, on meadow and fen, its
      marker Ilsabet), placed so that no way in moves; its pitch said the template's words ("What is asked, and why it
      matters") and says its own; eight talks whose words were all they did teach what they tell; Ilsabet, told what
      burns, says she will see to Notler's candle herself and now does (her report had written only what its own
      condition asked); the drowned lamps and the gleaning each have a journey; its prose cut to the axe's standard;
      a witness for the Empty Seat (Ilsabet Quard)
    How: a journey for each temper (a seed that draws wind and leaks, one that draws dew and opens early); a light
      carried indoors read as one in the open; a broken dark that a company can answer (the moths led back by a lamp
      drowned in the mere)
    When: M22-beta, World

  @OR-4145 @P3 @direction
  Scenario: A kit from the Seventh Dark: the kept abstention
    Wanted: A kit from the Seventh Dark: a night a whole place keeps an abstention (a dark, a silence, a fast) for
      something that happens only then; several people who still hold the forbidden thing, each for a reason of their
      own that a talk can find; an outsider with a writ who needs what the night makes; the people whose impairment is
      the night's skill (the blind leadsmen); endings read from what became of each holder. Selve stays its own
      staging; the kit draws the abstention, the holders and the claimant by the country | the integration of the
      Seventh Dark, 29 November
    Status: open (29 Nov)
    How: data/situations/<id>, as the Short-Handed Passage (OR-2151), with a Light concept (OR-4144) for its dark
    When: M22-beta, World

  Scenario: Tegwen, told her window is dark in the water, comes down to the boat: she would not be at home
    Spec: test/sennow.test.ts
    In: The Looking-Water
    In: mended at integration
    Test: Tegwen, told her window is dark in the water, comes down to the boat: she would not be at home

  @OR-4146 @P3 @requirement @deferred
  Scenario: The Looking-Water's thin parts (doc/adventures/sennow/friction.md (archived: docs-compact-2026-12-28))
    Wanted: The Looking-Water's thin parts: the Dark Pass is one act with no check and no witness, and Eluned's answer
      to it a fate line, not play; the boarding rules' lines come before the water's own, so the arrival on the water
      reads jumbled, and Idris and Tegwen arrive in a paragraph the page cuts at three sentences; the astronomy route
      asks `lore`, since `astronomy` is refused (OR-4147); a failed bearing is retried for time only; Mabon is a mood,
      not a person; a player waiting on the quay may not know the boats go out at ten; the red wanderer's sign is the
      one drawn variation and changes a line only; its author looked at no page and nobody has played it (AU-23) |
      doc/adventures/sennow/friction.md (archived: docs-compact-2026-12-28) (adventure/looking-water), integrated 29 November
    Status: deferred (28 Dec): to decomposition (DR-344). Was: open (29 Nov): mended at integration: it is a province (north, the Sennow country, on heath and meadow,
      its marker Tegwen), placed so that no way in moves; its pitch said the template's words and says its own; eleven
      talks whose words were all they did teach what they tell; Tegwen, told her window is dark in the water, says she
      would not be at home, and now comes down to the boat (her answer had changed nothing); Eluned's Teasel was
      Woadsel's painter's surname, and her dead husband had the Empty Seat's claimant's name (Aled): she is Eluned
      Prydderch, and he Gwilym; its prose cut to the axe's standard; a witness for the Empty Seat (Tegwen Corvane)
    How: the maul at the lens asks a check and has a witness (Cadell's watchman), and Eluned's answer is a scene; the
      water's own words told first on the water
    When: M22-beta, World

  @OR-4149 @P3 @direction
  Scenario: A kit from the Looking-Water: the good that costs a wonder
    Wanted: A kit from the Looking-Water: a public work that saves lives (a lamp, a dam, a road) and will spoil a
      wonder that shows only on one occasion a year; the builder who means no harm and a deadline after which the
      work is fixed; a grieving advocate for it, a keeper of the wonder, and an estranged expert whose reconciliation
      makes the measurement that reconciles both (a bearing, a hood); three ends (the modified work, the work as
      drawn, the work wrecked). Sennow stays its own staging; the kit draws the work, the wonder and the people by
      the country | the integration of the Looking-Water, 29 November
    Status: open (29 Nov)
    How: data/situations/<id>, as the Short-Handed Passage (OR-2151), with a Vessel (OR-4148) for its boat
    When: M22-beta, World

  Scenario: has the talks that were only words teach what they tell, and Corwen mend only once he has said he can
    Spec: test/ombry.test.ts
    In: When the Moths Are Late
    In: mended at integration
    Test: has the talks that were only words teach what they tell, and Corwen mend only once he has said he can

  Scenario: has Sister Cuthra tell where the moths come from: Selve, and its night of the dark
    Spec: test/ombry.test.ts
    In: When the Moths Are Late
    In: mended at integration
    Test: has Sister Cuthra tell where the moths come from: Selve, and its night of the dark

  @OR-4150 @P3 @requirement @deferred
  Scenario: When the Moths Are Late's thin parts (doc/adventures/ombry/friction.md (archived: docs-compact-2026-12-28))
    Wanted: When the Moths Are Late's thin parts: the day before dusk is asking people one thing each (the goat
      stair's hazard is rarely met, since Nettie shows the safe way); the vigil between descent and dawn is a handful
      of topics, then waiting; the company's voice and Hesper's endings overlap in feel, and the harp makes the voice
      check rarely worth it; an unwon Hesper leaves The Flight Goes By reachable only by wrong answers; no painting
      names the scarp, the thorn or the moths' lights; nobody has played it | doc/adventures/ombry/friction.md (archived: docs-compact-2026-12-28)
      (adventure/ombry-late-moths), integrated 29 November
    Status: deferred (28 Dec): to decomposition (DR-344). Was: open (29 Nov): mended at integration: it is a province (west, the Ombry country, on hills and heath, its
      marker Cuthra), placed so that no way in moves; its pitch said the template's words and says its own; five talks
      whose words were all they did teach what they tell, and Corwen mends the harp only once he has said he can; one
      cycle with the Seventh Dark (Cuthra and Nan Brisley each tell that Ombry's lampmoths are Selve's lampwings);
      the Teasels are Gwatkins (Teasel is Woadsel's painter's); its prose cut to the axe's standard; a witness for the
      Empty Seat (Sister Cuthra)
    How: a day obstacle (the goat stair met unshown, the harp's glass wanted from the furnace's own batch); the vigil
      given a task (names carried, the eggs counted); the cycle read by play: a dark broken at Selve leaves Ombry's
      scarp empty in a world where both are placed (OR-4152)
    When: M22-beta, World

  @OR-4152 @P3 @direction
  Scenario: A kit from the Seventh Dark and the moths at Ombry: the creature's cycle across two places
    Wanted: A kit from the Seventh Dark and When the Moths Are Late: one creature's life told in two places (it rises
      in one, lays and dies in the other), each place's night its own adventure, and what one place does to the flight
      written to the world so that the other's next night reads it; the claimant (the Llys's factor, the regency's
      herald) wanting what each night leaves | the integration of When the Moths Are Late, 29 November
    Status: open (29 Nov)
    How: data/situations/<id>, as the Short-Handed Passage (OR-2151): a shared world fact for the flight, set by
      Selve's ending and read by Ombry's scarp
    When: M22-beta, World

  Scenario: walks the company off at the Corsey quay, and the north road leads back round the shore
    Spec: data/adventures/leaven/specs/endings.kyr
    Test: the company walks off at the Corsey quay, and the north road leads back round the shore

  Scenario: teaches what its talk tells: the odds open the wager
    Spec: data/adventures/leaven/specs/endings.kyr
    Test: the odds, asked of Hawin, open the wager

  Scenario: teaches what its talk tells: Ysmay names the baker
    Spec: data/adventures/leaven/specs/endings.kyr
    Test: Ysmay, asked about the baker, names him

  Scenario: teaches what its talk tells: a quiet Pan sends you to Rabin
    Spec: data/adventures/leaven/specs/endings.kyr
    Test: a quiet Pan, heard from Ysmay, sends the company to Rabin, who tells of the ear

  @OR-5510 @P3 @requirement @deferred
  Scenario: The Mild Intention's thin parts (doc/adventures/leaven/friction.md (archived: docs-compact-2026-12-28))
    Wanted: The Mild Intention's thin parts: a first leg sailed as called is holed one time in three with no warning
      but a topic (the safe and unsafe acts share a label on purpose); the Weatherwife's hand is lethal to a lone
      novice on some seeds, and a fight begun by Bring shows no odds; one optional fight and no gauntlet; the song is
      sung at mile twenty whatever the hour; the Mother's hunger (96, 150, 230 watches) tuned by arithmetic, not by
      play; Rabin has no arc of his own and cannot be the second ear; seven people on one deck, the Dry Mooring thin;
      the fates kept on borrowed entities; nobody has played it, and no page was looked at |
      doc/adventures/leaven/friction.md (archived: docs-compact-2026-12-28) (adventure/leaven), integrated 1 December
    Status: deferred (28 Dec): to decomposition (DR-344). Was: open (1 Dec): mended at integration: it was in no country, and is a province now (south, the Ullamar
      country, on heath and fell, its marker Avert Maugh); its pitch said the template's words and says its own; ten
      talks whose words were all they did teach what they tell (the odds open the wager, Ysmay names the baker, her
      "quiet" sends the company to Rabin, and knowing how the Pan is read makes the ear's berth an easy check); the
      landing is walked (a Corsey quay, and the north road round the shore back to Maing), and a wrecked crew is set
      down there as the ending tells, never left on the deck; its hazard written in place; its dialogue cut within
      every prose rule (test/small/speech-prose); a witness for the Empty Seat (Avert Maugh). Placed only: reached by the
      world map, which a life earns by a map found (the deep's treasure), never yet by a lead in the reference loop
    How: a warning read from the deck (a sound or a sign) before a bad leg, not only a topic; odds shown for a fight
      begun by Bring; the song keyed to the dead air at night; Rabin's own beat (he hears the hollow once, and is
      right)
    When: M22-beta, World

  @OR-5512 @P3 @direction
  Scenario: A kit from the Mild Intention: the perishable charge and the hungry raider
    Wanted: A kit from the Mild Intention: a living, perishable charge (a starter, a graft, a hive, a sick child)
      carried across a hazard in legs, each leg's danger drawn and read by a sense someone aboard has lost; a keeper
      who cannot put it down; a raider whose price is a share of the charge, not coin; and four ends from the charge's
      state and whether the share was given. The crossing is the Wet Drusilla's and the Sea Is Late's ground too (a
      dry sea sailed or walked): the kit draws the charge, the hazard's sense and the raider by the country | the
      integration of the Mild Intention, 1 December
    Status: open (1 Dec)
    How: data/situations/<id>, as the Short-Handed Passage (OR-2151), with a Vessel (OR-4148) for the sloop
    When: M22-beta, World

  Scenario: is the sea's from the Return: one caught is thrown up on the Rise, the Shell Road drowned, a boat to the quay
    Spec: data/adventures/dryfleet/specs/mended.kyr
    Test: is the sea's from the Return: one caught is thrown up on the Rise, the Shell Road drowned, a boat to the quay

  Scenario: teaches what its talk tells: Sloe's crabs are a sign, Skellow's shame opens him
    Spec: data/adventures/dryfleet/specs/mended.kyr
    Test: teaches what its talk tells: Sloe's crabs are a sign, Skellow's shame opens him

  Scenario: leads a life from the first town into dryfleet by its sign on the green
    Spec: test/features/world/the-town-leads-on.pin.test.ts
    In: World › The town leads on
    Test: leads a life from the first town into dryfleet by its sign on the green

  @OR-5700 @P3 @requirement @deferred
  Scenario: The Sea Is Late's thin parts (doc/adventures/dryfleet/friction.md (archived: docs-compact-2026-12-28))
    Wanted: The Sea Is Late's thin parts: the whole tour takes thirteen hours of a fifty-eight-hour deadline, the rest
      waiting, with no second pressure; no fight, and Skellow's crew never fights for the Cormorant (its plot only
      told); the ride's failure, the persuasion's failure and the pearl wade untested by journey; Orlo, Sloe and the
      Wet Bar's crowd thin, Orlo's fate a joke and not a stake; the Return's fates arrive as one block, where a page
      might tell them over a few turns; nobody has played it, and no page was looked at |
      doc/adventures/dryfleet/friction.md (archived: docs-compact-2026-12-28) (adventure/dryfleet), integrated 1 December
    Status: deferred (28 Dec): to decomposition (DR-344). Was: open (1 Dec): mended at integration: it was in no country, and is a province now (east, on the coast, the
      Seaward Flat on fen and heath, its marker Ketil Auger), led to from the first town after the first return (the
      bucket of harbour mud, asked of the merchant: test/features/world/the-town-leads-on); its pitch said the
      template's words and says its own; twenty-one talks whose words were all they did teach what they tell (Hesper's
      slate names the two signs and shows one mark, Tamsin's stain is an aim, Orlo's fixed mark eases the ride, Sloe's
      crabs are a third sign, Skellow's shame opens him to the plan, Philomel's masque opens its last line), and
      Samphire's warning is chalked on her board; the Return is the country's from then (the Shell Road, the causeway
      and the slipway under the sea, the Fleet's boats and a boat off the Rise to the quay), and a company caught on
      the flat is thrown up on the Tern Rise, hurt, where the ending had told it dead and left it standing; its hazards
      written in place; its Rise renamed the Tern Rise (the Seventh Dark has a Rise); its dialogue cut within every prose
      rule (test/small/speech-prose)
    How: a second pressure (Skellow's crew moving on the Cormorant on the second night, met and fought or talked down);
      the fates told over the morning's turns, not one block; Orlo's stake (the Hare on the Rise or on a roof)
      decided by play
    When: M22-beta, World

  @OR-5701 @P3 @direction
  Scenario: A kit from the Sea Is Late: the late return
    Wanted: A kit from the Sea Is Late: a thing long gone comes back on a known hour (a sea, a river, a migration, a
      comet), and a settlement must believe it in time; a recorder who writes only what is so and turns for two signs;
      a prophet wrong every year who is right the once; heavy worthless goods that become the ballast of the right
      vessel; and the ending read by where each stands when it comes. The crossing of a dry sea is the Mild
      Intention's ground too (OR-5512) | the integration of the Sea Is Late, 1 December
    Status: open (1 Dec)
    How: data/situations/<id>, as the Short-Handed Passage (OR-2151)
    When: M22-beta, World

  Scenario: teaches what its talk tells: Thessaly's word brings Dacey to fourteen
    Spec: data/adventures/rejoinder/specs/mended.kyr
    Test: teaches what its talk tells: Thessaly's word brings Dacey to fourteen

  Scenario: lets Wat leave on the road when nobody brings him to the list, and can be called back with its meaning
    Spec: data/adventures/rejoinder/specs/night.kyr
    Test: lets Wat leave on the road when nobody brings him to the list, and can be called back with its meaning

  Scenario: leads a life from the first town into rejoinder by its sign on the green
    Spec: test/features/world/the-town-leads-on.pin.test.ts
    In: World › The town leads on
    Test: leads a life from the first town into rejoinder by its sign on the green

  @OR-5703 @P3 @requirement @deferred
  Scenario: Rejoinder's thin parts (doc/adventures/rejoinder/friction.md (archived: docs-compact-2026-12-28))
    Wanted: Rejoinder's thin parts: Orla's stay by persuasion and by a cleric's rite written and never journeyed (only
      the hand is); the Reply's listening by day and the Ash's two Pole topics unjourneyed; of the endings only
      sixty_one, wool_night and the_sending played; Orla's one-watch window, which an interface that waits by the hour
      skips; the Rim's cairns painted as a dim ground, with no cairn or cliff painting; the Reply returning its year
      read by no neighbour (no world event); nobody has played it, and no page was looked at |
      doc/adventures/rejoinder/friction.md (archived: docs-compact-2026-12-28) (adventure/rejoinder), integrated 1 December
    Status: deferred (28 Dec): to decomposition (DR-344). Was: open (1 Dec): mended at integration: it was in no country, and is a province now (west, the Reply country
      on fell and heath, its marker Ines Larkin), led to from the first town after the first return (the twist of grey
      wool, asked of the priest: test/features/world/the-town-leads-on); fourteen talks whose words were all they did
      teach what they tell (the cairn's terms, wool, the Caller's price, Jory's wrong order, the count's purpose and the
      Warden's wool to the sergeant), and Thessaly's word is what brings Dacey to fourteen; its one real hole is closed:
      Wat called back by the list's meaning meets his father at fourteen, off the list, where the dawn had told him
      gone on the carter's cart; its dialogue cut within every prose rule (test/small/speech-prose); a witness for the
      Empty Seat (Ines Larkin)
    How: a journey for the rite and the persuasion; Orla's window announced a watch before (a sound on the Rim), so that
      waiting by the hour stops for it; a cairn painting from the corpus; "the Reply returned its year" as a world event
    When: M22-beta, World

  @OR-5704 @P3 @direction
  Scenario: A kit from Rejoinder: the delayed voice
    Wanted: A kit from Rejoinder: words sent now arrive later, on a known night, at a fixed address (an echo, a letter
      by a slow post, a message in a bottle, a bell's toll heard a valley over); a custom against telling ahead what
      will arrive (forestalling), which strangers alone may break; a refusal hung in public (wool); a message sent to
      the wrong address, and the two it should have reached; the night read by who stands where when each voice lands
      | the integration of Rejoinder, 1 December
    Status: open (1 Dec)
    How: data/situations/<id>, as the Short-Handed Passage (OR-2151), with OR-5702's ending told over turns
    When: M22-beta, World

  Scenario: teaches what its talk tells: the Hollow nobody stands
    Spec: data/adventures/stillhours/specs/mended.kyr
    Test: teaches what its talk tells: the Hollow nobody stands

  Scenario: leads a life from the first town into stillhours by its sign on the green
    Spec: test/features/world/the-town-leads-on.pin.test.ts
    In: World › The town leads on
    Test: leads a life from the first town into stillhours by its sign on the green

  @OR-5706 @P3 @requirement @deferred
  Scenario: The Still Hours' thin parts (doc/adventures/stillhours/friction.md (archived: docs-compact-2026-12-28))
    Wanted: The Still Hours' thin parts: a wait-heavy middle (from dusk to the Walk a company can only wait); the Hollow
      stands by itself, its holding earning only crowns; a flinch is a count, and the text never says who flinched;
      the Mere's scenes short, Orrin met again only in Both; every ending on a clock (day 2, 18:00), never an act of the
      player's; the Leaner told by a chapter, a sign, a wonder and a state in one step; the Long Way ending has no
      journey; Orrin's first name shared with Orrin Gadd and Orrin Day; nobody has played it, and no page was looked at
      | doc/adventures/stillhours/friction.md (archived: docs-compact-2026-12-28) (adventure/standing-wood), integrated 1 December
    Status: deferred (28 Dec): to decomposition (DR-344). Was: open (1 Dec): mended at integration: its id was haywad, which A Whale on Haywad Moor also takes, and is
      stillhours (data/adventures/stillhours, test/stillhours); it was in no country, and is a province now (south,
      Haywad on the Sellow, on wood and meadow, its marker Edda Wendle), led to from the first town after the first
      return (the seedlings in a bread-crock, asked of the priest: test/features/world/the-town-leads-on); south, as its
      author proposed, puts it first among s4's leads (before the Mild Intention), where east would have put its way in
      two hexes from s0's first town and north first on s0 and s7; sixteen talks whose words were all they did teach what
      they tell; a row's circumlocution named ("Tell Edda that Rogot Lantry saw Orrin walk with the wood"); its pitch
      said the template's words and says its own; its acts written at their place; its dialogue cut within every prose
      rule (test/small/speech-prose); a witness for the Empty Seat (Edda Wendle)
    How: the endings on an act ("Go home") rather than the clock; the afternoon given work (Rogot's lamps fitted, the
      Way chalked); the Long Way journeyed; Orrin renamed if the author agrees
    When: M22-beta, World

  @OR-5707 @P3 @direction
  Scenario: A kit from the Still Hours: the vigil
    Wanted: A kit from the Still Hours: a held posture in beats (a doorway stood, a watch kept, a breath held), each beat
      a check against the vigil's own difficulty, eased by what was prepared (a lamp, a word taught at noon); a passing
      force that goes round what holds and through what moves; doors that are stood, scarred or lost at dawn; and a
      person for whom the company holds a post so that they can leave it | the integration of the Still Hours, 1
      December
    Status: open (1 Dec)
    How: data/situations/<id>, as the Short-Handed Passage (OR-2151), with OR-5708's Vigil form
    When: M22-beta, World

  Scenario: takes a company left on the hill off by boat when it goes down, and the hill is gone from the hard
    Spec: data/adventures/winnard/specs/mended.kyr
    Test: takes a company left on the hill off by boat when it goes down, and the hill is gone from the hard

  Scenario: teaches what its talk tells: the stroll, the Walk home
    Spec: data/adventures/winnard/specs/mended.kyr
    Test: teaches what its talk tells: the stroll, the Walk home

  Scenario: leads a life from the first town into winnard by its sign on the green
    Spec: test/features/world/the-town-leads-on.pin.test.ts
    In: World › The town leads on
    Test: leads a life from the first town into winnard by its sign on the green

  @OR-5709 @P3 @requirement @deferred
  Scenario: The Fair on Old Winnard's thin parts (doc/adventures/winnard/friction.md (archived: docs-compact-2026-12-28))
    Wanted: The Fair on Old Winnard's thin parts: the middle of the second day thin (a stroll and a wait); the Hilltop
      wedding's vows told, never played; Folle, Jos and Teasel thin, Teasel's boat only mentioned until the hill goes
      down; the stroll's ten vignettes drawn by `dice(clock)`, not a Deem table; the hatch told by rules not anchored
      to the company; untested: the landward procession's talk with Merrin on the Foot, Bywad's sell topic, the lore
      and woodcraft signs, Evey's duet roll; nobody has played it, and no page was looked at |
      doc/adventures/winnard/friction.md (archived: docs-compact-2026-12-28) (adventure/winnard-fair), integrated 1 December
    Status: deferred (28 Dec): to decomposition (DR-344). Was: open (1 Dec): mended at integration: it was in no country, and is a province now (south, the Hexam Slakes
      on fen and meadow, its marker Ludo Thorne), led to from the first town after the first return (the warm pearls,
      asked of the merchant: test/features/world/the-town-leads-on); the hill's going down is the country's from then
      (whoever is left on the shell, under it, on the flat or on the causeway is taken off by Teasel's boat to the
      hard, where the hill is seen gone; it had stood on a hill the endings sank, the causeway drowned, with no way
      off); nine talks and the stroll, whose words were all they did, teach what they tell (the stroll's eels and
      palm no longer claim a sale); its pitch said the template's words and says its own; its dialogue cut within
      every prose rule (test/small/speech-prose); a witness for the Empty Seat (Nan Ibb)
    How: the vows played on the Hilltop; Teasel's boat a way on the third evening (to the Brow, for a price); the
      stroll's vignettes a module table drawn by seed (OR-5708's Table); the hatch heard at a distance from the hard
    When: M22-beta, World

  @OR-5710 @P3 @direction
  Scenario: A kit from the Fair on Old Winnard: the fair on the nest
    Wanted: A kit from the Fair on Old Winnard: a festival set on a thing it does not know is alive (a hill, a whale, a
      reef), its custom turned the wrong way generations ago (the lamps landward); levers each with a social, a skilled
      and a coin way, failure costing a person rather than ending play; a collector who wants the wonder in a jar and can
      be offered the thing itself; and the ending read by how many levers were pulled. Its kin: the Sea Is Late
      (OR-5701) and A Whale on Haywad Moor | the integration of the Fair on Old Winnard, 1 December
    Status: open (1 Dec)
    How: data/situations/<id>, as the Short-Handed Passage (OR-2151)
    When: M22-beta, World

  Scenario: breaks the green and the mill when nothing is done and the wool is pulled down
    Spec: data/adventures/latethunder/specs/mended.kyr
    Test: breaks the green and the mill when nothing is done and the wool is pulled down

  Scenario: teaches what its talk tells: Brattle's signs
    Spec: data/adventures/latethunder/specs/mended.kyr
    Test: teaches what its talk tells: Brattle's signs

  Scenario: leads a life from the first town into latethunder by its sign on the green
    Spec: test/features/world/the-town-leads-on.pin.test.ts
    In: World › The town leads on
    Test: leads a life from the first town into latethunder by its sign on the green

  @OR-5900 @P3 @requirement @deferred
  Scenario: The Late Thunder's thin parts (doc/adventures/latethunder/friction.md (archived: docs-compact-2026-12-28))
    Wanted: The Late Thunder's thin parts: nothing to do at the oak but look, and the cap that "has finished falling"
      told, never given; Tarlow (the author's Maugh Tarlow) one-note, the Ash's link to Dun Rì told only in the endings;
      the wax the only gear (no use for a bell-lining, rope or a second listener); talk takes no time, so the dread is
      in the first two days and not the last hour; `reach` alone ends at the wool; nobody has played it, and no page
      was looked at | doc/adventures/latethunder/friction.md (archived: docs-compact-2026-12-28) (adventure/late-thunder), integrated 1 December
    Status: deferred (28 Dec): to decomposition (DR-344). Was: open (1 Dec): mended at integration: it was in no country, and is a province now (north, the Brattle
      Cleugh on fell and meadow, its way in by the sea, its marker Drice Mirelow), led to from the first town after
      the first return (the hush-wax, asked of the innkeeper: test/features/world/the-town-leads-on); its placed
      bundle carried the site alone and carries the folk and the thunder; left to break on the village, the thunder
      breaks it (the green's windows and the mill-wheel stay broken: the ending had said so in its words alone); nine
      talks whose words were all they did teach what they tell; Odiot Larkin and Maugh Tarlow renamed Odiot Ambrey and
      Cosmo Tarlow (Rejoinder's Larkin, Leaven's Maugh); its dialogue cut within every prose rule
      (test/small/speech-prose; 60 faults to none); three labels that hid a question-word say what they tell
      (test/small/label-lint); a witness for the Empty Seat (Hawin Ashgrove)
    How: the cap given at the oak once Bease is down; Tarlow's report written to the Ash's canon; the ring and the
      call each taking the hour they take, so that the third afternoon is the race
    When: M22-beta, World

  @OR-5901 @P3 @direction
  Scenario: A kit from the Late Thunder: the held phenomenon
    Wanted: A kit from the Late Thunder: a held phenomenon (a sound, a light, a breath) that advances on a place on a
      schedule, with its harmless-looking default the sad ending; three ways to put it to rest, each a moral shape
      (smother it, take it into a vessel, answer it), each earned by talk; doing nothing a real ending at a cost, not
      a fail state; drawn for generated hamlets from a Deem table of held things | the integration of the Late
      Thunder, 1 December
    Status: open (1 Dec)
    How: data/situations/<id>, as the Short-Handed Passage (OR-2151), with OR-5902's Front
    When: M22-beta, World

  Scenario: tells the Pedestrian over Six, not both
    Spec: data/adventures/ridgerace/specs/mended.kyr
    Test: tells the Pedestrian over Six, not both

  Scenario: teaches what its talk tells: the eagle that is a cock
    Spec: data/adventures/ridgerace/specs/mended.kyr
    Test: teaches what its talk tells: the eagle that is a cock

  Scenario: leads a life from the first town into ridgerace by its sign on the green
    Spec: test/features/world/the-town-leads-on.pin.test.ts
    In: World › The town leads on
    Test: leads a life from the first town into ridgerace by its sign on the green

  @OR-5904 @P3 @requirement @deferred
  Scenario: The Ridge Race's thin parts (doc/adventures/ridgerace/friction.md (archived: docs-compact-2026-12-28))
    Wanted: The Ridge Race's thin parts: the roof rooms have no paintings (a town seen from its roofs is wanted); no
      other runners are modelled, only told; Jessamy and Pip have few topics, and Pip is never met again but in the
      endings; a company not entered is told it is out only by the sign at the gable; Fenn in the taproom does not
      answer a shutter opened at midday; the Gap and the attic differ by one watch, invisible to a player; the
      hurdles are four hand-written blocks and the names hand-written; nobody has played it, and no page was looked at
      | doc/adventures/ridgerace/friction.md (archived: docs-compact-2026-12-28) (adventure/ridgerace), integrated 1 December
    Status: deferred (28 Dec): to decomposition (DR-344). Was: open (1 Dec): mended at integration: its own countries.json entry taken in and given a lead (south,
      Thackrow on meadow and heath, its marker Mother Wickes), led to from the first town after the first return (the
      race bill on the green, asked of the merchant: test/features/world/the-town-leads-on, past the deserters' toll,
      OR-5903); the Pedestrian told over Six where both held (the engine's "contested"); five talks whose words were
      all they did teach what they tell (the eagle, Pip's cellar, Fenn's rule, Abel's boots, the comb); Pip Larkin is
      Pip Pickett (Rejoinder has a Larkin); Fenn's latch written `once` (test/small/kyr-modern); its dialogue cut
      within every prose rule (test/small/speech-prose; 15 faults to none); a label that hid a question-word says
      what it means; a witness for the Empty Seat (Mother Wickes)
    How: the other runners as people with a pace (OR-5906's Contest); Pip at the gable in a Race she may run; Fenn
      answering the open shutter in the taproom
    When: M22-beta, World

  @OR-5905 @P3 @direction
  Scenario: A kit from the Ridge Race: the contest over a quarrel
    Wanted: A kit from the Ridge Race: a town's contest (a race, a match, a show) whose course runs past an old quarrel
      that everyone goes round; a favourite whose pace depends on the quarrel; hurdles drawn at install, each
      foreshadowed before the start and each with its skill and a slow safe way; the winner's single Wish as the
      moral choice (a child's right, money, a door, the Wish given away, nothing) | the integration of the Ridge
      Race, 1 December
    Status: open (1 Dec)
    How: data/situations/<id>, as the Short-Handed Passage (OR-2151), with OR-5906's Contest
    When: M22-beta, World

  Scenario: sends the Pelters home up the Stair together when Marde speaks her own words
    Spec: data/adventures/lowlight/specs/mended.kyr
    Test: sends the Pelters home up the Stair together when Marde speaks her own words

  Scenario: opens Marde about the rope when she is told Holin lives
    Spec: data/adventures/lowlight/specs/mended.kyr
    Test: opens Marde about the rope when she is told Holin lives

  Scenario: leads a life from the first town into lowlight by its sign on the green
    Spec: test/features/world/the-town-leads-on.pin.test.ts
    In: World › The town leads on
    Test: leads a life from the first town into lowlight by its sign on the green

  @OR-5907 @P3 @requirement @deferred
  Scenario: Act Three at Lowlight's thin parts (doc/adventures/lowlight/friction.md (archived: docs-compact-2026-12-28))
    Wanted: Act Three at Lowlight's thin parts: Marde and Holin never exchange a line in play, their meeting only the
      ending's; whether a Bore two hours early with Morwy's route and Marde's walk is thrilling or unfair wants play;
      untested by any walk: Marde plain then at the Stair in time, Morwy on Holin's fear, the eel oil and the mask
      mending Cue, the walk with Elowy and Quince together under the Bore, and every Bore that comes mid-scene; the
      clock starts in the morning where the night festival wants dusk; nobody has played it, and no page was looked at
      | doc/adventures/lowlight/friction.md (archived: docs-compact-2026-12-28) (adventure/lowlight), integrated 1 December
    Status: deferred (28 Dec): to decomposition (DR-344). Was: open (1 Dec): mended at integration: it was in no country, and is a province now (south, the Pellmouth
      country on fen and heath, its marker Marde Pelter), led to from the first town after the first return (the
      salt-stained playbill, asked of the innkeeper: test/features/world/the-town-leads-on); the scene's endings are
      the world's (the Pelters walk home up the Stair together, or go down through the boards; the drummer goes up
      alone or back to his apple; the understudy is paid the six crowns the ending gave); the Reeve's six crowns for
      anything out of the theatre, promised and never paid, no longer promised; five talks whose words were all they
      did teach what they tell, and telling Marde that Holin lives opens her about the rope; Maugh and Tibyl renamed
      Morwy and Elowy (Leaven's Maugh, the Still Hours' Tibyl Sellow); its dialogue cut within every prose rule
      (test/small/speech-prose; 34 faults to none); two labels that hid a question-word say what they tell; a witness
      for the Empty Seat (Marde Pelter)
    How: a staged exchange between Marde and Holin on the boards before the last scene; the Ebb begun at dusk by an
      Occasion (OR-5909's start hour)
    When: M22-beta, World

  @OR-5908 @P3 @direction
  Scenario: A kit from Act Three at Lowlight: the go-between with a deadline
    Wanted: A kit from Act Three at Lowlight: a wonder with a clock (a night the sea is out, an hour the door is open)
      that frames a quarrel between two people who cannot meet; the company the go-between, carrying one object of
      recognition by more than one road; gifts dealt at install that change the route, not the words; a plain mask (a
      means that will not let its bearer lie) changing what the same act means; the clock's coming a cost, not a death
      | the integration of Act Three at Lowlight, 1 December
    Status: open (1 Dec)
    How: data/situations/<id>, as the Short-Handed Passage (OR-2151)
    When: M22-beta, World

  Scenario: teaches what its talk tells: the Stand on the open field
    Spec: data/adventures/glassfall/specs/mended.kyr
    Test: teaches what its talk tells: the Stand on the open field

  Scenario: leads a life from the first town into glassfall by its sign on the green
    Spec: test/features/world/the-town-leads-on.pin.test.ts
    In: World › The town leads on
    Test: leads a life from the first town into glassfall by its sign on the green

  Scenario: teaches what its talk tells: Hesper's husband at the Quay
    Spec: data/adventures/haywad/specs/mended.kyr
    Test: teaches what its talk tells: Hesper's husband at the Quay

  Scenario: leads a life from the first town into haywad by its sign on the green
    Spec: test/features/world/the-town-leads-on.pin.test.ts
    In: World › The town leads on
    Test: leads a life from the first town into haywad by its sign on the green

  Scenario: teaches what its talk tells: the Warden's eyes
    Spec: data/adventures/candlewing/specs/mended.kyr
    Test: teaches what its talk tells: the Warden's eyes

  Scenario: teaches what its talk tells: the Fete lit at seven
    Spec: data/adventures/candlewing/specs/mended.kyr
    Test: teaches what its talk tells: the Fete lit at seven

  Scenario: teaches what its talk tells: no time left to blow amber
    Spec: data/adventures/candlewing/specs/mended.kyr
    Test: teaches what its talk tells: no time left to blow amber

  Scenario: keeps the mere sand for a company that knows what it is for, and carries it as a sack
    Spec: data/adventures/candlewing/specs/mended.kyr
    Test: keeps the mere sand for a company that knows what it is for, and carries it as a sack

  Scenario: sells a jar of live candlewings the company carries
    Spec: data/adventures/candlewing/specs/mended.kyr
    Test: sells a jar of live candlewings the company carries

  Scenario: leads a life from the first town into candlewing by its sign on the green
    Spec: test/features/world/the-town-leads-on.pin.test.ts
    In: World › The town leads on
    Test: leads a life from the first town into candlewing by its sign on the green

  Scenario: lends Pellick's tyre-iron when it is asked for
    Spec: data/adventures/whaleface/specs/mended.kyr
    Test: lends Pellick's tyre-iron when it is asked for

  Scenario: teaches what its talk tells: Ostrel's winter
    Spec: data/adventures/whaleface/specs/mended.kyr
    Test: teaches what its talk tells: Ostrel's winter

  Scenario: teaches what its talk tells: why Olwen keeps to her yard
    Spec: data/adventures/whaleface/specs/mended.kyr
    Test: teaches what its talk tells: why Olwen keeps to her yard

  Scenario: remembers who wedged the capstan when the whale goes up
    Spec: data/adventures/whaleface/specs/mended.kyr
    Test: remembers who wedged the capstan when the whale goes up

  Scenario: leads a life from the first town into whaleface by its sign on the green
    Spec: test/features/world/the-town-leads-on.pin.test.ts
    In: World › The town leads on
    Test: leads a life from the first town into whaleface by its sign on the green

  Scenario: keeps the wedding waiting through the first dusk
    Spec: data/adventures/skirl/specs/mended.kyr
    Test: keeps the wedding waiting through the first dusk

  Scenario: teaches what its talk tells: the wedding at dusk tomorrow, and aims at the cantor
    Spec: data/adventures/skirl/specs/mended.kyr
    Test: teaches what its talk tells: the wedding at dusk tomorrow, and aims at the cantor

  Scenario: teaches what its talk tells: Haldo's fare
    Spec: data/adventures/skirl/specs/mended.kyr
    Test: teaches what its talk tells: Haldo's fare

  Scenario: teaches what its talk tells: the Span at midsummer
    Spec: data/adventures/skirl/specs/mended.kyr
    Test: teaches what its talk tells: the Span at midsummer

  Scenario: leads a life from the first town into skirl by its sign on the green
    Spec: test/features/world/the-town-leads-on.pin.test.ts
    In: World › The town leads on
    Test: leads a life from the first town into skirl by its sign on the green

  Scenario: leads a life from the first town into leftoff by its sign on the green
    Spec: test/features/world/the-town-leads-on.pin.test.ts
    In: World › The town leads on
    Test: leads a life from the first town into leftoff by its sign on the green

  Scenario: leads a life from the first town into longline by its sign on the green
    Spec: test/features/world/the-town-leads-on.pin.test.ts
    In: World › The town leads on
    Test: leads a life from the first town into longline by its sign on the green

  Scenario: leads a life from the first town into gaddow by its sign on the green
    Spec: test/features/world/the-town-leads-on.pin.test.ts
    In: World › The town leads on
    Test: leads a life from the first town into gaddow by its sign on the green

  Scenario: leads a life from the first town into drumble by its sign on the green
    Spec: test/features/world/the-town-leads-on.pin.test.ts
    In: World › The town leads on
    Test: leads a life from the first town into drumble by its sign on the green

  Scenario: leads a life from the first town into crowle by its sign on the green
    Spec: test/features/world/the-town-leads-on.pin.test.ts
    In: World › The town leads on
    Test: leads a life from the first town into crowle by its sign on the green

  Scenario: leads a life from the first town into bounds by its sign on the green
    Spec: test/features/world/the-town-leads-on.pin.test.ts
    In: World › The town leads on
    Test: leads a life from the first town into bounds by its sign on the green

  Scenario: leads a life from the first town into strawking by its sign on the green
    Spec: test/features/world/the-town-leads-on.pin.test.ts
    In: World › The town leads on
    Test: leads a life from the first town into strawking by its sign on the green

  Scenario: leads a life from the first town into soulby by its sign on the green
    Spec: test/features/world/the-town-leads-on.pin.test.ts
    In: World › The town leads on
    Test: leads a life from the first town into soulby by its sign on the green

  Scenario: leads a life from the first town into lotforty by its sign on the green
    Spec: test/features/world/the-town-leads-on.pin.test.ts
    In: World › The town leads on
    Test: leads a life from the first town into lotforty by its sign on the green

  Scenario: leads a life from the first town into lastnote by its sign on the green
    Spec: test/features/world/the-town-leads-on.pin.test.ts
    In: World › The town leads on
    Test: leads a life from the first town into lastnote by its sign on the green

  Scenario: leads a life from the first town into bearsrind by its sign on the green
    Spec: test/features/world/the-town-leads-on.pin.test.ts
    In: World › The town leads on
    Test: leads a life from the first town into bearsrind by its sign on the green

  Scenario: the hill is kept: two remember, Eluned reads the name, the valley answers
    Spec: data/adventures/leftoff/specs/hill.kyr
    Test: the hill is kept: two remember, Eluned reads the name, the valley answers

  Scenario: the hill is rubbed out if nothing is done
    Spec: data/adventures/leftoff/specs/hill.kyr
    Test: the hill is rubbed out if nothing is done

  Scenario: Dunmore, told how the stile is passed, goes up with his board: two hundred and twelve
    Spec: data/adventures/leftoff/specs/hill.kyr
    Test: Dunmore, told how the stile is passed, goes up with his board: two hundred and twelve

  Scenario: the hill is drawn again when Hywel lends the cord, and Eluned inks it
    Spec: data/adventures/leftoff/specs/hill.kyr
    Test: the hill is drawn again when Hywel lends the cord, and Eluned inks it

  Scenario: those given a name back talk as those who have it
    Spec: data/adventures/leftoff/specs/mended.kyr
    Test: those given a name back talk as those who have it

  Scenario: at the reading only those who remember say aye, before what comes of it is told
    Spec: data/adventures/leftoff/specs/mended.kyr
    Test: at the reading only those who remember say aye, before what comes of it is told

  Scenario: the clerk led up the hill is met there, counting, and takes back his scarf
    Spec: data/adventures/leftoff/specs/mended.kyr
    Test: the clerk led up the hill is met there, counting, and takes back his scarf

  Scenario: one question opens the next: the boy before what he would know, the clerk's errand before his form
    Spec: data/adventures/leftoff/specs/mended.kyr
    Test: one question opens the next: the boy before what he would know, the clerk's errand before his form

  Scenario: Nest, her sister known to her again, will take the second cup to Dun Rì
    Spec: data/adventures/leftoff/specs/mended.kyr
    Test: Nest, her sister known to her again, will take the second cup to Dun Rì

  Scenario: a child, a harbour-master and a widow each give a rag, and the tail is bent on
    Spec: data/adventures/longline/specs/tail.kyr
    Test: a child, a harbour-master and a widow each give a rag, and the tail is bent on

  Scenario: a winch that slips still earns its rag, and Dame Hale, who refused, gives hers once she hears that the slip never blamed her
    Spec: data/adventures/longline/specs/tail.kyr
    Test: a winch that slips still earns its rag, and Dame Hale, who refused, gives hers once she hears that the slip never blamed her

  Scenario: Ysolt's silk is paid for with Ottoline's pattern, and Merrin keeps her off the Widow until she signs whose it is
    Spec: data/adventures/longline/specs/tail.kyr
    Test: Ysolt's silk is paid for with Ottoline's pattern, and Merrin keeps her off the Widow until she signs whose it is

  Scenario: from the rags to the word up the line, the first day has something to do until the wind turns
    Spec: data/adventures/longline/specs/tail.kyr
    Test: from the rags to the word up the line, the first day has something to do until the wind turns

  Scenario: told the truth, Aldith lights a fire, and Merrin rides to it
    Spec: data/adventures/longline/specs/turn.kyr
    Test: told the truth, Aldith lights a fire, and Merrin rides to it

  Scenario: nobody rides, and the woman on the Anvil has the line
    Spec: data/adventures/longline/specs/turn.kyr
    Test: nobody rides, and the woman on the Anvil has the line

  Scenario: nothing is sent, and the Widow goes out into a dusk with no fire in it
    Spec: data/adventures/longline/specs/turn.kyr
    Test: nothing is sent, and the Widow goes out into a dusk with no fire in it

  Scenario: told a kind lie, Aldith crosses in a coracle, hears it on the slip, and lets the line go herself
    Spec: data/adventures/longline/specs/turn.kyr
    Test: told a kind lie, Aldith crosses in a coracle, hears it on the slip, and lets the line go herself

  Scenario: a rider goes up with the Bonxie not kept busy, and comes down in the Quern
    Spec: data/adventures/longline/specs/turn.kyr
    Test: a rider goes up with the Bonxie not kept busy, and comes down in the Quern

  Scenario: Brune, asked to stand off at slack water, has the rider out of the Quern
    Spec: data/adventures/longline/specs/turn.kyr
    Test: Brune, asked to stand off at slack water, has the rider out of the Quern

  Scenario: Merrin's Gull keeps the Bonxie busy, and leaves the harness to Corvin
    Spec: data/adventures/longline/specs/turn.kyr
    Test: Merrin's Gull keeps the Bonxie busy, and leaves the harness to Corvin

  Scenario: Ysolt's lesson puts you in the harness
    Spec: data/adventures/longline/specs/turn.kyr
    Test: Ysolt's lesson puts you in the harness

  Scenario: a rider comes down on the Anvil with nothing sent, and no fire to come down by
    Spec: data/adventures/longline/specs/turn.kyr
    Test: a rider comes down on the Anvil with nothing sent, and no fire to come down by

  Scenario: a lift called wrong costs the hour and not the turn
    Spec: data/adventures/longline/specs/turn.kyr
    Test: a lift called wrong costs the hour and not the turn

  Scenario: told by one who does not know which flies better, Merrin has Ysolt show her, and Ysolt rides
    Spec: data/adventures/longline/specs/turn.kyr
    Test: told by one who does not know which flies better, Merrin has Ysolt show her, and Ysolt rides

  Scenario: the turn comes and goes with the Widow on the ground
    Spec: data/adventures/longline/specs/turn.kyr
    Test: the turn comes and goes with the Widow on the ground

  Scenario: Edda Poll does not answer a knock, and opens to a face at the window
    Spec: data/adventures/gaddow/specs/water.kyr
    Test: Edda Poll does not answer a knock, and opens to a face at the window

  Scenario: the flight tried with one lockful sinks back, and says how the cut stands
    Spec: data/adventures/gaddow/specs/water.kyr
    Test: the flight tried with one lockful sinks back, and says how the cut stands

  Scenario: refused the key, the company has Bray's leat for a promise, and the Orchard is seen from his roof
    Spec: data/adventures/gaddow/specs/water.kyr
    Test: refused the key, the company has Bray's leat for a promise, and the Orchard is seen from his roof

  Scenario: Bray's leat is bought for eight gold, and nobody is promised a roof
    Spec: data/adventures/gaddow/specs/water.kyr
    Test: Bray's leat is bought for eight gold, and nobody is promised a roof

  Scenario: the key lifted, the ducks led off with bread and the secret kept: the Orchard goes up over three dark doors
    Spec: data/adventures/gaddow/specs/water.kyr
    Test: the key lifted, the ducks led off with bread and the secret kept: the Orchard goes up over three dark doors

  Scenario: caught at the tin, the company has no key of Gil's asking, and Bray's gate is still to be had
    Spec: data/adventures/gaddow/specs/water.kyr
    Test: caught at the tin, the company has no key of Gil's asking, and Bray's gate is still to be had

  Scenario: the keepers at one table, the pockets worked, the Orchard in bloom, and three lamps answered by hand
    Spec: data/adventures/gaddow/specs/night.kyr
    Test: the keepers at one table, the pockets worked, the Orchard in bloom, and three lamps answered by hand

  Scenario: refused at the first asking, Edda Poll is brought round by three lamps the parish remembers
    Spec: data/adventures/gaddow/specs/night.kyr
    Test: refused at the first asking, Edda Poll is brought round by three lamps the parish remembers

  Scenario: the notes carried and the table missed, the three of them sit down without the company
    Spec: data/adventures/gaddow/specs/night.kyr
    Test: the notes carried and the table missed, the three of them sit down without the company

  Scenario: Edda Poll told of behind her back shuts her door, and two lamps are shown
    Spec: data/adventures/gaddow/specs/night.kyr
    Test: Edda Poll told of behind her back shuts her door, and two lamps are shown

  Scenario: a company that never asked learns at the fuse-board that Perdita Quinnell cannot see it
    Spec: data/adventures/gaddow/specs/night.kyr
    Test: a company that never asked learns at the fuse-board that Perdita Quinnell cannot see it

  Scenario: the parish carries the shells up the hill, and a third of the red apples fail
    Spec: data/adventures/gaddow/specs/night.kyr
    Test: the parish carries the shells up the hill, and a third of the red apples fail

  Scenario: with no water, the Orchard is lit where she lies
    Spec: data/adventures/gaddow/specs/night.kyr
    Test: with no water, the Orchard is lit where she lies

  Scenario: the lamp left lit burns the Orchard on the afternoon of Wassail Day
    Spec: data/adventures/gaddow/specs/night.kyr
    Test: the lamp left lit burns the Orchard on the afternoon of Wassail Day

  Scenario: nothing done, midnight passes on Wassail Night
    Spec: data/adventures/gaddow/specs/night.kyr
    Test: nothing done, midnight passes on Wassail Night

  Scenario: the day after, Gil stands at Edda Poll's window, and she opens at noon
    Spec: data/adventures/gaddow/specs/after.kyr
    Test: the day after, Gil stands at Edda Poll's window, and she opens at noon

  Scenario: a company aboard at the spark is thrown clear onto the lock
    Spec: data/adventures/gaddow/specs/after.kyr
    Test: a company aboard at the spark is thrown clear onto the lock

  Scenario: by the end of the week the rains lift the boat that was left where it lay
    Spec: data/adventures/gaddow/specs/after.kyr
    Test: by the end of the week the rains lift the boat that was left where it lay

  Scenario: the secret kept, Edda Poll has her lock still once Wassail Night is over
    Spec: data/adventures/gaddow/specs/after.kyr
    Test: the secret kept, Edda Poll has her lock still once Wassail Night is over

  Scenario: Orrin Bray, promised a tree over the head basin, has none to see when it is lit in the pound
    Spec: data/adventures/gaddow/specs/after.kyr
    Test: Orrin Bray, promised a tree over the head basin, has none to see when it is lit in the pound

  Scenario: nobody moves by dusk on the third day, and the Dame has a table and nobody across it
    Spec: data/adventures/drumble/specs/after.kyr
    Test: nobody moves by dusk on the third day, and the Dame has a table and nobody across it

  Scenario: resigned, the village has gone west a day after, and the Dame sits at an empty board
    Spec: data/adventures/drumble/specs/after.kyr
    Test: resigned, the village has gone west a day after, and the Dame sits at an empty board

  Scenario: the game drawn, the Dame may still be asked about the gate she has been offered
    Spec: data/adventures/drumble/specs/after.kyr
    Test: the game drawn, the Dame may still be asked about the gate she has been offered

  Scenario: the Dame's leave is asked, and the stone in the Cut goes home to its own square
    Spec: data/adventures/drumble/specs/move.kyr
    Test: the Dame's leave is asked, and the stone in the Cut goes home to its own square

  Scenario: another world has another stone in the Cut, and a stone's own square is what its book says
    Spec: data/adventures/drumble/specs/move.kyr
    Test: another world has another stone in the Cut, and a stone's own square is what its book says

  Scenario: Tobe Hobnail, shown Hetty's book, is Drumble's Caller
    Spec: data/adventures/drumble/specs/move.kyr
    Test: Tobe Hobnail, shown Hetty's book, is Drumble's Caller

  Scenario: the Reeve may be brought to it by the prints alone, and the Dame is never met
    Spec: data/adventures/drumble/specs/move.kyr
    Test: the Reeve may be brought to it by the prints alone, and the Dame is never met

  Scenario: refused once on the prints, the Reeve waits for something with a hand to it
    Spec: data/adventures/drumble/specs/move.kyr
    Test: refused once on the prints, the Reeve waits for something with a hand to it

  Scenario: a resignation shouted down is not put again
    Spec: data/adventures/drumble/specs/move.kyr
    Test: a resignation shouted down is not put again

  Scenario: Dorrit Scrimmet, told what the Dame would do without them, will not have it put
    Spec: data/adventures/drumble/specs/move.kyr
    Test: Dorrit Scrimmet, told what the Dame would do without them, will not have it put

  Scenario: the Reeve's own move is made, and the stone in the Cut stays where it is
    Spec: data/adventures/drumble/specs/move.kyr
    Test: the Reeve's own move is made, and the stone in the Cut stays where it is

  Scenario: a stone levered by night is back in its socket at first light, and the prints with it
    Spec: data/adventures/drumble/specs/move.kyr
    Test: a stone levered by night is back in its socket at first light, and the prints with it

  Scenario: the morning after a fowl, the Examiner has gone and the cock is on his own yard
    Spec: data/adventures/crowle/specs/after.kyr
    Test: the morning after a fowl, the Examiner has gone and the cock is on his own yard

  Scenario: Tamsin Haigh walks to Gaunt for the cock, and leaves her boots by the step
    Spec: data/adventures/crowle/specs/after.kyr
    Test: Tamsin Haigh walks to Gaunt for the cock, and leaves her boots by the step

  Scenario: a priest keeps the cock's penance in a night on the green
    Spec: data/adventures/crowle/specs/after.kyr
    Test: a priest keeps the cock's penance in a night on the green

  Scenario: the cock burned, nobody in Crowle knows the hour
    Spec: data/adventures/crowle/specs/after.kyr
    Test: the cock burned, nobody in Crowle knows the hour

  Scenario: the Examiner sees what his test makes, and a hen sits on it instead
    Spec: data/adventures/crowle/specs/egg.kyr
    Test: the Examiner sees what his test makes, and a hen sits on it instead

  Scenario: under the toad it is a cockatrice, and with nobody to answer for him the cock burns
    Spec: data/adventures/crowle/specs/egg.kyr
    Test: under the toad it is a cockatrice, and with nobody to answer for him the cock burns

  Scenario: a cockatrice is crowed dead, and the cock has cleared himself
    Spec: data/adventures/crowle/specs/egg.kyr
    Test: a cockatrice is crowed dead, and the cock has cleared himself

  Scenario: a cockatrice taken out of the barn in a cloak is kept under a slate at the well-house
    Spec: data/adventures/crowle/specs/egg.kyr
    Test: a cockatrice taken out of the barn in a cloak is kept under a slate at the well-house

  Scenario: Wick has it in his shirt, and sings to it when it looks up
    Spec: data/adventures/crowle/specs/egg.kyr
    Test: Wick has it in his shirt, and sings to it when it looks up

  Scenario: Wick has it in his shirt, and sees the mirror come up
    Spec: data/adventures/crowle/specs/egg.kyr
    Test: Wick has it in his shirt, and sees the mirror come up

  Scenario: told what the toad does with the egg under it already, the Examiner lifts the toad off
    Spec: data/adventures/crowle/specs/egg.kyr
    Test: told what the toad does with the egg under it already, the Examiner lifts the toad off

  Scenario: the egg goes to Pentrice in a basket, and it is over with that
    Spec: data/adventures/crowle/specs/egg.kyr
    Test: the egg goes to Pentrice in a basket, and it is over with that

  Scenario: a boy who went up to the well-house by night is trusted to somebody who knows that he did
    Spec: data/adventures/crowle/specs/egg.kyr
    Test: a boy who went up to the well-house by night is trusted to somebody who knows that he did

  Scenario: an egg in a coat is told to be cooling, and after three hours it is only an egg
    Spec: data/adventures/crowle/specs/egg.kyr
    Test: an egg in a coat is told to be cooling, and after three hours it is only an egg

  Scenario: dusk comes and nobody has brought an egg
    Spec: data/adventures/crowle/specs/egg.kyr
    Test: dusk comes and nobody has brought an egg

  Scenario: a proxy at Gaunt is paid to walk for the cock, and he does not burn
    Spec: data/adventures/crowle/specs/egg.kyr
    Test: a proxy at Gaunt is paid to walk for the cock, and he does not burn

  Scenario: a stranger who comes late in the day sleeps by the oven, and is crowned in the morning
    Spec: data/adventures/strawking/specs/after.kyr
    Test: a stranger who comes late in the day sleeps by the oven, and is crowned in the morning

  Scenario: Nest Tudwal walks as far as the milestone, and no house has burned its straw
    Spec: data/adventures/strawking/specs/after.kyr
    Test: Nest Tudwal walks as far as the milestone, and no house has burned its straw

  Scenario: the smith's boy has gone to Dun Rì, and the smith is learning an R
    Spec: data/adventures/strawking/specs/after.kyr
    Test: the smith's boy has gone to Dun Rì, and the smith is learning an R

  Scenario: the miller has not forgiven the King who gave her brother up, and the drummer has gone
    Spec: data/adventures/strawking/specs/after.kyr
    Test: the miller has not forgiven the King who gave her brother up, and the drummer has gone

  Scenario: a Vesey sits on the edge of the trough in the sight of Amos Harrowgate's door
    Spec: data/adventures/strawking/specs/after.kyr
    Test: a Vesey sits on the edge of the trough in the sight of Amos Harrowgate's door

  Scenario: Marged Hesp is asked to Dun Rì with a loaf, and one bean in it
    Spec: data/adventures/strawking/specs/after.kyr
    Test: Marged Hesp is asked to Dun Rì with a loaf, and one bean in it

  Scenario: a King who goes to sleep in the crown is a King nobody walked out
    Spec: data/adventures/strawking/specs/after.kyr
    Test: a King who goes to sleep in the crown is a King nobody walked out

  Scenario: a stranger who will not be crowned is let go by
    Spec: data/adventures/strawking/specs/drum.kyr
    Test: a stranger who will not be crowned is let go by

  Scenario: a King who does nothing hears the drum stop when the knots are burned
    Spec: data/adventures/strawking/specs/drum.kyr
    Test: a King who does nothing hears the drum stop when the knots are burned

  Scenario: where nothing is burned there is no smoke for the sergeant to search by
    Spec: data/adventures/strawking/specs/drum.kyr
    Test: where nothing is burned there is no smoke for the sergeant to search by

  Scenario: an oath sworn in the Ass's head frees the drummer to march unhanged
    Spec: data/adventures/strawking/specs/drum.kyr
    Test: an oath sworn in the Ass's head frees the drummer to march unhanged

  Scenario: a drummer given up without an oath is flogged in the road, when the peace is over
    Spec: data/adventures/strawking/specs/drum.kyr
    Test: a drummer given up without an oath is flogged in the road, when the peace is over

  Scenario: and is not, that night, where the knots are given back
    Spec: data/adventures/strawking/specs/drum.kyr
    Test: and is not, that night, where the knots are given back

  Scenario: a masked village lets a hare walk out by the road
    Spec: data/adventures/strawking/specs/drum.kyr
    Test: a masked village lets a hare walk out by the road

  Scenario: told where the drummer is, the sergeant takes him
    Spec: data/adventures/strawking/specs/drum.kyr
    Test: told where the drummer is, the sergeant takes him

  Scenario: a Reeve in an apron owns his letter, unsays it, and the sergeant lets the mill alone
    Spec: data/adventures/strawking/specs/drum.kyr
    Test: a Reeve in an apron owns his letter, unsays it, and the sergeant lets the mill alone

  Scenario: the Reeve named before the barn is a Reeve no longer
    Spec: data/adventures/strawking/specs/drum.kyr
    Test: the Reeve named before the barn is a Reeve no longer

  Scenario: a loaf and a cloth carried across the wall bring the widows out together
    Spec: data/adventures/strawking/specs/houses.kyr
    Test: a loaf and a cloth carried across the wall bring the widows out together

  Scenario: one of them owning to it is enough to tell the other by
    Spec: data/adventures/strawking/specs/houses.kyr
    Test: one of them owning to it is enough to tell the other by

  Scenario: neither widow will say what is on her sill, and a boy with a fishing-rod does
    Spec: data/adventures/strawking/specs/houses.kyr
    Test: neither widow will say what is on her sill, and a boy with a fishing-rod does

  Scenario: a boy reads his father the last of eleven letters, and goes to Dun Rì
    Spec: data/adventures/strawking/specs/houses.kyr
    Test: a boy reads his father the last of eleven letters, and goes to Dun Rì

  Scenario: a girl who is told that she is known says it herself, and the carter puts his hand down
    Spec: data/adventures/strawking/specs/houses.kyr
    Test: a girl who is told that she is known says it herself, and the carter puts his hand down

  Scenario: a King who knows what a King once decreed hears the carter say it to the chair, and Marged Hesp answers
    Spec: data/adventures/strawking/specs/houses.kyr
    Test: a King who knows what a King once decreed hears the carter say it to the chair, and Marged Hesp answers

  Scenario: in a year with no knot from the race, the widows' own grief is reason to ask whose joke it was
    Spec: data/adventures/strawking/specs/houses.kyr
    Test: in a year with no knot from the race, the widows' own grief is reason to ask whose joke it was

  Scenario: told in front of the barn, a girl runs
    Spec: data/adventures/strawking/specs/houses.kyr
    Test: told in front of the barn, a girl runs

  Scenario: a table shared and nothing said is a small peace
    Spec: data/adventures/strawking/specs/houses.kyr
    Test: a table shared and nothing said is a small peace

  Scenario: three beans, and no fourth Edict
    Spec: data/adventures/strawking/specs/houses.kyr
    Test: three beans, and no fourth Edict

  Scenario: the stranger bites the bean and is crowned, and four of the year's troubles are tied to the cloak
    Spec: data/adventures/strawking/specs/mare.kyr
    Test: the stranger bites the bean and is crowned, and four of the year's troubles are tied to the cloak

  Scenario: an Edict is asked again before it is said, and is one of three beans
    Spec: data/adventures/strawking/specs/mare.kyr
    Test: an Edict is asked again before it is said, and is one of three beans

  Scenario: told what Nest said, Eurig speaks to the sergeant of his own will and the paper is torn
    Spec: data/adventures/strawking/specs/mare.kyr
    Test: told what Nest said, Eurig speaks to the sergeant of his own will and the paper is torn

  Scenario: the steward whose wife's joke is known wears the ears, and unswears the complaint before the sergeant
    Spec: data/adventures/strawking/specs/mare.kyr
    Test: the steward whose wife's joke is known wears the ears, and unswears the complaint before the sergeant

  Scenario: the same Edict without Gwenllian's joke leaves the steward shamed, and he says so to the King's face
    Spec: data/adventures/strawking/specs/mare.kyr
    Test: the same Edict without Gwenllian's joke leaves the steward shamed, and he says so to the King's face

  Scenario: a son who speaks, widows who meet and a wife's joke worn bring the parish to the Stone with little to burn
    Spec: data/adventures/strawking/specs/mare.kyr
    Test: a son who speaks, widows who meet and a wife's joke worn bring the parish to the Stone with little to burn

  Scenario: Nest saved and nothing else mended: the knots burn, and little is different on Thursday
    Spec: data/adventures/strawking/specs/mare.kyr
    Test: Nest saved and nothing else mended: the knots burn, and little is different on Thursday

  Scenario: the same day, the knots untied and handed back
    Spec: data/adventures/strawking/specs/mare.kyr
    Test: the same day, the knots untied and handed back

  Scenario: left alone, the day ends in the knots burned, and the sergeant takes Nest
    Spec: data/adventures/strawking/specs/mare.kyr
    Test: left alone, the day ends in the knots burned, and the sergeant takes Nest

  Scenario: the knots are not burned, so the King's peace is not over, and the sergeant goes home without her
    Spec: data/adventures/strawking/specs/mare.kyr
    Test: the knots are not burned, so the King's peace is not over, and the sergeant goes home without her

  Scenario: Nest sent out on the grey mare in the rain is gone from the parish
    Spec: data/adventures/strawking/specs/mare.kyr
    Test: Nest sent out on the grey mare in the rain is gone from the parish

  Scenario: the same flight in a hard frost rings on the whole hill
    Spec: data/adventures/strawking/specs/mare.kyr
    Test: the same flight in a hard frost rings on the whole hill

  Scenario: and in a mask, in the same frost, it is a heron that is heard
    Spec: data/adventures/strawking/specs/mare.kyr
    Test: and in a mask, in the same frost, it is a heron that is heard

  Scenario: the King's cup, with Marged's posset in it, sends the sergeant to sleep and the mare is not followed
    Spec: data/adventures/strawking/specs/mare.kyr
    Test: the King's cup, with Marged's posset in it, sends the sergeant to sleep and the mare is not followed

  Scenario: under the Plain Day edict the steward says what he carries and is softened
    Spec: data/adventures/strawking/specs/mare.kyr
    Test: under the Plain Day edict the steward says what he carries and is softened

  Scenario: The damsons it walked over are stood up again, by whoever stays to do it
    Spec: data/adventures/soulby/specs/after.kyr
    Test: The damsons it walked over are stood up again, by whoever stays to do it

  Scenario: The barn that was paid for is built again, with a door where the hill was
    Spec: data/adventures/soulby/specs/after.kyr
    Test: The barn that was paid for is built again, with a door where the hill was

  Scenario: The reeve will not have her thirty crowns back
    Spec: data/adventures/soulby/specs/after.kyr
    Test: The reeve will not have her thirty crowns back

  Scenario: A church half way up a hill is come to by the hill
    Spec: data/adventures/soulby/specs/after.kyr
    Test: A church half way up a hill is come to by the hill

  Scenario: Posy Ketterick is in the hollow, and it is warm yet
    Spec: data/adventures/soulby/specs/after.kyr
    Test: Posy Ketterick is in the hollow, and it is warm yet

  Scenario: A hill sung still may still be told, when everybody has got used to it
    Spec: data/adventures/soulby/specs/after.kyr
    Test: A hill sung still may still be told, when everybody has got used to it

  Scenario: Dorrit Sedgwick is asked to Dun Rì, and has something to tell the next one
    Spec: data/adventures/soulby/specs/after.kyr
    Test: Dorrit Sedgwick is asked to Dun Rì, and has something to tell the next one

  Scenario: Posy asks the hill on the first night and has its answer on the second: it goes, and she is not hurt by it
    Spec: data/adventures/soulby/specs/journeys.kyr
    Test: Posy asks the hill on the first night and has its answer on the second: it goes, and she is not hurt by it

  Scenario: Posy pushed into it plays the same evening, and the ending says who pushed her
    Spec: data/adventures/soulby/specs/journeys.kyr
    Test: Posy pushed into it plays the same evening, and the ending says who pushed her

  Scenario: The bones laid in the Bed bring the hill home by morning, the straight way, and the damsons are on it
    Spec: data/adventures/soulby/specs/journeys.kyr
    Test: The bones laid in the Bed bring the hill home by morning, the straight way, and the damsons are on it

  Scenario: A child walks in front of it, and not one tree is down
    Spec: data/adventures/soulby/specs/journeys.kyr
    Test: A child walks in front of it, and not one tree is down

  Scenario: Posy asked it, it said yes, and the bones still went home: the ending knows
    Spec: data/adventures/soulby/specs/journeys.kyr
    Test: Posy asked it, it said yes, and the bones still went home: the ending knows

  Scenario: Who has the bones in the lanes at daybreak gives them back, and the hill turns to the churchyard again
    Spec: data/adventures/soulby/specs/journeys.kyr
    Test: Who has the bones in the lanes at daybreak gives them back, and the hill turns to the churchyard again

  Scenario: The reeve told the hour rings the bell, and the village is in the lane
    Spec: data/adventures/soulby/specs/journeys.kyr
    Test: The reeve told the hour rings the bell, and the village is in the lane

  Scenario: Nobody told the reeve the hour: the hill sits down on eleven cottages
    Spec: data/adventures/soulby/specs/journeys.kyr
    Test: Nobody told the reeve the hour: the hill sits down on eleven cottages

  Scenario: The three verses hold the hill where it is, on half a barn, and the day after the Fair it is there yet
    Spec: data/adventures/soulby/specs/journeys.kyr
    Test: The three verses hold the hill where it is, on half a barn, and the day after the Fair it is there yet

  Scenario: Sung to on the night of the Fair, it stays on the green, and the road goes round
    Spec: data/adventures/soulby/specs/journeys.kyr
    Test: Sung to on the night of the Fair, it stays on the green, and the road goes round

  Scenario: The way up the hill begins where the hill is, from day to day
    Spec: data/adventures/soulby/specs/journeys.kyr
    Test: The way up the hill begins where the hill is, from day to day

  Scenario: The reeve's thirty crowns and Gerrold's barn are both in the ending
    Spec: data/adventures/soulby/specs/journeys.kyr
    Test: The reeve's thirty crowns and Gerrold's barn are both in the ending

  Scenario: The reeve cuts her rope before the tower comes with it
    Spec: data/adventures/soulby/specs/journeys.kyr
    Test: The reeve cuts her rope before the tower comes with it

  Scenario: The sexton does not hand over the bones to someone who has not told him what the hill is doing
    Spec: data/adventures/soulby/specs/journeys.kyr
    Test: The sexton does not hand over the bones to someone who has not told him what the hill is doing

  Scenario: Posy will not play the verse to a hill that is walking, or if she has not been told
    Spec: data/adventures/soulby/specs/journeys.kyr
    Test: Posy will not play the verse to a hill that is walking, or if she has not been told

  Scenario: Tuck is asked how you hold up a house when nobody comes down to tell you to stop
    Spec: data/adventures/lotforty/specs/after.kyr
    Test: Tuck is asked how you hold up a house when nobody comes down to tell you to stop

  Scenario: The nine have Larkhall: Rue Marlby is in the kitchen the morning after, and the room has gone home
    Spec: data/adventures/lotforty/specs/after.kyr
    Test: The nine have Larkhall: Rue Marlby is in the kitchen the morning after, and the room has gone home

  Scenario: The roof is in the next field, and Tuck comes up out of the cellar
    Spec: data/adventures/lotforty/specs/after.kyr
    Test: The roof is in the next field, and Tuck comes up out of the cellar

  Scenario: A night in one of the nine beds, over somebody who hums
    Spec: data/adventures/lotforty/specs/after.kyr
    Test: A night in one of the nine beds, over somebody who hums

  Scenario: Under New Management: Gurda's salt buys the cellar, Wennie sets the post, Tuck walks out
    Spec: data/adventures/lotforty/specs/first.kyr
    Test: Under New Management: Gurda's salt buys the cellar, Wennie sets the post, Tuck walks out

  Scenario: Vacant Possession: the post is set and the dealer buys a hole
    Spec: data/adventures/lotforty/specs/first.kyr
    Test: Vacant Possession: the post is set and the dealer buys a hole

  Scenario: Not a Fixture: Tuck sits up in the cabbages for Mr. Whistler, who strikes the lot out
    Spec: data/adventures/lotforty/specs/first.kyr
    Test: Not a Fixture: Tuck sits up in the cabbages for Mr. Whistler, who strikes the lot out

  Scenario: Not a Fixture: Mr. Whistler kneels at the vent and strikes the lot out, and the post is set after
    Spec: data/adventures/lotforty/specs/first.kyr
    Test: Not a Fixture: Mr. Whistler kneels at the vent and strikes the lot out, and the post is set after

  Scenario: A House That Stands on Someone: the lot is withdrawn, the beam is not mended
    Spec: data/adventures/lotforty/specs/first.kyr
    Test: A House That Stands on Someone: the lot is withdrawn, the beam is not mended

  Scenario: A House That Stands on Someone: Mrs. Nutting strikes the cellar out of her own catalogue
    Spec: data/adventures/lotforty/specs/first.kyr
    Test: A House That Stands on Someone: Mrs. Nutting strikes the cellar out of her own catalogue

  Scenario: The Roof Comes Off: nobody acts, and the dealer buys the cellar
    Spec: data/adventures/lotforty/specs/first.kyr
    Test: The Roof Comes Off: nobody acts, and the dealer buys the cellar

  Scenario: Split the ring: the signal Mr. Spick knows, sent back, and the chest for ten gold
    Spec: data/adventures/lotforty/specs/first.kyr
    Test: Split the ring: the signal Mr. Spick knows, sent back, and the chest for ten gold

  Scenario: Mr. Spick's hand is read from the third row by whoever watches him and not the lots
    Spec: data/adventures/lotforty/specs/first.kyr
    Test: Mr. Spick's hand is read from the third row by whoever watches him and not the lots

  Scenario: The chest bought back of Mrs. Nutting for sixty, of Gurda's salt
    Spec: data/adventures/lotforty/specs/first.kyr
    Test: The chest bought back of Mrs. Nutting for sixty, of Gurda's salt

  Scenario: Rue is told what the cat was, and is not surprised
    Spec: data/adventures/lotforty/specs/first.kyr
    Test: Rue is told what the cat was, and is not surprised

  Scenario: Osmund Thirsk says at last to somebody what Maud Ellerby never said
    Spec: data/adventures/lastnote/specs/after.kyr
    Test: Osmund Thirsk says at last to somebody what Maud Ellerby never said

  Scenario: Osmund Thirsk is asked to Dun Rì, for whoever is not seated
    Spec: data/adventures/lastnote/specs/after.kyr
    Test: Osmund Thirsk is asked to Dun Rì, for whoever is not seated

  Scenario: The drove-master's purse goes to whoever got the dog down
    Spec: data/adventures/lastnote/specs/after.kyr
    Test: The drove-master's purse goes to whoever got the dog down

  Scenario: the road comes onto the green
    Spec: data/adventures/lastnote/specs/first.kyr
    Test: the road comes onto the green

  Scenario: Tamsen finishes the phrase and Fettle gathers the dale
    Spec: data/adventures/lastnote/specs/journeys.kyr
    Test: Tamsen finishes the phrase and Fettle gathers the dale

  Scenario: the Trial goes up the hill and Fettle works the last run
    Spec: data/adventures/lastnote/specs/journeys.kyr
    Test: the Trial goes up the hill and Fettle works the last run

  Scenario: the company whistles all three parts with the borrowed bone
    Spec: data/adventures/lastnote/specs/journeys.kyr
    Test: the company whistles all three parts with the borrowed bone

  Scenario: the Trial is moved and the dog is never let go
    Spec: data/adventures/lastnote/specs/journeys.kyr
    Test: the Trial is moved and the dog is never let go

  Scenario: nobody does anything, and the Scar comes down on the Trial
    Spec: data/adventures/lastnote/specs/journeys.kyr
    Test: nobody does anything, and the Scar comes down on the Trial

  Scenario: Tamsen takes the coach if she is not asked to the Stone
    Spec: data/adventures/lastnote/specs/journeys.kyr
    Test: Tamsen takes the coach if she is not asked to the Stone

  Scenario: Affery Blaise has said it in front of forty people, and the Factor has gone
    Spec: data/adventures/bearsrind/specs/after.kyr
    Test: Affery Blaise has said it in front of forty people, and the Factor has gone

  Scenario: What turned Dair's milk is gone from his yard once he is told of it
    Spec: data/adventures/bearsrind/specs/after.kyr
    Test: What turned Dair's milk is gone from his yard once he is told of it

  Scenario: The cub is in the byre with Tam, and Affery works alone
    Spec: data/adventures/bearsrind/specs/after.kyr
    Test: The cub is in the byre with Tam, and Affery works alone

  Scenario: Where the sow was shot and the cub left to be sold, Tam is gone by morning
    Spec: data/adventures/bearsrind/specs/after.kyr
    Test: Where the sow was shot and the cub left to be sold, Tam is gone by morning

  Scenario: Joss Marrick, sent back to the green, lets the sow be fed
    Spec: data/adventures/bearsrind/specs/after.kyr
    Test: Joss Marrick, sent back to the green, lets the sow be fed

  Scenario: Who Has the Nose: Tam named, the share left, Sourlow's wheels burned openly
    Spec: data/adventures/bearsrind/specs/first.kyr
    Test: Who Has the Nose: Tam named, the share left, Sourlow's wheels burned openly

  Scenario: The Bear's Share: the sow is fed, Affery keeps her secret
    Spec: data/adventures/bearsrind/specs/first.kyr
    Test: The Bear's Share: the sow is fed, Affery keeps her secret

  Scenario: Forty Wheels, Quietly: Sourlow's make burned by night
    Spec: data/adventures/bearsrind/specs/first.kyr
    Test: Forty Wheels, Quietly: Sourlow's make burned by night

  Scenario: A Good Wheel Spent: the sow shows which wheels are bad
    Spec: data/adventures/bearsrind/specs/first.kyr
    Test: A Good Wheel Spent: the sow shows which wheels are bad

  Scenario: Smoke: the sow driven out, the cub with her
    Spec: data/adventures/bearsrind/specs/first.kyr
    Test: Smoke: the sow driven out, the cub with her

  Scenario: What the Bear Left: Joss shoots the sow
    Spec: data/adventures/bearsrind/specs/first.kyr
    Test: What the Bear Left: Joss shoots the sow

  Scenario: A Thin Table: nothing done about the bear
    Spec: data/adventures/bearsrind/specs/first.kyr
    Test: A Thin Table: nothing done about the bear

  Scenario: The Pink Rind: noon comes on the third day
    Spec: data/adventures/bearsrind/specs/first.kyr
    Test: The Pink Rind: noon comes on the third day

  Scenario: The Cub in the Stable: Tam takes what the shot left
    Spec: data/adventures/bearsrind/specs/first.kyr
    Test: The Cub in the Stable: Tam takes what the shot left

  Scenario: Affery Blaise pays in cheese, once the Factor has gone
    Spec: data/adventures/bearsrind/specs/after.kyr
    Test: Affery Blaise pays in cheese, once the Factor has gone

  Scenario: a story come to late and by night, comes to its end on its own day, counted from the coming
    Spec: test/come-late.test.ts
    In: a story come to late and by night
    Test: comes to its end on its own day, counted from the coming

  Scenario: a story come to late and by night, says nothing of it to a company that has left, and says it when they are back
    Spec: test/come-late.test.ts
    In: a story come to late and by night
    Test: says nothing of it to a company that has left, and says it when they are back

  Scenario: nobody settles it by dark, and the Bounds are seven years off
    Spec: data/adventures/bounds/specs/after.kyr
    Test: nobody settles it by dark, and the Bounds are seven years off

  Scenario: Mabyn is bumped by dark whether the company comes to the stone or not, and shows it the place next morning
    Spec: data/adventures/bounds/specs/after.kyr
    Test: Mabyn is bumped by dark whether the company comes to the stone or not, and shows it the place next morning

  Scenario: Sibba Atery, given the word that was left for her, will say every march from memory at Dun Rì
    Spec: data/adventures/bounds/specs/after.kyr
    Test: Sibba Atery, given the word that was left for her, will say every march from memory at Dun Rì

  Scenario: asked by somebody who has been bumped, Mabyn tells, and with two to speak for it the well is made the mark
    Spec: data/adventures/bounds/specs/line.kyr
    Test: asked by somebody who has been bumped, Mabyn tells, and with two to speak for it the well is made the mark

  Scenario: three grown people's memories meet at one corner, and the stone dug up there is given back the line
    Spec: data/adventures/bounds/specs/line.kyr
    Test: three grown people's memories meet at one corner, and the stone dug up there is given back the line

  Scenario: Sibba Atery leaves it as it is, and Mabyn is bumped at dusk on the stone that nobody was told of
    Spec: data/adventures/bounds/specs/line.kyr
    Test: Sibba Atery leaves it as it is, and Mabyn is bumped at dusk on the stone that nobody was told of

  Scenario: a stranger shouted down at the ford is not heard again until the Rector and Sibba will speak for it
    Spec: data/adventures/bounds/specs/line.kyr
    Test: a stranger shouted down at the ford is not heard again until the Rector and Sibba will speak for it

  Scenario: won in the brook, the line stays at a gatepost, and Mabyn is bumped on a stone that does not know her
    Spec: data/adventures/bounds/specs/line.kyr
    Test: won in the brook, the line stays at a gatepost, and Mabyn is bumped on a stone that does not know her

  Scenario: lost in the brook, the line goes where Warsh wills it
    Spec: data/adventures/bounds/specs/line.kyr
    Test: lost in the brook, the line goes where Warsh wills it

  Scenario: a whistle under the stone by the elder says when the stone was put there, and to whom it belongs
    Spec: data/adventures/bounds/specs/line.kyr
    Test: a whistle under the stone by the elder says when the stone was put there, and to whom it belongs

  Scenario: garlic grows at the mill corner too, and there is no stone under it
    Spec: data/adventures/bounds/specs/line.kyr
    Test: garlic grows at the mill corner too, and there is no stone under it

  Scenario: a company that missed the Cross may be bumped in the ford itself
    Spec: data/adventures/bounds/specs/line.kyr
    Test: a company that missed the Cross may be bumped in the ford itself

  Scenario: one of all the parish takes off their boots to cross Hester Saler's bed, and she does not forget it
    Spec: data/adventures/bounds/specs/line.kyr
    Test: one of all the parish takes off their boots to cross Hester Saler's bed, and she does not forget it

  Scenario: enters and ends every adventure the census does not name, and still finds each it names as it was
    Spec: test/adventures-played-census-1.test.ts
    In: every adventure played from its lead (1 of 4)
    Test: enters and ends every adventure the census does not name, and still finds each it names as it was

  Scenario: enters and ends every adventure the census does not name, and still finds each it names as it was
    Spec: test/adventures-played-census-2.test.ts
    In: every adventure played from its lead (2 of 4)
    Test: enters and ends every adventure the census does not name, and still finds each it names as it was

  Scenario: enters and ends every adventure the census does not name, and still finds each it names as it was
    Spec: test/adventures-played-census-3.test.ts
    In: every adventure played from its lead (3 of 4)
    Test: enters and ends every adventure the census does not name, and still finds each it names as it was

  Scenario: enters and ends every adventure the census does not name, and still finds each it names as it was
    Spec: test/adventures-played-census-4.test.ts
    In: every adventure played from its lead (4 of 4)
    Test: enters and ends every adventure the census does not name, and still finds each it names as it was

  Scenario: counts every led province, and its counts are what its stalls leave
    Spec: test/small/adventures-played-held.test.ts
    In: the adventures played census, held
    Test: counts every led province, and its counts are what its stalls leave

  @OR-6021 @P3 @requirement @deferred
  Scenario: The Night of the Glassfall's thin parts (doc/adventures/glassfall/friction.md (archived: docs-compact-2026-12-28))
    Wanted: The Night of the Glassfall's thin parts: no approach to the Fall but the clock (everything done in the first
      hour, then Wait nine times); Dorrit's compromise told, the bead never moved; dying on the field easy to avoid
      and abrupt; the felt cheap against the starting purse; Fragments and Strangers' Voices endings with no scene;
      two set-piece acts that only tell (hear_sark, hear_haul); the Stand a crowd with no one in it | doc/adventures/
      glassfall/friction.md (integrate4-glassfall-wip), integrated 1 December
    Status: deferred (28 Dec): to decomposition (DR-344). Was: open (1 Dec): mended at integration: it was in no country, and is a province now, placed after the first
      country filled (OR-5910): east, the Lee of the Strewn on heath and meadow, its marker Dame Isaut Pyrrh, four
      hexes or more from the first town (on s0, in on the interior land), led to after the first return and after
      the others (the quilted felt, asked of the merchant: test/features/world/the-town-leads-on); studied,
      its dialogue cut within every prose rule, its talk mended (every topic and act teaches or gives what it tells;
      the promise to Ruel an Objective), its names made free (Haskel Doveton, Ruel Kettle, Gilly Sark, Dorrit
      Merriot), its specs its folder's (26); a witness for the Empty Seat (Dame Isaut Pyrrh)
    How: the Fall staged as an hour (OR-6023's Moment); the bead lent and returned; the felt priced against the purse
    When: M22-beta, World

  @OR-6022 @P3 @requirement @deferred
  Scenario: A Whale on Skelder Moor's thin parts (doc/adventures/haywad/friction.md (archived: docs-compact-2026-12-28))
    Wanted: A Whale on Skelder Moor's thin parts: the heart's quickening told only by the Row's signs and chapters;
      the sieve gives the same two things every time (no Deem); Marit's persuasion check, the bell and the chapel's
      lesson played in no spec; the endings aboard do not say who else rides; a company that talks only to Hesper has
      no way to Moult; mostly authored, its wind (1d3) the only draw | doc/adventures/haywad/friction.md (archived: docs-compact-2026-12-28)
      (adventure/haywad-whale), integrated 1 December
    Status: deferred (28 Dec): to decomposition (DR-344). Was: open (1 Dec): mended at integration: it was in no country, and is a province now, placed after the first
      country filled (OR-5910): north, Skelder Moor on heath and fell, its marker Otty Oldroyd, four hexes or more
      from the first town, led to after the first return and after the others (the baleen combs, asked of the
      innkeeper: test/features/world/the-town-leads-on); Haywad Moor is Skelder Moor (the Still Hours'
      Haywad); its dialogue cut within every prose rule (test/small/speech-prose: 42 faults to none); thirteen talks
      whose words were all they did teach what they tell, or are seen where they stand (Ledbetter at the wound, Marit
      on the Back); Ledbetter's fourteen years made eleven, Otty's count said in numbers (nine to fourteen); Hesper's
      fate goes with her letter; its two endings reached by asserting Marit's word played to it instead; its specs
      its folder's (data/adventures/haywad/specs: 14, every ending); a witness for the Empty Seat (Father Isbister)
    How: Otty's count given at each stage (OR-6023's pulse); the sieve's finds drawn from a Deem table; a spec of the
      bell and the persuasion
    When: M22-beta, World

  @OR-7220 @P3 @requirement @deferred
  Scenario: The Candlewing Road's thin parts (doc/adventures/candlewing/friction.md (archived: docs-compact-2026-12-28))
    Wanted: The Candlewing Road's thin parts: the amber route's three payoffs (the Fete of Amber, Pennet's minute,
      Ennor in the river) seen only by spec; each ending a paragraph, the held and stripped lamps' epilogues thin; the
      night counted by the hour from the day of coming, so that a company come after five has no amber route and one
      come after ten meets the lamps, the rising and the passing at once; no companion path for Pim or Ennor;
      Pennet's payoff one line; the Reeve's two persuasions and Ennor's hard check played in no spec |
      doc/adventures/candlewing/friction.md (archived: docs-compact-2026-12-28) (adventure/candlewing), integrated 2 December
    Status: deferred (28 Dec): to decomposition (DR-344). Was: open (2 Dec): mended at integration: it was in no country, and is a province now, placed after the first
      country filled (OR-5910): west, the Candlewood on wood and meadow, its marker Ennor Tillet, four hexes or more
      from the first town, led to after the first return and after the others (the candle-gold silk, asked of the
      merchant: test/features/world/the-town-leads-on); its dialogue cut within every prose rule
      (test/small/speech-prose: 41 faults to none); ten talks whose words were all they did teach what they tell, and
      the time left to blow amber is read before sand is dug (data/adventures/candlewing/specs/mended.kyr); the mere
      sand and the jar of candlewings are things carried, no longer flags; its two closed changes say the world, where
      they had said a refusal in the room unasked; its names made free (Oswin Glazebrook, Philippa Pennet); its pitch
      written; its specs its folder's (15, every ending)
    How: the night's hours staged from the company's coming (OR-7223's arrival clock); Pim or Ennor who follows; a
      scene for each amber payoff; specs of the Reeve's persuasions and Ennor's hard check
    When: M22-beta, World

  @OR-7221 @P3 @requirement @deferred
  Scenario: A Face for the Whale's thin parts (doc/adventures/whaleface/friction.md (archived: docs-compact-2026-12-28))
    Wanted: A Face for the Whale's thin parts: nothing in the world remembers what came of the whale (freed, grounded
      or kept by the mere), where the Grand Tour's sylphs and the first town might; the whale's lower stages, the Lenn's
      and the Sheen's lines seen by no curious walk; the whale at every place by rule, not by sight; Rhodri's haul at
      two felt only by a company that lingers, talk taking no time; the crew a number (oars), not people | doc/adventures/
      whaleface/friction.md (adventure/a-face-for-the-whale), integrated 2 December
    Status: deferred (28 Dec): to decomposition (DR-344). Was: open (2 Dec): mended at integration: it was in no country, and is a province now, placed after the first
      country filled (OR-5910): east, Ostrel Mere on lake, fen and meadow, its marker Mererid Hoyle, four hexes or
      more from the first town, led to after the first return and after the others (the moonlight jars, asked of the
      priest: test/features/world/the-town-leads-on); its dialogue cut within every prose rule (test/small/
      speech-prose: 37 faults to none, the "dropped" of Mererid's picture kept without a word that names nothing);
      five talks whose words were all they did teach or give what they tell (Rhodri's winter, Pellick's plan, the
      tyre-iron lent where it had lain on the green for the taking, Tippet's reading of the song, Olwen's reason), the
      wait at the dunes teaches the ebb; two facts written and never read are read (a whale told only by its size,
      Mererid at the release says she never heard what it was; Rhodri, whose capstan was wedged, keeps the pin); its
      specs its folder's (data/adventures/whaleface/specs: 16, every ending, its test/whaleface.test.ts ported)
    How: an `after` for Ostrel Mere (a notice, and the province marking its word stale at its endings) so the first
      town and the Grand Tour's sylphs hear what came of it; talk that takes time where the clock presses; the crew
      named
    When: M22-beta, World

  @OR-7222 @P3 @requirement @deferred
  Scenario: The Skirl's thin parts (doc/adventures/skirl/friction.md (archived: docs-compact-2026-12-28))
    Wanted: The Skirl's thin parts: the company never stands on the far side, every ending told at the east lip, the
      wedding's crossing one act and not a walk; the Stone-Singers' bell (the cantors' knell that stills what they
      sang) not written; the thin Span's hazard (3d6, dexterity 12 a crossing) untuned; the Span's fading said only at
      the lip; the carved stone (lore) and the ear at the lip (performance) played in no spec; the Span, its marvel,
      declares no Wonder | doc/adventures/skirl/friction.md (archived: docs-compact-2026-12-28) (adventure/singing-span), integrated 2 December
    Status: deferred (28 Dec): to decomposition (DR-344). Was: open (2 Dec): mended at integration: it was in no country, and is a province now, placed after the first
      country filled (OR-5910): south, the Skirl on heath and fell, its marker the cantor, four hexes or more from the
      first town, led to after the first return and after the others (the wedding perry, asked of the innkeeper:
      test/features/world/the-town-leads-on); the wedding went down the Steps at dusk on the first day while saying
      "the second", closing the book on a company come at noon, and goes on the second as it says; its dialogue cut
      within every prose rule (test/small/speech-prose: 14 faults to none); six talks whose words were all they did
      teach what they tell, and what Philomena says of the wedding is an aim toward the cantor and, the Span up, toward
      the wedding at the lip (it had none); Corrie's broken-off lines said without a dash before a closing mark
      (OR-7226); its given names made free (Gwenllian Rennick, Philomena Pauncefoot, Cantor Ursula: Hesper, Odile and
      Ambrose were given five, three and four times elsewhere); its pitch written; its specs its folder's
      (data/adventures/skirl/specs: 13, every ending, its test/skirl.test.ts ported)
    How: an ending's epilogue set where the company stands (OR-7223), and the crossing a walk; the bell; the hazard
      tuned against a novice company; specs of the stone and the ear
    When: M22-beta, World

  @OR-11302 @P3 @requirement
  Scenario: A Hill Left Off's thin parts: nothing happens between the first afternoon and the third dusk
    Wanted: A Hill Left Off's thin parts. All it asks can be done in its first afternoon, and then the company waits two
      days for the bounds; the forgetting does not deepen meanwhile, which would give the days their weight. Cai and
      Hettie know each other again and neither crosses the stile. Its hill, kept or counted, is told of in the first
      town and nowhere else: no fact of the canon holds it, so the Ash's count does not read it. Of its nine places the
      chart-room, the Doon stone, the stile and Crugwen say no kind a painting is chosen by, and its pages have not
      been looked at at 1280 and 390 | its friction.md (0dcb94a06, adventure/hill-left-off), integrated 25 December
    Status: open (25 Dec): mended at integration: it was in no country, and is a province now, west, on heath, fell or
      meadow, led to from the first town by a carter's spoons; people given a name back had gone on talking as those
      who had none; the valley answered at the reading whoever remembered, and the thin ending followed a full answer;
      the clerk led up the hill was nowhere, and is met there; what is asked after the Sheet is sealed no longer
      changes what was sealed; the bell is answered once the valley answers; three aims; the first town hears which way
      it went
    How: a dusk each day at which somebody mended slips, or somebody not yet met is lost, unless what was mended is said
      again (the shape of OR-11303's name given back); a canon fact as Sallowfield's (data/imbar/events.kyr)
    When: M22-beta, World

  @OR-11363 @P3 @requirement
  Scenario: The Long Line's thin parts: its loft and reel house unpainted, and its kite heard of nowhere but the inns
    Wanted: The Long Line's thin parts. The sail-loft and the reel house have no painting, nor a kind one is chosen
      by. What became of the Widow is told at the country's inns and nowhere else: no fact of the canon holds it, so
      nobody at Dun Rì but Ysolt Kestrow can speak of it. The fire Aldith lights is seen from the Launch alone. Its
      pages have not been looked at at 1280 and 390, and no person has played it | its friction.md (f88b99b9f7,
      adventure/long-line-kite), integrated 25 December
    Status: open (25 Dec): mended at integration: it was in no country, and is a province now, north, on heath, fell
      or meadow, led to from the first town by a carter's kite; its two days are counted from the company's coming,
      where they had been the world's first two; the first day has something to do until the wind turns (the rags, the
      Errand, Corvin, the word up the line), and one press waits for the wind; a try that fails has another way on;
      Merrin keeps Ysolt off the Widow while the bridle's drawing has no name on it, and signed for, it is no longer
      held against her; Dame Hale, once her veil is on the tail, comes up and calls the wind, which makes the lift
      easier; the morning after can be walked about in, and the Anvil landed on; a company that was away hears what it
      missed; the journeys nobody had tried (you ride, Corvin rides, the decoy, no word sent) are its specs
    How: two interiors painted; a canon fact as Sallowfield's (data/imbar/events.kyr); the fire seen from the slip and
      the green
    When: M22-beta, World

  @OR-11756 @P3 @requirement
  Scenario: The Orchard on the Water's thin parts: the same cut every time, no picture of its own, and Hessel not told
    Wanted: The Orchard on the Water's thin parts. Nothing in it is drawn by the life: the same pocket is choked and the
      same keeper is deaf each time it is met. Its flight is one act, where three locks are worked, and its water is a
      count. It has no painting of its own; its places are shown by kind. What came of Wassail Night is told at the
      country's inns and nowhere else: no fact of the canon holds it, and Hessel's Mrs Cherrett, whose letter Edda Poll
      has not answered, hears nothing of what her husband told a girl of nine. Its pages have
      not been looked at at 1280 and 390, and no person has played it | its friction.md (4be09b05e0,
      adventure/gaddow-steps), integrated 26 December
    Status: open (26 Dec): mended at integration: it was in no country, and is a province now, south, on heath, fell or
      meadow, led to from the first town by a boy with paper squibs; its night is counted from the company's coming; a
      refusal is remembered, and each has another way on; the three lamps the Reeve speaks of move Edda Poll to tell the
      others herself, and at the end the player shows the wharf lamp and is answered; Bray's roof is a promise, kept or
      broken; whoever is aboard at the spark is thrown clear; the notes carried and the table missed, the keepers sit
      down without the company; the days after can be walked about in; the ways nobody had tried (Bray's leat bought or
      promised, the key lifted, the ducks led off with bread, the parish's barrows) are its specs
    How: the choked pocket and what ails the keeper drawn from a table (Deem); a painting of the flight; a canon fact as
      Sallowfield's (data/imbar/events.kyr); a line of Mrs Cherrett's that asks after Edda Poll
    When: M22-beta, World

  @OR-11864 @P3 @requirement
  Scenario: A Move at Drumble's thin parts: one story whichever stone is wrong, a giantess not bargained with, and Hollins not told
    Wanted: A Move at Drumble's thin parts. Which of its four stones stands wrong is drawn with the world, and nothing else
      of it is: the same people know the same things whichever it is. The village's own move always loses, and is told in
      an ending; no game is played on the Table. Of the callings only woodcraft and lockwork have a way of their own in it.
      The Dame gives her leave and cannot be bargained with. Her cousin at Hollins and her great-uncle under Merrowdale
      are spoken of by her, and nobody in either country hears what came of the move. It has no painting of its own: its
      places are shown by kind. Its pages have not been looked at at 1280 and 390, and no person has played it | its
      friction.md (f5d1360b17, adventure/drumble), integrated 26 December
    Status: open (26 Dec): mended at integration: it was in no country, and is a province now, north, in hills, led to from
      the first town by a board chalked on its landing; its third day is counted from the company's coming; the page's gold
      goes from the Reeve to the stone without going back on itself, and leads to none of the three ways to move before
      the others; a resignation or a proof refused is remembered; the miller, told what the Dame would do without them,
      keeps the village where it is; resigned, Drumble goes west a day after, and the Dame sits by the empty board; the
      stone in the Cut is named where it is seen
    How: the table's row given more than a name (who saw it set, what it has cost); the draw played move by move at the
      board; a canon fact as Sallowfield's (data/imbar/events.kyr), and a line at Hollins that asks after it
    When: M22-beta, World

  @OR-11867 @P3 @requirement
  Scenario: The Egg at Crowle's thin parts: nothing is tried by skill, nothing of it differs from world to world, and Gaunt never answers
    Wanted: The Egg at Crowle's thin parts. No act of it is a check: each succeeds, and what differs is who is asked to
      mind the egg. Of the callings only a priest's has a way of its own (the vigil). Where the egg is, and what sits up
      in the straw, are the same in every world; the hiding place could be drawn, as A Move at Drumble's stone is. A
      proxy is paid for and the Row at Gaunt is not told, nor does the Penitentiary there hear what its test does;
      Tamsin Haigh, gone to Gaunt barefoot, is not met on the road and does not come home. The cockatrice asleep on a
      sill, or under a slate, does nothing after. It has no painting of its own: its places are shown by kind. Its pages
      have not been looked at at 1280 and 390, and no person has played it | its friction.md (d4de1d76f1,
      adventure/the-wake-of-lanterns), integrated 26 December
    Status: open (26 Dec): mended at integration: it was in no country, and is a province now, west, in hills, led to
      from the first town by a bill on an egg-crate; the trial is at dusk on the day after the company's coming, with a
      night in the hay between; the page's gold goes from the Examiner to the hatching without going back on itself,
      where it had sold the egg and then wandered with no ending, and leads to none of the ways the egg may be minded,
      or the chick met, before the others; an egg given to the toad may be taken out again; a chick carried off is kept
      at the well-house; the morning after, the Examiner has gone and Crowle has its hours, or a burnt post
    How: the hiding place first (`Initially Set … to (1d3).` and a Query), then a word at Gaunt
    When: M22-beta, World

  @OR-12250 @P3 @requirement
  Scenario: The Bumping at Fendley's thin parts: nothing of it differs from world to world, the brook is one throw, and next Sunday is only told
    Wanted: The Bumping at Fendley's thin parts. Where the Kneeler lies, and what three grown people remember of it, are
      the same in every world; the corner could be drawn, as A Move at Drumble's stone is, and the memories with it. The
      bout in the brook is one throw of the dice, and Bram Oxley is not fought by the game's own rules. None of the
      callings has a way of its own in it. What came of the line is met afterward in what seven people say, and in the
      country behind; the child with the bucket who asks for the water on the Sunday after is told in an ending and
      cannot be stood beside. It has no painting of its own: its places are shown by kind. Its pages have not been
      looked at at 1280 and 390, and no person has played it | its friction.md (75e49df10f, adventure/bounds),
      integrated 26 December
    Status: open (26 Dec): mended at integration: it was in no country, and is a province now, east, in hills, led to from
      the first town by a peeled wand and its card; its day is the company's own, with an evening before it for one that
      comes late; two ways to the truth are led side by side, the child's and the three memories'; Mabyn is bumped by the
      player's hand, on the stone the player settled on; a way of settling the line that is shouted down is shut until
      the Rector and Sibba Atery will speak for it; Wat Atery is met, and says when the stone by the elder was put there
    How: the corner drawn with the seed and each memory written for all three; the bout as a fight to a wetting; a
      Sunday at the ford a week after e_back
    When: M22-beta, World

  @OR-12783 @P3 @requirement
  Scenario: The Straw King of Nanthaver's thin parts: its two sergeants never meet, and next year's cake is only told
    Wanted: The Straw King of Nanthaver's thin parts. Four troubles of six are drawn a year, but where the drummer, the
      list and the stair stand is the same in every world. Neither sergeant is met in the other's year. None of the
      callings has a way of its own in it, and nobody is fought by the game's own rules: the Guard comes to the Stone or
      does not. Next year's cake, and the paper that comes back for whoever was let go, are told and cannot be stood
      beside. It has no painting of its own: its places are shown by kind. No person has played it | the friction.md of
      both its villages (adventure/strawking, adventure/the-tuning-of-saint-orrin), integrated 27 December
    Status: open (27 Dec): mended as the two were made one: what both told and neither kept is written to the world (who
      was flogged, whose anger stands, who has gone, whose head hangs by the door), and is answered the morning after;
      an Edict is asked again before it is said, and the three are held as three beans; a throw that fails shuts its way,
      and there is another; the gold leads through each knot to the Stone, and which knot is next is the player's
    How: the hiding places drawn with the seed; a sergeant met on the south road in the year that is not theirs; the
      green a year on, by a day's jump
    When: M22-beta, World

  @OR-12866 @P3 @requirement
  Scenario: The Hill Goes Home's thin parts: the spring after it is only told, and the hill waits where it is until the company comes
    Wanted: The Hill Goes Home's thin parts. The spring after a hill has gone, when the damsons freeze in the bloom and
      Soulby sells apples, is told and cannot be stood in. The hill's three weeks begin when the company comes, however
      late that is, so nobody ever comes on a Soulby that was left to itself. Who holds which verse is the same in every
      world. None of the callings has a way of its own in it. Its orchard and its hill are painted by kind, and no
      painting shows the hill where it has got to. No person has played it | its friction.md (adventure/soulby
      83e3401adf), integrated 27 December
    Status: open (27 Dec): mended as it was integrated: the kind way waits a night for its answer and what is asked of
      people takes hours; the hill comes to the bones over the orchard, unless it is led round or has been sung to; one
      way up it goes where it goes; the barn, the purse, the trees and the rope are told in the endings and stand after
    How: the verses dealt to their holders with the seed; Soulby a spring on, by a day's jump
    When: M22-beta, World

  @OR-13232 @P3 @requirement
  Scenario: What the Bear Left's thin parts: its Tasting is told and not stood at, and Joss Marrick wants nothing but the bounty
    Wanted: What the Bear Left's thin parts. The Tasting it leads up to is told as an ending, by its author's direction, and
      is not a scene to stand at: forty wheels cut, one by one, before a hill of people. Joss Marrick has no turn of his
      own: twelve years after one bear, he shoots her or is sent back to the green. Of the three things that turn a
      dairy's milk, one is drawn with the seed, and what each asks of Dair is a line. No person has played it | its
      friction.md (adventure/what-the-bear-left bdf11d3da2), integrated 28 December
    Status: open (28 Dec): mended as it was integrated: its three days are the company's own; the cause seen in the yard is
      told to Dair, and said in the endings; a shot that misses is paid for; the days after the Tasting stand
    How: a scene of the Tasting by the wheels that are left, each cut in its turn; Joss at the ledge with the cub in view
    When: M22-beta, World

  @OR-13239 @P3 @requirement
  Scenario: The Last Note's thin parts: its worst end is told and not stood in, and Cob Hallam is never met
    Wanted: The Last Note's thin parts. Where nobody moves the field and nobody finishes the phrase, the Scar comes down on
      four hundred people in four lines, and there is nothing to be done there in the hour after. Cob Hallam, who took the
      dog a bacon rind, and the Rì's drove-master with his purse are named and never met. What goes amiss at the Trial is
      two dice for its comedy, and turns nothing. No person has played it | its friction.md (adventure/last-note
      2ba78b4ed3), integrated 28 December
    Status: open (28 Dec): mended as it was integrated: its days are the company's own; the Run and the Scar are told by
      where the company stands; the Reeve says whom he would listen to; the purse is given up; the days after stand
    How: the hour after the Scar as a place to dig in, with whoever was on the wall; Cob Hallam at the Stone by day
    When: M22-beta, World

  @OR-13252 @P3 @requirement
  Scenario: Lot Forty-One's thin parts: thirty-nine lots are patter, and Mr. Whistler at the vent is one paragraph
    Wanted: Lot Forty-One's thin parts. Of forty-one lots two can be bid for; the heron, the teapot, the hip-bath that
      Tuck would have liked and the cup that Rue has come for are told and never sold to the company. Mr. Whistler
      kneels at the vent, and strikes out a lot for the first time in thirty years, in one paragraph with no say in it for
      the company. The other seven foundlings have no names. No person has played it | its friction.md
      (adventure/lotforty b1a8f9622e), integrated 28 December
    Status: open (28 Dec): mended as it was integrated (OR-13251): Mrs. Nutting persuaded, the chest bought back for sixty
      and Gurda asked to wait are each played by a walk; Tuck and his mother have a scene
    How: three or four small lots called through the first hour, the bath and the cup among them, each somebody's; the
      vent as a talk of three, with Tuck's part heard and Mr. Whistler's to be turned
    When: M22-beta, World

  @OR-13552 @P1 @requirement
  Scenario: Smoor and Kettlewarm stand in the world, on the days the company comes to them
    Wanted: two new adventures, The Common Fire (adventure/smoor) and The Wake at Kettlewarm (adventure/kettlewarm),
      played as campaigns of their own alone. Each counted its hours from the world's first morning, so that a company
      come on the eighth day would have found the ember out and the dragon cut. Smoor's Warden, handed a cold pot, never
      said what she would take; the page led nobody past the Craw, nor past the first three things true of the
      Brazier | their friction.md, 29 December
    Spec: test/adventures-led.test.ts
    In: a company led by the page alone
    Test: is carried through ${c.adventure} from ${c.from} to ${c.to}
    Status: closed (29 Dec, adventures-1229): rumour, sign and way in as every late story has them, and each told of at
      home by the way it went. Kettlewarm's days begin when the company comes down the road. Smoor's is the day it
      comes into the square, let in from six to eleven of a morning; at any other hour a rope is across the street and
      the fires are in. A led company plays each to an ending and to whoever answers for it
    When: M22-beta, World

  @OR-13553 @P2 @requirement
  Scenario: What came of Smoor and of Kettlewarm is kept there
    Wanted: each ended in its prose. Wystan had ridden off on a dragon and stood at his table; the dale was as green
      where she was flown or cut; Smoor's hearths were cold at every ending, and its children sent out in their coats;
      Cressy sat in the taproom he had been turned out of | their friction.md, 29 December
    Spec: test/adventures-led.test.ts
    In: Kettlewarm, with nobody there to stop it
    Test: is cut at the third dusk, says so to whoever comes back, and is empty nine days after
    Status: closed (29 Dec, adventures-1229): every room and every person of both says how it stands. Gone, she leaves a
      hollow; the crew goes home; a dale that swore to a kiln keeps it, and one that did not is empty nine days after.
      In Smoor every hearth is lit and is no way down, and who was sent off, found or lost is where he was left. What
      had been written and read by nothing is read: the knives missed, the eye seen, the cold pot shown. The Craw is
      dark, and Mossop's lantern has oil
    When: M22-beta, World

  @OR-13611 @P2 @defect
  Scenario: Smoor and Kettlewarm each send a witness to the Empty Seat
    Wanted: Smoor and Kettlewarm stood in the world with no witness for the Empty Seat, where every other province has
      one, and the spec that holds it failed as it loaded, which the night called only "the job itself" | the whole
      suite, 29 December
    Spec: test/succession-witnesses.test.ts
    In: the returning succession witnesses
    Test: gives every area an evidence-gated local voice, a durable twist and a role in the siege
    Status: closed (29 Dec, witnesses-1229): Pim Skerry of Smoor and Wystan Ullage of Kettlewarm are each a witness for
      the Empty Seat once their own tale is done, as every other province has one; and a spec that failed as it loaded
      is named by the night with what it threw (test/small/last-night.test.ts), no longer "the job itself"
    When: M22-beta, World

  @OR-13554 @P3 @requirement
  Scenario: The Common Fire's thin parts: nothing in a hearth is of the seed's drawing, and Pim is carried up in one act
    Wanted: the author wished for a find in each house's flue, another in each world (a ring, a nest, a boot), and built
      none. Pim goes up the Long Drop in one act of an hour, from the Hob to the bakehouse. Nobody in the square can be
      told, before the bell, that a girl is below. No person has played it | its friction.md, integrated 29 December
    Status: open (29 Dec)
    How: a table of finds with who lost each, drawn a hearth, and a word to whoever misses it; Pim `following` the
      company from the Hob, with a line of hers in the Craw, on the Drop and in the Stack; one talk on the square that
      costs the Warden her quiet
    When: M22-beta, World

  @OR-13555 @P3 @requirement
  Scenario: The Wake at Kettlewarm's thin parts: every world has the same five true things said of her
    Wanted: nothing of it is drawn by the seed. The five truths, the crew and the assessors who will come now are one
      telling, and the assessors never come. The talk runs long in places, by the prose lint's advice. No person has
      played it | its friction.md, integrated 29 December
    Status: open (29 Dec)
    How: a table of truths by household, five drawn of a dozen, each with whom it is had of and what she answers to it
      at dusk; the Rì's assessor up the road ten days after, to be told by the company that she is dead, or that she is
      not
    When: M22-beta, World

  @OR-13245 @P1 @requirement
  Scenario: Every written story can be told of at home, by the way it went
    Wanted: once a story is seen through, somebody in the company's own town hears of it (OR-13244). Twenty-five of the
      sixty-eight had no `after` in data/adventures/countries.json and never said that they were over, so that a life led
      through one came home and nobody asked | bears-1229, 28 December
    Spec: test/after-by-way.test.ts
    In: the word of a country, marked by whoever placed it
    Test: is old by the way it went, where the ending is named, and by the one word where it is not
    Status: closed (28 Dec, stories-over-1231): each of the twenty-five has a line of talk and one told at home for its
      best end and for each other way it goes, seventy-three of them, in countries.json alone. Each way names its endings
      there, and the placement says that the story is over by them (src/world/country-word.ts): nothing is written in an
      adventure's own files. Every one of its hundred and forty-six endings was reached in a world, and marks what it
      should; no ending is named twice, or named that is none
    When: M22-beta, World

  @OR-13254 @P3 @requirement
  Scenario: The older stories leave it to the placement to say that they are over
    Wanted: forty-four adventures import `word` and mark it themselves, twenty-nine of them by each way it goes, in the
      same few lines; the placement does it now by the endings a way names (OR-13245). Those whose word goes by their
      endings alone name them in countries.json and lose the lines; those whose word goes by more, as Wet Drusilla's by
      which leg of it was run, keep them. Lot Forty-One's goes with them once it is in | stories-over-1231, 28 December
    When: M22-beta, World

  @OR-11309 @P2 @requirement
  Scenario: two written stories have no way in: Tallow's long campaign and the Book of Faces' revision
    Wanted: a door, or their situations taken apart for use elsewhere (DR-396). Tallow's long campaign
      (data/adventures/tallow/long-*, 48 files, 11,353 words) is played by its own two campaign files alone, for
      forty-six specs (test/long-*); no province and no door of the site leads to it. The Book of Faces' revision
      (revision.kyr and revision.scene, 4,117 words: the Collegium's twelve hooks, the assay stair, the Counterpoise)
      is in its standalone module and no door offers that; its province leaves the two files out. Both are whole and
      written; neither is cut (DR-034). Counted 25 December over every campaign the site offers and every province.
    When: M22-beta, World

  Scenario: on s0, grows between the company's visits, and each return sees it grown
    Spec: test/features/world/the-room-in-the-barley.pin.test.ts
    In: the room in the barley
    Test: on s0, grows between the company's visits, and each return sees it grown

  Scenario: The room that grows staged by the coast's first town too, its field the frost country's
    Spec: test/features/world/the-room-in-the-barley.pin.test.ts
    In: the room in the barley
    Test: on a coast seed, lies past the foot of the headland in the trampled snow

  Scenario: A beast in the race, decomposed from The Calf in the Tail-Race, floated out by the sluice once fed
    Spec: test/features/world/a-beast-in-the-race.pin.test.ts
    In: a beast in the race, staged
    Test: is heard from the green, fed twice, and floated out by the sluice, which each failure loosens

  Scenario: A beast in the race talked free of the lord's reeve, his men roping it out; failed, he hears no more
    Spec: test/features/world/a-beast-in-the-race.pin.test.ts
    In: a beast in the race, staged
    Test: talked free of the reeve once he comes, his men rope it out; failed, he hears no more

  Scenario: A beast in the race bought from the reeve, or given up to him for a finder's share
    Spec: test/features/world/a-beast-in-the-race.pin.test.ts
    In: a beast in the race, staged
    Test: bought from the reeve for its worth, or given up to him for a finder's share

  Scenario: A beast in the race drowned by the sluice raised before it is fed
    Spec: test/features/world/a-beast-in-the-race.pin.test.ts
    In: a beast in the race, staged
    Test: the sluice raised before it is fed, it drowns in the flood

  Scenario: A beast in the race left alone: unfed it dies, fed the reeve takes it
    Spec: test/features/world/a-beast-in-the-race.pin.test.ts
    In: a beast in the race, staged
    Test: left alone, unfed it dies; fed and left, the reeve takes it

  Scenario: A beast in the race draws its beast, fodder and people by the country
    Spec: test/features/world/a-beast-in-the-race.pin.test.ts
    In: a beast in the race, staged
    Test: draws its beast, its fodder and its people by the country, the same for the same staging

  Scenario: A debt come due, decomposed from The Borrowed Bell, forgiven by talk once the lenders' mark is read
    Spec: test/features/world/a-debt-come-due.pin.test.ts
    In: a debt come due, staged
    Test: talked round once the lenders' mark is read, she writes it off and the piece stays

  Scenario: A debt come due paid with the piece once the keeper of the measures swears a promise in its place
    Spec: test/features/world/a-debt-come-due.pin.test.ts
    In: a debt come due, staged
    Test: refused, the keeper swears the measures in its place, and the piece is prised out and given her

  Scenario: A debt come due bought out, or the piece given bare and the market left to quarrel
    Spec: test/features/world/a-debt-come-due.pin.test.ts
    In: a debt come due, staged
    Test: bought out for coin; or given the piece bare, and the market left to quarrel

  Scenario: A debt come due left alone: the collector goes at the second dusk and the debt stands
    Spec: test/features/world/a-debt-come-due.pin.test.ts
    In: a debt come due, staged
    Test: left alone, she goes at the second dusk with nothing, and the debt stands

  Scenario: A debt come due draws what was lent, by whom and where, by the country
    Spec: test/features/world/a-debt-come-due.pin.test.ts
    In: a debt come due, staged
    Test: draws what was lent, by whom and where, by the country, the same for the same staging

  Scenario: A neighbour on trial, decomposed from A Winter in Carth, his accuser shamed out of it once her cord is read
    Spec: test/features/world/a-neighbour-on-trial.pin.test.ts
    In: a neighbour on trial, staged
    Test: the cord on what was found read, his neighbour is shamed out of the charge before the green

  Scenario: A neighbour on trial spoken for before the justice, the shrine's keeper vouching; failed, he hears no more
    Spec: test/features/world/a-neighbour-on-trial.pin.test.ts
    In: a neighbour on trial, staged
    Test: the keeper vouching, spoken for before the justice and cleared; failed, the justice hears no more

  Scenario: A neighbour on trial let go for his fine, his name in the justice's book
    Spec: test/features/world/a-neighbour-on-trial.pin.test.ts
    In: a neighbour on trial, staged
    Test: his fine paid to the justice, he is let go with his name in the book

  Scenario: A neighbour on trial broken out of the lock-up before the justice comes, his house left empty
    Spec: test/features/world/a-neighbour-on-trial.pin.test.ts
    In: a neighbour on trial, staged
    Test: the bar forced before the justice comes, which each failure loosens, he goes and his house stands empty

  Scenario: A neighbour on trial left alone: heard at first light and put out of the town
    Spec: test/features/world/a-neighbour-on-trial.pin.test.ts
    In: a neighbour on trial, staged
    Test: left alone, the justice hears it at first light and puts him out of the town

  Scenario: A neighbour on trial draws the charge and where it was found by the country
    Spec: test/features/world/a-neighbour-on-trial.pin.test.ts
    In: a neighbour on trial, staged
    Test: draws the charge and where it was found by the country, its people the same for the same staging

  Scenario: A toll on the crossing, decomposed from The Third Night, struck by talk once the town's old grant is read
    Spec: test/features/world/a-toll-on-the-crossing.pin.test.ts
    In: a toll on the crossing, staged
    Test: the trader asked, the grant read on the mark-stone and shown, the toll-farmer takes his chain down

  Scenario: A toll on the crossing paid off for the year
    Spec: test/features/world/a-toll-on-the-crossing.pin.test.ts
    In: a toll on the crossing, staged
    Test: paid off for the year, the chain lies coiled and the carts come in

  Scenario: A toll on the crossing ended by the post hauled down in the dark
    Spec: test/features/world/a-toll-on-the-crossing.pin.test.ts
    In: a toll on the crossing, staged
    Test: the post hauled down in the dark, which each failure rocks looser; not by day

  Scenario: A toll on the crossing kept for a share, the carriers turned back
    Spec: test/features/world/a-toll-on-the-crossing.pin.test.ts
    In: a toll on the crossing, staged
    Test: kept for a share of it, the carriers turn back and the trader is left short

  Scenario: A toll on the crossing left alone: the carriers turn back for good
    Spec: test/features/world/a-toll-on-the-crossing.pin.test.ts
    In: a toll on the crossing, staged
    Test: left alone, the carriers turn back for good

  Scenario: A toll on the crossing draws the crossing and its goods by the country
    Spec: test/features/world/a-toll-on-the-crossing.pin.test.ts
    In: a toll on the crossing, staged
    Test: draws the crossing and its goods by the country, its people the same for the same staging

  Scenario: A first town draws one story-shape or none, quiet in the worlds the gates and specs walk
    Spec: test/small/town-shapes-drawn.test.ts
    In: a first town's story-shapes, drawn
    Test: draws one option for a town, quiet in most and in every walked world

  Scenario: Each story-shape drawn among the census's hundred starts, in more than one terrain
    Spec: test/small/town-shapes-drawn.test.ts
    In: a first town's story-shapes, drawn
    Test: draws each kit somewhere among the census's hundred, in more than one terrain, and most towns none

  @OR-8870 @P3 @requirement
  Scenario: A kit staged in a town casts its people from the town's own residents by calling
    Wanted: a situation staged in a generated town (shapes.kyrt's beast in the race: a miller, her boy, the lord's
      reeve) casts new townsfolk beside the town's own (Deem's townsfolkName, another()), where the town may already
      hold a miller or a reeve among its residents (Communities.plan). A role bound by calling ("miller bound to the
      town's resident of calling miller, else cast") would let a kit dropped into any town speak through the people
      already there | shapes-1219, 19 December (decomposing tailrace and borrowedbell)
    Status: open (19 Dec)
    How: a role kind in a situation's manifest ("cast": { "calling": "miller" }) that StagedSituations resolves against
      the installing region's residents before casting
    When: M22-beta, World

  @OR-8871 @P3 @requirement
  Scenario: A town template's draw kept for the worlds the specs walk by a declared list, not a searched salt
    Wanted: ReferenceSettlement's draws (uneasy.kyrt's encounters and its story-shapes) keep the worlds the
      gates and specs walk at their written option only by a salt searched until each draws it: shapes:6323 keeps 37
      named worlds quiet, and no salt among twenty million keeps all 238 seed-like names the specs use. A declared set
      of walked worlds (as the atlas's kept) fixing a group's option, or the specs naming their towns' draws, would
      let a repertoire grow without moving the worlds the suite proves things of | shapes-1219, 19 December
    Status: open (19 Dec)
    How: KyrTemplates.choose's fix given from a walked-worlds list (data/imbar/atlas.json's kept, by group)
    When: M22-beta, Instruments

  @OR-8872 @P3 @requirement
  Scenario: A kit's Deem tables draw related labels together, as one row
    Wanted: a kit's labels are drawn each from its own table by terrain (strandedBeast, strandedClaim), so that a
      great pike may be claimed for "its hide and antlers" were the tables less careful: the beast and what the reeve
      takes of it, the piece and where it was set, are one draw. A table whose row gives several labels (a record by
      terrain) keeps a kit's words consistent as its tables grow | shapes-1219, 19 December
    Status: open (19 Dec)
    How: Deem's lookup over a record table (=lookup(strandedRow, #terrain).beast), or a labels group drawn once
    When: M22-beta, Instruments

  @OR-8873 @P3 @direction
  Scenario: A situation's clock from when it is first met, said once in Kyr
    Wanted: every kit staged in a world writes its own clock from the company's first coming (silent-bell, stranded,
      debt-due: Relation begun(place). Measure begunAt(place). Rule … when at(party, …) and not begun(…) { … }, and
      begunAt(x) + n in each deadline), since watch(clock) counts from the life's start, not the kit's. A Kyr idiom
      ("Clock from at(party, race)" with "after 12 hours" in its conditions) would say it once and let the trace
      name the kit's phases | shapes-1219, 19 December
    Status: open (19 Dec)
    How: a Situation's own "Begins when …" lowering to the begun/begunAt pair, its Incidents' deadlines relative to it
    When: M22-beta, Instruments

  @OR-8874 @P2 @defect
  Scenario: A Situation staged in a town leaves the gold of a life's aim where it was
    Wanted: a kit declared with a Situation block (Incident, Core, Turn, Done: the knot's form, as the hole's) and
      staged in a generated first town moved the gold of a followed aim it has no part in: on coast2 (a debt come due
      drawn there) the wanderer's and the debtor's lives, following the aim for the stones, were led from Juniper's
      house to recruiting the town's traveller (Talk to Abelard, marked undertaking) and stopped there, where without
      the block they go to the fallen stones and down (test/features/world/gold-to-the-deep.pin, CI 49706115911 suite
      4/16). The kits are written without the block meanwhile; a Situation's incidents should weigh only in its own
      aims, never in another's step | shapes-1219, 19 December
    Status: open (19 Dec)
    How: read what of a staged Situation the gold's step for an aim weighs (Undertakings, the witness of the
      undertaking mark), on coast2 with the block put back
    When: M22-beta, Game

  @OR-8904 @P3 @requirement
  Scenario: A first town's story-shape heard on a gold-follower's way through the town
    Spec: test/features/world/gold-to-the-deep.pin.test.ts
    In: World › Gold to the deep, past a first town's kit
    Test: tells each kit at the town's house to whoever comes in, and begins it there on four starts
    Status: closed (19 Dec, vary8-1219): each kit's sign is told at the board of the house as well as on the green (the
      house's keeper staged as the beast's, the trial's and the debt's `house`, the toll's trader the same: Trader 2,
      whose house the first aim and the return lead to), a line seen there while the trouble stands, and asked of her
      it is begun from there, what its first person would have told known: the chain's toll, the charge, the stranger's
      terms, the beast's hunger. Never led to: no gold names it, and her question about it is on her talk's second page.
      On heduduha, tafofuwe, susuvuze and getenujo the line is met at the first frame in the house, two acts in; each
      kit's fragment is test/features/world/the-house-hears-the-town.pin. Before it, nine blind bots over three starts
      (shapes2-1219, cold play): none of the six who followed the gold took a kit up, and four never heard its sign,
      told only on the green as a journey crossed it among the town's other noises. Since 28 December the kits are the
      country's town's, and are heard there on coming in by the road; a life's gold leads no nearer than the village
      (DR-510)
    When: M22-beta, World

  @OR-8755 @P2 @requirement
  Scenario: A situation staged in a drawn country draws its tables by that country, unasked
    Wanted: a Stage written into a generated region (woods.kyrt's room that grows) draws its tables by its manifest's
      fixed context (growing-room's terrain "forest") unless the staging says Given terrain "…" by hand: the coast's and
      the marsh's towns name their terrain in the template, and a situation staged by a region template of every
      terrain would need one group per terrain. The staging should take the country's own context (terrain, ancestry)
      where it gives none, as a scenario placed by the assembler does (WorldAssembler's context), so that a situation
      dropped into any start's hex speaks in that country's words | vary-1219, 19 December (OR-8735's census)
    Status: open (19 Dec)
    How: StagedSituations.requests given the installing module's context (the region's drawn values) under spec.given
    When: M22-beta, Instruments

  @OR-7401 @P2 @requirement
  Scenario: The adventures census's curious company eats from its pack and buys what a province sells for its way
    Wanted: The vanilla census never buys or eats: Muster's life starved at Day 6 13:46, about 18 h before
      ending_turned (data/adventures/muster/gauntlet.kyr hunger, road.kyr cold); Woadsel's ridge needs a 1-coin rope
      (woadsel/site.kyr, people.kyr) | the content-wiring audit's eighth rank, 3 December
      (doc/architecture/audits/content-wiring-2026-12-03.md (archived: docs-compact-2026-12-28))
    Status: open (3 Dec)
    How: Curious eats from its pack when hungry and buys a provision or a tool the province sells, as the quantity
      careful policy does (scripts/quantity/expeditions); acceptance: muster no longer starves in the census, and
      woadsel's rope is bought
    When: M22-beta, Instruments

  @OR-7404 @P2 @requirement
  Scenario: The adventures census waits out an adventure's own horizon once its province has nothing new
    Wanted: Counted in a row as its words say (wiring-1203, Curious's Reach.still), "nothing new in 72 hours" still
      stops the census's curious company short of endings that come with the days: goingbank (the Plait parts at
      local day 4 06:00), weatherdrove (day ≥4), woadsel, skeel, hessel, quittance; re-run 3 December on 18 stalled
      provinces after the reset, one mended (windfall, OR-7251), the rest still nothing new in 72 hours in a row, or
      their steps | the content-wiring
      audit's fifth rank, 3 December (doc/architecture/audits/content-wiring-2026-12-03.md (archived: docs-compact-2026-12-28))
    Status: open (3 Dec)
    How: when the province is exhausted, wait out to its horizon (local day 10, or until an ending is reached) rather
      than 72 quiet hours, its steps counted apart from its waits (AdventureCensus.steps 240); acceptance: the time-
      gated stalls (OR-7253, OR-7255, OR-7257, OR-7254, OR-7230, OR-7237) end in the census or are named true
      defects
    When: M22-beta, Instruments

  @OR-7751 @P2 @direction
  Scenario: A repertoire of episodic procedurals
    Wanted: Treasure hunts, imperilled villages, haunted houses, tournaments, mysteries, intrigues, expeditions, sieges
      and wonders, each written backwards from a teleplay; direct, extravagant exposition through speech welcome | the
      owner, 6 December
      Archaeology (21 Dec, A10): each episodic grammar distinctly structured (a treasure hunt, a rescue, an
      investigation, a romantic intrigue, horror, a tournament, a disaster, a siege), never one generic quest template
      given different nouns | the owner's archaeology, 21 December (asks/2026-12-16-archaeology.md, A10).
    Status: open (7 Dec, register-1207)
    How: after the contested opening
    When: M23, World

  @OR-7956 @P1 @direction
  Scenario: Authored stories turned into reusable scenarios and tables
    Wanted: The literal story tissue that bootstraps play converted soon into reusable scenarios, encounter tables and
      lookup tables; Deem's templates kept central; most static content (a) rewritten dramatically once scene scripts
      land, (b) migrated into dynamic content generated many ways, (c) itself dynamised with variation, world queries
      and live NPC selection, (d) more challenging, deep and integrated, stories that do not peter out, (e) quest
      lines that plug into the broader universe rather than fetch quests | the owner, 7 December
    Status: open (7 Dec)
    When: M22-beta, Game

  @OR-8698 @P1 @direction
  Scenario: The corpus reduced by decomposition: triaged, tightened toward unity of place, its measures ratcheted
    Wanted: Every adventure classed kept, decomposed or shelved; the worst fifth (by reachability, inert share and words
      per act) decomposed into missions, situations, kits and cast; the shelved installed nowhere and kept whole; the kept
      tightened toward several acts a place and every line advancing plot or character. Measured by bin/kyrie stats as
      ratchets moved only by the world: acts a place (1.0 on 17 December) rising; words (1,165,193), inert acts and
      topics (1,201, 12.7%) and texts said again (2,105) falling. One exemplary adventure first (the oubliette's,
      OR-8097), read aloud, the model for the rest | the owner, 17 December (doc/architecture/mission-22/beta/asks/2026-12-17-reduction-and-kyr-cli.md (archived: docs-decisions-2026-12-28))
    Status: open (17 Dec)
    When: M22-beta, World

  @OR-9584 @P1 @requirement
  Scenario: One count of the corpus, read from what a player reads: Kyr, templates and scene scripts alike
    Spec: test/corpus-words.test.ts
    In: the one count reads what a player reads
    Test: counts a scene's label, told line and speech, and neither its direction nor its effects
    Sources: gamma-prep.md's step 1 (OR-9509): scripts/corpus-words.ts lowers each work's scene scripts by the
      compiler (SceneModules, DeclaredLines.text) and counts its Kyr's string literals, specs and module titles out;
      the world gate's words reads it. 1,605,967 on 22 December (corpus.read, re-pinned once from corpus.words'
      1,055,181: the 687 scene scripts were uncounted); the budget half a million (OR-9211)

  @OR-9585 @P1 @requirement
  Scenario: A ledger a scenario: its words, its reach, its open rows, its friction and its last cold play
    Spec: test/small/corpus-ledger.test.ts
    In: the corpus ledger
    Test: holds a row for every adventure, going-on and opening
    Sources: gamma-prep.md's step 2 (OR-9509): bun scripts/corpus-ledger.ts --write generates
      doc/architecture/mission-22/beta/corpus-ledger.md; entered read by name from the world gate's readings, which
      keep the provinces each seed's life entered (QuantityProvinces.names)

  @OR-9586 @P2 @requirement
  Scenario: The world gate's words and texts read every night
    Wanted: The nightly's world gate runs `--only walks,delve,expeditions,callings,leads,origins,countries,stranded`,
      without `texts`, so its measures `words` and `texts` are never read on CI; and its readings artifact is where
      the corpus ledger reads entered by name. Acceptance: the nightly reads `texts` (the one count is about a second;
      the compiled texts are cached by CorpusWorks), and the ledger regenerated from a night's quantity-readings.json
      names the provinces entered | the variation helper, 22 December (corpus-1222)
    Status: open (22 Dec)
    When: M22-beta, Instruments

  @OR-8699 @P2 @requirement
  Scenario: A cast the assembler places only where a role is asked
    Wanted: People of decomposed adventures kept as a cast, each with the roles and hooks it can fill (keeper, witness,
      rival, the one who knows); placed only where a situation or a feature asks that role (OR-8127), never at random;
      a census naming every placement's reason | the owner, 17 December (doc/architecture/mission-22/beta/asks/2026-12-17-reduction-and-kyr-cli.md (archived: docs-decisions-2026-12-28))
    Status: open (17 Dec)
    When: M22-beta, World

  Scenario: on a coast seed, lies past the foot of the headland in the trampled snow
    Spec: test/features/world/the-room-in-the-barley.pin.test.ts
    In: the room in the barley
    Test: on a coast seed, lies past the foot of the headland in the trampled snow

  Scenario: is heard from the green, fed twice, and floated out by the sluice, which each failure loosens
    Spec: test/features/world/a-beast-in-the-race.pin.test.ts
    In: a beast in the race, staged
    Test: is heard from the green, fed twice, and floated out by the sluice, which each failure loosens

  Scenario: talked free of the reeve once he comes, his men rope it out; failed, he hears no more
    Spec: test/features/world/a-beast-in-the-race.pin.test.ts
    In: a beast in the race, staged
    Test: talked free of the reeve once he comes, his men rope it out; failed, he hears no more

  Scenario: bought from the reeve for its worth, or given up to him for a finder's share
    Spec: test/features/world/a-beast-in-the-race.pin.test.ts
    In: a beast in the race, staged
    Test: bought from the reeve for its worth, or given up to him for a finder's share

  Scenario: the sluice raised before it is fed, it drowns in the flood
    Spec: test/features/world/a-beast-in-the-race.pin.test.ts
    In: a beast in the race, staged
    Test: the sluice raised before it is fed, it drowns in the flood

  Scenario: left alone, unfed it dies; fed and left, the reeve takes it
    Spec: test/features/world/a-beast-in-the-race.pin.test.ts
    In: a beast in the race, staged
    Test: left alone, unfed it dies; fed and left, the reeve takes it

  Scenario: draws its beast, its fodder and its people by the country, the same for the same staging
    Spec: test/features/world/a-beast-in-the-race.pin.test.ts
    In: a beast in the race, staged
    Test: draws its beast, its fodder and its people by the country, the same for the same staging

  Scenario: talked round once the lenders' mark is read, she writes it off and the piece stays
    Spec: test/features/world/a-debt-come-due.pin.test.ts
    In: a debt come due, staged
    Test: talked round once the lenders' mark is read, she writes it off and the piece stays

  Scenario: refused, the keeper swears the measures in its place, and the piece is prised out and given her
    Spec: test/features/world/a-debt-come-due.pin.test.ts
    In: a debt come due, staged
    Test: refused, the keeper swears the measures in its place, and the piece is prised out and given her

  Scenario: bought out for coin; or given the piece bare, and the market left to quarrel
    Spec: test/features/world/a-debt-come-due.pin.test.ts
    In: a debt come due, staged
    Test: bought out for coin; or given the piece bare, and the market left to quarrel

  Scenario: left alone, she goes at the second dusk with nothing, and the debt stands
    Spec: test/features/world/a-debt-come-due.pin.test.ts
    In: a debt come due, staged
    Test: left alone, she goes at the second dusk with nothing, and the debt stands

  Scenario: draws what was lent, by whom and where, by the country, the same for the same staging
    Spec: test/features/world/a-debt-come-due.pin.test.ts
    In: a debt come due, staged
    Test: draws what was lent, by whom and where, by the country, the same for the same staging

  Scenario: the cord on what was found read, his neighbour is shamed out of the charge before the green
    Spec: test/features/world/a-neighbour-on-trial.pin.test.ts
    In: a neighbour on trial, staged
    Test: the cord on what was found read, his neighbour is shamed out of the charge before the green

  Scenario: the keeper vouching, spoken for before the justice and cleared; failed, the justice hears no more
    Spec: test/features/world/a-neighbour-on-trial.pin.test.ts
    In: a neighbour on trial, staged
    Test: the keeper vouching, spoken for before the justice and cleared; failed, the justice hears no more

  Scenario: his fine paid to the justice, he is let go with his name in the book
    Spec: test/features/world/a-neighbour-on-trial.pin.test.ts
    In: a neighbour on trial, staged
    Test: his fine paid to the justice, he is let go with his name in the book

  Scenario: the bar forced before the justice comes, which each failure loosens, he goes and his house stands empty
    Spec: test/features/world/a-neighbour-on-trial.pin.test.ts
    In: a neighbour on trial, staged
    Test: the bar forced before the justice comes, which each failure loosens, he goes and his house stands empty

  Scenario: left alone, the justice hears it at first light and puts him out of the town
    Spec: test/features/world/a-neighbour-on-trial.pin.test.ts
    In: a neighbour on trial, staged
    Test: left alone, the justice hears it at first light and puts him out of the town

  Scenario: draws the charge and where it was found by the country, its people the same for the same staging
    Spec: test/features/world/a-neighbour-on-trial.pin.test.ts
    In: a neighbour on trial, staged
    Test: draws the charge and where it was found by the country, its people the same for the same staging

  Scenario: the trader asked, the grant read on the mark-stone and shown, the toll-farmer takes his chain down
    Spec: test/features/world/a-toll-on-the-crossing.pin.test.ts
    In: a toll on the crossing, staged
    Test: the trader asked, the grant read on the mark-stone and shown, the toll-farmer takes his chain down

  Scenario: paid off for the year, the chain lies coiled and the carts come in
    Spec: test/features/world/a-toll-on-the-crossing.pin.test.ts
    In: a toll on the crossing, staged
    Test: paid off for the year, the chain lies coiled and the carts come in

  Scenario: the post hauled down in the dark, which each failure rocks looser; not by day
    Spec: test/features/world/a-toll-on-the-crossing.pin.test.ts
    In: a toll on the crossing, staged
    Test: the post hauled down in the dark, which each failure rocks looser; not by day

  Scenario: kept for a share of it, the carriers turn back and the trader is left short
    Spec: test/features/world/a-toll-on-the-crossing.pin.test.ts
    In: a toll on the crossing, staged
    Test: kept for a share of it, the carriers turn back and the trader is left short

  Scenario: left alone, the carriers turn back for good
    Spec: test/features/world/a-toll-on-the-crossing.pin.test.ts
    In: a toll on the crossing, staged
    Test: left alone, the carriers turn back for good

  Scenario: draws the crossing and its goods by the country, its people the same for the same staging
    Spec: test/features/world/a-toll-on-the-crossing.pin.test.ts
    In: a toll on the crossing, staged
    Test: draws the crossing and its goods by the country, its people the same for the same staging

  Scenario: tells each kit at the town's house to whoever comes in, and begins it there on four starts
    Spec: test/features/world/gold-to-the-deep.pin.test.ts
    In: World › Gold to the deep, past a first town's kit
    Test: tells each kit at the town's house to whoever comes in, and begins it there on four starts

  Scenario: none of the reference world's adventures absent as it starts
    Spec: test/aims-across-the-hex.test.ts
    In: the adventures present as the world starts
    Test: leaves no more absent than it did

  Scenario: an adventure's head in the world, and nothing of it on the page before it is come to
    Spec: test/consequence-census.test.ts
    In: the heads of every adventure in the world
    Test: are nowhere on the page, nor at any way in

  Scenario: no head's kind of thing named as another's, for which it would be left out
    Spec: test/consequence-census.test.ts
    In: the heads of every adventure in the world
    Test: declare no kind of thing by a name of the country's or of another's

  @OR-9820 @P1 @requirement
  Scenario: The shared rules' declarations installed once, not copied into every installation
    Wanted: Every installation copies the shared rules' own declarations under its namespace: 46 perks, 11 landkinds,
      4 trade classes, 3 degrees and the temperaments' words as facts, some 110 entities a module (3,496 perks at an s0
      start of 18 installations; about 3,800 of the 11,791 entities the 59 adventure heads add). Acceptance: each
      declared once, the world's, whatever installs; the heap a start keeps and an installation's join fall, and an
      adventure head (OR-9541) costs a third less | the World/maturity helper, 24 December (heads-1224,
      doc/architecture/mission-22/beta/adventure-heads.md)
    Status: open (r5). Sharing cuts the extra entities by 53% on s0. The two warm trials do not show a
      cheaper join or a fall in starting heap. See adventure-heads.md, run 50848563930.
    When: M22-beta, Instruments

  @OR-9821 @P1 @requirement
  Scenario: An adventure's head compiled ahead, not lowered at each drawing
    Spec: test/consequence-census.test.ts
    In: the heads of a world's adventures
    Test: are made once: found again with nothing read or lowered, and given each world's seed
    Status: closed (28 December, heads-1228). Each head's files are kept in the parse store by its adventure's texts, and
      the heads' compiled draft beside them, one for them all and not one an adventure (HeadDrafts). With 59 heads a
      warm s0 start takes 445 ms more, from 2,764 (scripts/performance/heads-start). The lowering cache is under Caches
      (KeptLowerings). Since wire-1228 they are made as the site is built (OR-9541), adventure-heads.md
    When: M22-beta, Instruments

  @OR-10620 @P1 @requirement
  Scenario: A decision that costs no more for the places of adventures the company has not come near
    Spec: test/consequence-census.test.ts
    In: the heads of a world's adventures
    Test: give a decision nothing to go through: no rule or act, no road to take, and the page as it was
    Status: closed (28 December, decide-1228). On s0 a decision takes 222 ms with the 59 heads against 226 without, from
      316 against 196; a turn in play 71 against 69, from 111 (scripts/performance/heads-start, medians of four). A
      head brings no rule and no road to take, and a wait, a town's plan and the ways into a place read what is near.
      The heads are drawn since wire-1228 (OR-9541), adventure-heads.md
    When: M22-beta, Instruments

  @OR-9822 @P1 @requirement
  Scenario: What reads an installation as an adventure entered tells its head from its whole
    Spec: test/small/module-extension.test.ts
    In: a module installed as a part of another
    Test: keeps a reserved chapter out of the journey until its own goal joins
    Status: closed (r5). Campaign.installed gives the playable ids to Journey, CityResidents, the oracle and
      GoldRounds. An unopened chapter has no story, plan or outcome even across a save. Its whole supplies
      the installation record at arrival. See adventure-heads.md for the readers and test/consequence-census
      for the three real provinces. Drawing the heads remains OR-9541.
    When: M22-beta, World

  @OR-9823 @P2 @requirement
  Scenario: An adventure's people at odds and in league from the start, not from its first nearing
    Wanted: The owner, 14 December: "any social network elements and adversariality can start happening from the
      beginning too". A head declares and does nothing; its whole, with its pursuits and timed rules, joins at the time
      the company first stands at a way in, its clock shifted to then. Acceptance: the whole taken up as a placement
      held back is (PendingPlacements: begun at the world's start, caught up through the watches it waited), its
      people's pursuits run from the start | the World/maturity helper, 24 December (heads-1224)
    Status: open (24 Dec)
    When: M22-beta, World

  Scenario: a life on talirawe with the map carried is led by the page to no way beyond the hex
    Spec: test/features/world/the-town-leads-out.pin.test.ts
    In: World › The town leads out
    Test: a life on talirawe with the map carried is led by the page to no way beyond the hex

  @OR-10932
  Scenario: A start is made with the same heads throughout, though a file of the tree changes meanwhile (OR-10932)
    Spec: test/small/heads-file.test.ts
    In: the heads kept for a tree
    Test: are the same to one process however the tree changes under it, and none of another process's tree

  @OR-11284 @P2 @requirement
  Scenario: The bell carried up has a purpose, and a second and a third expedition come of it
    Wanted: The wager's bell is paid for and done with. It had hung there to warn of something: rung on the counter, an old
      delver knows it. To hang it again, to stop the way it watched, to learn what it meant or to keep the coin are four
      things that differ in the world after; and by the third time down somebody else has been, and the town says what the
      first two came to | a review the owner passed on, 24 December (asks/2026-12-24-around-what-matters.md; DR-411)
    Status: open (24 Dec)
    How: from the bricks (DR-396), the bell's place in the dungeon's plan, a companion's favour where one goes along
      (OR-11135); then the same forms on the toll-dish
    When: M22-beta, World

  Scenario: his neighbour has her say, to whoever asks before anything is known, and the gold goes on from it
    Spec: test/features/world/a-neighbour-on-trial.pin.test.ts
    In: a neighbour on trial, staged
    Test: his neighbour has her say, to whoever asks before anything is known, and the gold goes on from it

  @OR-13200 @P2 @defect
  Scenario: The Ringing at Bell Landing has an aim, from the bell heard to the bell-piece given
    Wanted: it declared no aim, so the page led a company round Bell Landing and never to Mara Venn, and to no ending;
      twenty-one installed adventures were so | the lead's brief, 28 December (DR-480)
    Spec: test/adventures-led.test.ts
    In: a company led by the page alone
    Test: is carried through ${c.adventure} from ${c.from} to ${c.to}
    Status: closed (28 Dec, aims-1229): three aims, each handing on to the next (what rings there, a promise of its own
      for the market, the bell-piece given); the bell is restored at the ninth press
    When: M22-beta, World

  @OR-13201 @P2 @defect
  Scenario: Sennow has an aim, from the kitchen's talk of tonight to the lamp riveted with its hood on
    Wanted: it declared no aim: a led company heard everybody out and walked between the inn and the shore past ten
      o'clock, with nobody on the water; and the Hart's rising could be worked out in the kitchen, or anywhere | the
      lead's brief, 28 December
    Spec: test/adventures-led.test.ts
    In: a company led by the page alone
    Test: is carried through ${c.adventure} from ${c.from} to ${c.to}
    Status: closed (28 Dec, aims-1229): eight aims, a step each; brother and sister both go out, and the hood is cut, at
      the twenty-fifth press. The rising is worked out at the works, where the bearing is
    When: M22-beta, World

  @OR-13202 @P2 @defect
  Scenario: The Seventh Dark has an aim, from the Warden's house to the gleaning at dawn
    Wanted: it declared no aim: a led company slept through the one dark night of the year it had paid to see | the
      lead's brief, 28 December
    Spec: test/adventures-led.test.ts
    In: a company led by the page alone
    Test: is carried through ${c.adventure} from ${c.from} to ${c.to}
    Status: closed (28 Dec, aims-1229): one aim at a time through the evening, the walk, the lamps and the lilies, to
      the lamps drowned and the lilies gleaned, at the fiftieth press. Who comes to the night not knowing what the oil is
      for is led to Mattock Ibbotson instead, which no led life has yet played
    When: M22-beta, World

  @OR-13203 @P2 @defect
  Scenario: The Pitch of the Glass has an aim, from Marta's yard to the tower's answer
    Wanted: it declared no aim: a led company took Dunstan Lathe's forty crowns to lose the mirror it was hired to carry
      | the lead's brief, 28 December
    Spec: test/adventures-led.test.ts
    In: a company led by the page alone
    Test: is carried through ${c.adventure} from ${c.from} to ${c.to}
    Status: closed (28 Dec, aims-1229): nine aims, a step each: the work, the hum, the mule, the pipes, the Cut, the
      Saddle and the sun; the tower answers at the eighteenth press. Whoever packs the crate or stops the pipes instead is
      led straight on to the Cut
    When: M22-beta, World

  @OR-13204 @P2 @defect
  Scenario: Windfall has an aim, from the apples on the road to the fourth morning
    Wanted: it declared no aim: a company at Hythe had nothing to lead it to the grafter, the pear or the wheel, and the
      orchard was felled on the third night | the lead's brief, 28 December (DR-480)
    Spec: test/adventures-led.test.ts
    In: a company led by the page alone
    Test: is carried through ${c.adventure} from ${c.from} to ${c.to}
    Status: closed (28 Dec, aims-1229): one aim at a time through the writ, the salt, the pear, the graft and the wheel,
      with a wait for the ebb on each side of the causeway; both banks, its best ending, comes at the thirtieth press
    When: M22-beta, World

  @OR-13205 @P2 @defect
  Scenario: The Ridge Race has an aim, from the flag-keeper to one Wish asked of the town
    Wanted: it declared no aim; and in a drawn country, where its ending does not close the game, a winner could ask one
      Wish after another, the purse among them, though each says that the Wish is asked once | the lead's brief, 28
      December (DR-480)
    Spec: test/adventures-led.test.ts
    In: a company led by the page alone
    Test: is carried through ${c.adventure} from ${c.from} to ${c.to}
    Status: closed (28 Dec, aims-1229): the day before the Race goes to the shuttered house and to Fenn Peverel, the
      Race goes through the house, and the Wish is the player's, once (wished); a Wish is asked at the twenty-eighth press
    When: M22-beta, World

  @OR-13206 @P2 @defect
  Scenario: A Whale on Skelder Moor has an aim, from the hill with a ribcage to her rising
    Wanted: it declared no aim; and the iron in her side was one even throw, which the page leads to twice and no more, so
      that a company that failed both was led nowhere | the lead's brief, 28 December (DR-480)
    Spec: test/adventures-led.test.ts
    In: a company led by the page alone
    Test: is carried through ${c.adventure} from ${c.from} to ${c.to}
    Status: closed (28 Dec, aims-1229): an aim for each thing that would hold her or hurt her, and for the village
      asleep on her; with the man who threw the iron there, it is drawn without a throw. She rises whole at the
      forty-first press
    When: M22-beta, World

  @OR-13207 @P2 @defect
  Scenario: The Candlewing Road has an aim, from the lanterns on the green to the far shore
    Wanted: it declared no aim, on the one night of the year it is about | the lead's brief, 28 December (DR-480)
    Spec: test/adventures-led.test.ts
    In: a company led by the page alone
    Test: is carried through ${c.adventure} from ${c.from} to ${c.to}
    Status: closed (28 Dec, aims-1229): amber glass before the bell or, too late for that, the lamps held or their wicks
      pulled; then the Warden's road read for her over the water. The far shore's choice, at the twenty-sixth press, is
      the player's
    When: M22-beta, World

  @OR-13216 @P2 @defect
  Scenario: The Mild Intention has an aim, from the man on the bollard to the lights of Corsey
    Wanted: it declared no aim; a company short of the fifteen coin for a berth had one throw to stand in for it, which
      the page leads to twice and no more; and ten coin could be laid on the crossing once it was made | the lead's brief,
      28 December (DR-480)
    Spec: test/adventures-led.test.ts
    In: a company led by the page alone
    Test: is carried through ${c.adventure} from ${c.from} to ${c.to}
    Status: closed (28 Dec, aims-1229): the baker's errand, the Mother's rye, water and peat, the pilot's deaf ear, the
      stretches of the Pan, and the Weatherwife's share. The baker lends the fare out of his forty, and pays the rest at
      Corsey; the slate is shut once the sloop has sailed. Two pots, one for each shore, at the twenty-ninth press
    When: M22-beta, World

  @OR-13217 @P2 @defect
  Scenario: Act Three at Lowlight has an aim, from the lantern lane to the end of the play
    Wanted: it declared no aim, on one night in thirty-one years; sixty presses alone came to no end of it, or to the
      Bore | the lead's brief, 28 December (DR-480)
    Spec: test/adventures-led.test.ts
    In: a company led by the page alone
    Test: is carried through ${c.adventure} from ${c.from} to ${c.to}
    Status: closed (28 Dec, aims-1229): word sent down to the drummer, his apple-peel shown to his wife, and she brought
      past her rope to the stage: the play is finished at the twenty-third press. Where the sea is two hours early there
      is no time for that by any way, and the company is led back behind the rope to see the Bore in
    When: M22-beta, World

  @OR-13218 @P2 @defect
  Scenario: The Weather Drove has an aim, from the open barrels of Wickering to the word that turns the Widow
    Wanted: it declared no aim, with a gun to be fired on the third evening | the lead's brief, 28 December (DR-480)
    Spec: test/adventures-led.test.ts
    In: a company led by the page alone
    Test: is carried through ${c.adventure} from ${c.from} to ${c.to}
    Status: closed (28 Dec, aims-1229): Thea's letter taken to her sister, the salt covered so that the fires go out,
      and the three of them brought together to call. It rains at the thirtieth press; which way the Widow goes is the
      player's to say, and she has been seen close by then
    When: M22-beta, World

  @OR-13621 @P2 @requirement
  Scenario: How many of a world's people belong to more than one story is counted
    Wanted: of the named people of a new world, how many are named by the acts, rules, tellings or aims of a story that did
      not bring them, held so that it only rises | the owner, 29 December: "conservation of detail"
    How: a census beside the others (scripts/census), over the world gate's worlds; by hand it was 31 of 221 in s0 and 28 of
      173 in pufopude
    Status: open (29 Dec)
    When: M22-beta, Instruments

  @OR-13622 @P2 @requirement
  Scenario: An adventure asks for somebody by what they are, and is given one who lives there
    Wanted: an adventure can have a town's innkeeper, trader or priest and nobody else, and so brings its own people; it
      should ask for a smith, or somebody widowed, or whoever is owed money, and be given one who is there | the owner, 29
      December: "pick things out of existing worlds more effectively"
    How: a part in the adventure's cast with what it asks of them, met when the country is made from those within reach, the
      same person given to several stories unless one would end or remove them; its own written person where nobody fits
    Status: open (29 Dec)
    When: M22-beta, Game

  @OR-13623 @P2 @requirement
  Scenario: Three stories of the first village share their people
    Wanted: three adventures that begin in the first village laid over one set of people, read side by side with the same
      three as they are: words spent on introductions, people met, and whether a player remembers them | the owner, 29
      December: "superposition and overlaying certain characters"
    How: by hand first, with one blind play of each, before OR-13622 is built for all
    Status: open (29 Dec; 30 Dec, world-1230): the one cast is built (OR-13720), and the words and people are counted in
      doc/design/2026-12-30-three-stories-one-cast.md. Wanted still is one blind play of each cast, and whom the player
      remembers
    When: M22-beta, Game

  @OR-13720 @P2 @requirement
  Scenario: One villager is in three stories, and a promise she did not keep tells on each
    Wanted: the bell's, the bushel's and the glass room's stories have the smith in common, and what she promised the
      healer three years ago is an act the world holds: it changes where she is met and what is paid, the player can
      settle it, those it lies between and whoever heard it then speak otherwise, and nobody else speaks of it. Dead or
      gone, she is said to be, and each story goes on by another way | the lead, 30 December, for OR-13623 (DR-616)
    How: bonds.kyr's owedFor, over doneBy and doneTo; data/situations/unkept-word, staged at the second coming home; an
      optional part for her in each of the three
    Spec: test/one-cast.test.ts
    In: one cast for three stories
    Test: is said otherwise by all three once the light is seen, and never by the trader, who was not by
    Status: closed (30 Dec, world-1230): no stranger is met for the three stories, where one was; said-held stays at 118
    When: M22-beta, World

  Scenario: on s0, is spoken of in the village to a company that never went by the field
    Spec: test/features/world/the-room-in-the-barley.pin.test.ts
    In: the room in the barley
    Test: on s0, is spoken of in the village to a company that never went by the field

  Scenario: is near by the census, where a story past the edge of the first hex is not until the map is had
    Spec: test/features/world/the-room-in-the-barley.pin.test.ts
    In: the room in the barley
    Test: is near by the census, where a story past the edge of the first hex is not until the map is had
