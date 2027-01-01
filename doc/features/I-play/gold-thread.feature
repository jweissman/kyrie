# I. Play › Undertakings.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Aims and the gold thread

  Scenario: An act the followed aim counts on is led again once done (OR-8094)
    Spec: test/small/gold-waits-weary.test.ts
    In: an act the aim counts on doing again
    Test: is led again at the store once done, toward the twenty wages

  Scenario: A lead on to the unseen never runs past a keeper reckoned beyond the company (OR-8094)
    Spec: test/small/leads-past-keeper.test.ts
    In: a lead on to the unseen
    Test: never past the well whose conger the company reckons beyond it

  Scenario: Whoever stands on the stair of the first deep has an aim there, by whatever road they came (OR-11099)
    Spec: test/undertown-onward.test.ts
    In: the old ways under a town
    Test: lead on from a job done to the undercroft, its floor, the stair below the vault, and the bottom under it

  Scenario: No lead goes into a lair whose sign shows and whose keeper could end the company (OR-10952)
    Spec: test/small/aim-continuity.test.ts
    In: how the aim followed goes on
    Test: leads into no lair whose keeper could end the company, and says what is left lies past it

  Scenario: The way out of a site walked through goes toward the town, not down into the workings nearest (OR-8094)
    Spec: test/small/gold-out-townward.test.ts
    In: the way out of a site walked through
    Test: goes toward the town from the root cellar, not down the seam to the stair

  Scenario: A way on toward the unseen from a site's room leads with no way out beside it (OR-8094)
    Spec: test/small/gold-out-townward.test.ts
    In: the way out of a site walked through
    Test: gives way at the fallen stones to the way on toward the working unseen below the stair

  Scenario: From a site with only its ways on to the unseen left, the way out leads to whoever would go along (OR-10869)
    Spec: test/small/gold-out-to-help.test.ts
    In: the way out to whoever would go along
    Test: leads from a site before its ways on to the unseen

  Scenario: Help wanted, an hour's work the light will not last through is led after the way out to it (OR-8125)
    Spec: test/small/gold-out-to-help.test.ts
    In: the way out to whoever would go along
    Test: leads before a long work the light will not last through

  Scenario: One of the company down and the way to a healer past a band, nothing further in is led (OR-8125)
    Spec: test/small/care-past-a-keeper.test.ts
    In: one of the company down, the way to a healer past a band
    Test: is led no further in, only back

  Scenario: A snare is not seen to with a band by that would fall on whoever stays (OR-8125)
    Spec: test/small/snare-beset.test.ts
    In: a snare on the way on
    Test: is left be with a band there that would fall on whoever stays: the way back leads

  Scenario: A company is led out past a band it would likely beat before any way further in, one alone is not (OR-8125, DR-397)
    Spec: test/small/company-past-a-band.test.ts
    In: the aim's way out by a band met there
    Test: leads a company that would likely win, though one of them could fall, before the way further in

  Scenario: A journey for an aim only held is led once from anywhere until something has happened (OR-10869)
    Spec: test/small/journey-led-round.test.ts
    In: a journey led
    Test: is led once from anywhere for an aim only held, with nothing done since

  Scenario: A tower whose way in wants climbing or a rope says the need at its foot and leads to whoever sells it, then in and up (OR-8980)
    Spec: test/small/tower-foot-means.test.ts
    In: a tower whose way in wants climbing or a rope
    Test: says the need at its foot and leads to whoever sells a rope, then in and up

  Scenario: A warrior of the fourth level on pufopude, the owner's seed, sets out across the country for Cloudtower, what keeps it told of first, and is led up its broken stair and in (OR-8852, OR-8980, OR-10761, OR-11254)
    Spec: test/gold-rounds-b.test.ts
    In: an aim at a tower whose way in wants climbing
    Test: is led to and on in, what keeps it told of first (pufopude)

  Scenario: A commoner on seed owner10 is led into no fight that ends her, a way into a band that lies in wait reckoned as the assault it is (OR-8981)
    Spec: test/gold-rounds.test.ts
    In: the gold on seed owner10, a commoner from the oubliette
    Test: leads her by the gold into no fight that ends her, for 160 moves

  Scenario: A ranger on seed owner10 (the owner's was a commoner ranger, before OR-8850) is led on for 160 moves, round nowhere and silent nowhere (OR-8094)
    Spec: test/gold-rounds.test.ts
    In: the gold on seed owner10, a ranger from the oubliette
    Test: leads on for 160 moves, round nowhere and silent nowhere

  Scenario: goes down by the wheel on the gold alone, never twice in one place under one lead
    Spec: test/features/world/aim-lead.pin.test.ts
    In: World › The gold never goes round
    Test: goes down by the wheel on the gold alone, never twice in one place under one lead

  @OR-7112 @P1 @requirement
  Scenario: is not held before the map is had, and is led by the map once it is; none held ever lies dead
    Spec: test/aims-across-the-hex.test.ts
    In: an aim across the hex
    Test: is not held before the map is had, and is led by the map once it is; none held ever lies dead

  Scenario: leads every life creation offers on s0 into the vault under the church, or down to the stair, by gold within twelve acts
    Spec: test/features/world/gold-to-the-deep.pin.test.ts
    In: World › Gold to the deep
    Test: leads every life creation offers on s0 into the vault under the church, or down to the stair, by gold within twelve acts

  Scenario: leads the jar of day from the shrine to the stair under the fallen stones by gold, at every place on the way
    Spec: test/features/world/gold-past-the-errand.pin.test.ts
    In: World › Gold past the errand
    Test: leads the jar of day from the shrine to the stair under the fallen stones by gold, at every place on the way

  Scenario: leads one alone from the shrine to the stair and to the help there by gold, and she goes along
    Spec: test/features/world/gold-to-help.pin.test.ts
    In: World › Gold to the help
    Test: leads one alone from the shrine to the stair and to the help there by gold, and she goes along

  Scenario: gilds one way at a time toward the job taken, by the help, to the stair
    Spec: test/features/world/gold-to-help.pin.test.ts
    In: World › One thread of gold to the help
    Test: gilds one way at a time toward the job taken, by the help, to the stair

  Scenario: leaves the priest at the shrine by gold, the aim followed, on pufopude
    Spec: test/features/world/gold-to-help.pin.test.ts
    In: World › The leave carries the aim on
    Test: leaves the priest at the shrine by gold, the aim followed, on pufopude

  Scenario: gilds the counterweight that opens the aim's way, a keeper met off that way setting nothing aside
    Spec: test/features/world/gold-in-the-barrow.pin.test.ts
    In: World › Gold in the barrow
    Test: gilds the counterweight that opens the aim's way, a keeper met off that way setting nothing aside

  Scenario: leads further in by gold where nothing within is known to hold what the aim waits on
    Spec: test/features/world/gold-in-the-barrow.pin.test.ts
    In: World › Gold in the barrow
    Test: leads further in by gold where nothing within is known to hold what the aim waits on

  Scenario: goes on from the counter, by Back, to paying the debt
    Spec: test/features/world/gold-to-the-creditor.pin.test.ts
    In: World › Gold to the creditor
    Test: goes on from the counter, by Back, to paying the debt

  Scenario: gilds Trade where the aim's next step is a ware, and the ware inside it
    Spec: test/features/world/gold-to-the-counter.pin.test.ts
    In: World › Gold to the counter
    Test: gilds Trade where the aim's next step is a ware, and the ware inside it

  Scenario: is copied at the stair where it is read, and not offered further in
    Spec: test/features/world/the-writing-copied-where-cut.pin.test.ts
    In: World › The writing copied where it is cut
    Test: is copied at the stair where it is read, and not offered further in

  Scenario: says of what the makers feared below that it is found on the way down, after the way in
    Spec: test/features/world/the-writing-copied-where-cut.pin.test.ts
    In: World › The writing copied where it is cut
    Test: says of what the makers feared below that it is found on the way down, after the way in

  Scenario: goes room by room through a place the aim waits on having been in, and back through the hall
    Spec: test/small/aim-lead.test.ts
    In: the aim followed and its next step
    Test: goes room by room through a place the aim waits on having been in, and back through the hall

  Scenario: is the way on to the place the aim waits on having been in
    Spec: test/small/aim-lead.test.ts
    In: the aim followed and its next step
    Test: is the way on to the place the aim waits on having been in

  Scenario: is what bars the way to what the aim waits on, and then the place beyond
    Spec: test/small/aim-lead.test.ts
    In: the aim followed and its next step
    Test: is what bars the way to what the aim waits on, and then the place beyond

  Scenario: is the way its author says the aim is gone to by, until it is taken
    Spec: test/small/aim-lead.test.ts
    In: the aim followed and its next step
    Test: is the way its author says the aim is gone to by, until it is taken

  Scenario: at the gate-well, the pawl found: taking it (cold play 5's 6)
    Spec: test/cl33-four.test.ts
    In: the act that matters, among the four and gold (CL-33)
    Test: at the gate-well, the pawl found: taking it (cold play 5's 6)

  Scenario: at the windlass with a pilgrim hired, the wind gold among the four (its 10); and after a try that did not come off, and a wait, still the step
    Spec: test/cl33-four.test.ts
    In: the act that matters, among the four and gold (CL-33)
    Test: at the windlass with a pilgrim hired, the wind gold among the four (its 10); and after a try that did not come
      off, and a wait, still the step

  Scenario: turned to Ianto at the staithe: poling his boat among what is had of him, first
    Spec: test/cl33-four.test.ts
    In: the act that matters, among the four and gold (CL-33)
    Test: turned to Ianto at the staithe: poling his boat among what is had of him, first

  Scenario: leads a step from the way out: from the taproom, out to the green toward the town holding the one it names
    Spec: test/features/world/aim-lead.pin.test.ts
    In: World › An aim led from inside
    Test: leads a step from the way out: from the taproom, out to the green toward the town holding the one it names

  Scenario: leads no way out toward a town the company knows no journey to
    Spec: test/features/world/aim-lead.pin.test.ts
    In: World › An aim led from inside
    Test: leads no way out toward a town the company knows no journey to

  Scenario: leads no way out of its own town for one in a room of it not yet been to
    Spec: test/features/world/aim-lead.pin.test.ts
    In: World › An aim led from inside
    Test: leads no way out of its own town for one in a room of it not yet been to

  Scenario: leads out in one walk to where it would, the crown in hand, and is done there
    Spec: test/features/world/aim-lead.pin.test.ts
    In: World › An aim that comes true outside
    Test: leads out in one walk to where it would, the crown in hand, and is done there

  Scenario: waits for the day where only the night stands in its way
    Spec: test/features/world/aim-lead.pin.test.ts
    In: World › An aim that comes true outside
    Test: waits for the day where only the night stands in its way

  Scenario: leads back to the room the way down was seen from, not into a recess not yet seen
    Spec: test/features/world/aim-lead.pin.test.ts
    In: World › The step toward another level
    Test: leads back to the room the way down was seen from, not into a recess not yet seen

  Scenario: leads out of a shop over a landing passed twice doing nothing there
    Spec: test/aim-return.test.ts
    In: an aim left unmet
    Test: leads out of a shop over a landing passed twice doing nothing there

  Scenario: leads to the chandler for the rope it needs
    Spec: test/small/barred-means.test.ts
    In: a barred way on, with a chandler down the lane
    Test: leads to the chandler for the rope it needs

  Scenario: is on paying the toll, not on the road on past it
    Spec: test/small/gold-at-the-bar.test.ts
    In: the gold at a bar on the road an aim takes
    Test: is on paying the toll, not on the road on past it

  Scenario: is on talking the sergeant round where the purse cannot pay it
    Spec: test/small/gold-at-the-bar.test.ts
    In: the gold at a bar on the road an aim takes
    Test: is on talking the sergeant round where the purse cannot pay it

  Scenario: says the bar, and leads no way on past it, where nothing here would meet it
    Spec: test/small/gold-at-the-bar.test.ts
    In: the gold at a bar on the road an aim takes
    Test: says the bar, and leads no way on past it, where nothing here would meet it

  Scenario: is never on the way on past it, which the page does not offer, and says what bars the way
    Spec: test/small/gold-standoff.test.ts
    In: the gold while a threat stands the company off
    Test: is never on the way on past it, which the page does not offer, and says what bars the way

  Scenario: is on an answer that meets it safely, where there is one: done to it, or a way round, never the way back
    Spec: test/small/gold-standoff.test.ts
    In: the gold while a threat stands the company off
    Test: is on an answer that meets it safely, where there is one: done to it, or a way round, never the way back

  @OR-14120 @P1 @defect
  Scenario: Beside a threat that will not wait, the page leads back and not on, where the fight could be lost
    Wanted: talirawe's thief and a companion, sent after a cat's bell into a boar's wallow, were led first to search for it
      with the boar standing over them, though the row said that the fight could be lost; it fell on them, and the life ended
      at move 21 (run 53048699765) | a led life, 31 December
    Spec: test/small/gold-standoff.test.ts
    In: the gold while a threat stands the company off
    Test: is on the way back, never on an act of the aim that means a fight to be lost
    Status: closed (31 Dec, standoff-1231): an act of the aim's own that means a fight which could be lost is no answer to the
      threat, so the way back leads, as from any other foe beyond the company
    When: M22-beta, Game

  @OR-14049 @P1 @defect
  Scenario: Whoever gives an aim warns any company that its fight is beyond, and once
    Wanted: a cleric with one friend beside her, and two thieves, were sent after a cat's bell into a boar's wallow with no word
      of the boar: the giver warned only one who goes alone, and warned them again with each further aim at the same foe |
      led lives, 31 December; DR-707
    Spec: test/giver-warns.test.ts
    In: whoever gives an aim whose fight is beyond the company
    Test: warns two of them too, once, and says who is to be had
    Status: closed (1 Jan, warns-0101): weighed for the company as it stands, one or several; as many as may go are told to leave
      it for now, and a company that can do it is told nothing
    When: M22-beta, Game

  @OR-14122 @P1 @defect
  Scenario: Beside one beyond the company, the page leads to nothing done to them that fails into that fight
    Wanted: the search for the cat's bell, once it calmed the boar where it came off, counted as done to the boar, and was led
      to again at "likely", though failing it was a fight that the company may well lose (run 53053294757: talirawe's thief
      lived by the roll) | a led life, 31 December
    Spec: test/small/gold-standoff.test.ts
    In: the gold while a threat stands the company off
    Test: is on no act done to one beyond the company, where failing it is a fight to be lost
    Status: closed (31 Dec, standoff-1231): the way back leads, till the company is strong enough for the fight
    When: M22-beta, Game

  Scenario: leaves the gold where the aim's step is itself an answer, and where nothing stands the company off
    Spec: test/small/gold-standoff.test.ts
    In: the gold while a threat stands the company off
    Test: leaves the gold where the aim's step is itself an answer, and where nothing stands the company off

  Scenario: leads the care, and its way out of the site is among the four
    Spec: test/small/gold-care.test.ts
    In: one of the company down, with no aim followed
    Test: leads the care, and its way out of the site is among the four

  Scenario: offers to tend whoever is down, beside whoever is hurt, and leads with it
    Spec: test/small/gold-care.test.ts
    In: the gold with one of the company down
    Test: offers to tend whoever is down, beside whoever is hurt, and leads with it

  Scenario: leads to a rest once the wounds are bound, where she comes round whatever the roll
    Spec: test/small/gold-care.test.ts
    In: the gold with one of the company down
    Test: leads to a rest once the wounds are bound, where she comes round whatever the roll

  Scenario: leads to a bed where the binding did not come off, and never to a rest that might kill her
    Spec: test/small/gold-care.test.ts
    In: the gold with one of the company down
    Test: leads to a bed where the binding did not come off, and never to a rest that might kill her

  Scenario: says the care, never that nothing bears on the aim, where no bed is known
    Spec: test/small/gold-care.test.ts
    In: the gold with one of the company down
    Test: says the care, never that nothing bears on the aim, where no bed is known

  Scenario: goes on at every act taken in gold
    Spec: test/features/world/the-town-leads-on.pin.test.ts
    In: the gold followed from the first town into every province
    Test: goes on at every act taken in gold

  @CR-01 @P1 @direction @deferred
  Scenario: A hunter's career
    Wanted: A hunter's career: royal posting → dragon venture → knighthood → royal game-warden → continuing bounties
      and honors (doc/architecture/mission-22/career-brief.md (archived: docs-prune-2026-12-28), the owner's commission
      of 17 November)
    Status: deferred (19 Nov, re-triaged)
    How: M23 candidate: careers are out of M22's scope (planning-report §5); phases 1 and 2 held
      (test/small/career-proof, test/career-world); left: forms of address, trophies with history, the Record of
      Deeds, rewards against the economy. Was: deferred (19 Nov, audit): phases 1 and 2 done and held
      (test/small/career-proof, test/career-world: the proclamation in a1's first town, one dragon a world, the warden
      in the canon's Dun Rìerdan, no claim twice); the remainder to M23, careers being out of M22's scope
      (planning-report §5): forms of address, trophies with history, the Record of Deeds page, rewards against the
      economy (CB-22's placeholders)
    When: M22

  @HP-08 @P1 @requirement
  Scenario: HP-01's acceptance walked
    Wanted: HP-01's acceptance walked: after the road scene and one circuit of the square (every place on the green,
      its talks), Notes holds nothing neither accepted nor kept, at most one principal aim, and all three jobs still
      to be found, as a played spec (stories-apart acts on the notice and the green directly); and the deliberate keep
      ruled (none today: one act keeping every job would make the glut again) (split from HP-01, 20 November)
    Status: open (20 Nov, re-read, not small)
    How: a played walk of the road scene and a circuit of Iscoed's square wants the generated golden world (minutes a
      run), not a tiny one; left for a world-lane spec
    When: M22 (first touch), lead

  @OR-1390 @P1 @requirement
  Scenario: The reference loop is not measured as a loop
    Wanted: The reference loop is not measured as a loop: no five-expedition transcript classes each command
      (decision, consequence, traversal, recovery, administration, exposition) or records what each return changed (an
      option, the world, a fact learned, a risk, a durable memory); every expedition after the first should create one
      new strategic option and one persistent change, and five trips with the same preparation and approach is the
      cheapest disconfirming result |
      doc/reviews/conflict-economy-boredom-stimulation.md (archived: docs-prune-2026-12-28) (27 November)
    Status: open (27 Nov)
    When: M22-beta, Game

  @US-09 @P1 @requirement
  Scenario: A dungeon to find and the full rendered route
    Wanted: A dungeon to find and the full rendered route; journeys A–D, and journeys 2, 5 and 6 through the page; the
      builder's descent never played by a person
    Status: open (20 Nov, tribunal)
    How: held by play, not by a spec: the barrow and the undertown found and played in cold plays 2-6
      (mission-22/cold/); the barrow told of at the inn (test/deep-barrow.test.ts:53). Open: a spec that plays from
      the first town to a dungeon found by its tellings, not placed; journeys A-D and 2, 5 and 6 through the page (a
      browser lane unrun since 8 Nov); the builder's descent played by a person (Gate 2)
    Sources: M19-155, M19-173, M19-158, BRF-92, stabilization review §10
    When: M21, playability

  @US-15 @P1 @requirement
  Scenario: The rest of PD-08
    Wanted: The rest of PD-08: heard (rumour) is not a record of its own; the page does not draw Screen.leads apart
      (the Notes list leads as knowledge); an aim's places are not typed for "on the map"; who keeps a building is not
      recorded (split from US-07, 20 November)
    Status: open (20 Nov)
    When: M22, lead

  @OA-11 @P2 @requirement
  Scenario: Review P1, provenance carried through presentation
    Wanted: Review P1, provenance carried through presentation: a promoted or marked act names its source, target and
      expected resolution, in a development view ("why is this gold?")
    Status: open · progress (19 Nov, audit)
    How: what an act advances is typed (AimAdvances, AimLeads); every semantic indicator made only of witnesses issued
      from the glance (Attest, src/presentation/attest.ts, the trust contracts). Open: the development view ("why is
      this gold?") that shows a row's witnesses; a census of them over reference worlds
    When: M21, lead

  @OR-2053 @P2 @requirement
  Scenario: changes the next departure, every one of four, and names how
    Spec: test/departures.test.ts
    In: a return to the first town
    Test: changes the next departure, every one of four, and names how
    Status: closed (21 Dec, loop-1221): the state-transition test the row asked for, over five expeditions of the
      careful player on s0 and s4, each departure read as it sets out, every return naming what of the next differs by
      kind (a way made sure, the company, a level, what was carried, the town's standing, danger, knowledge). It held on
      the world as it is (the instrument was what was missing): s0's returns 1 to 4 read route, company, capability,
      preparation, danger, knowledge; preparation, standing, danger, knowledge; capability, danger, knowledge; danger,
      knowledge; s4's company, capability, danger, knowledge; route, preparation, standing, danger, knowledge; company,
      capability, preparation, danger, knowledge; danger, knowledge. The later returns are thin, nothing in the town
      answering them: filed as OR-9342
    When: M22-beta, Instruments

  @OR-9342 @P2 @requirement
  Scenario: from deeper than the board has chalked, sets the next out to it in one act
    Spec: test/departures.test.ts
    In: a return to the first town
    Test: from deeper than the board has chalked, sets the next out to it in one act
    Status: closed (21 Dec, loop2-1221): every later return from a level with a way on down that the board has not
      chalked is met by the keeper's chalk, the level the thing that makes its room sure (passages.kyr's secured), by
      the board's one rule (notice.kyrt's charted, read over {t}_chalks: no rule more) and a level's facts
      (returndepth). s0's places made sure below at each departure 0, 2, 2, 2, 2 before, 0, 2, 3, 3, 4 after; s4's 0, 0,
      1, 1, 1. No line more told (the repetition census held); the reads census, test/worth-saving-for (the old hand at
      200, the Second Wind as Orsino's: OR-9341 held back) and fresh-seeds held. The kept trace wren-tower- climbed re-
      pinned: four facts more move the world's key; it comes where it came
    When: M22-beta, Game

  @OR-2131 @P2 @direction
  Scenario: Nothing is gold until the player takes the aim up
    Wanted: Nothing is gold until the player takes the aim up: the first frame of every life draws the aim to take up
      as a plain row ("The brothers want the old writing", "Your sister went into the fallen stones", "50 coin by
      market day"), and a player who never presses it sees no gold anywhere, however far the gold would lead once it
      is pressed (OR-2130 counts that press as the first act). The owner's ruling of 12 November (E153, held by
      test/gold-follow and test/small/first-goal-unfollowed) is that nothing is followed for the player; its likeliest
      cost is the wandering of 28 November. Ways open, each a reversal or a reading of that ruling: draw the aim to
      take up in gold (it begins the undertaking; grounded as memory, "an aim you hold"); follow the life's own errand
      at the start, the player's to let go of; or fold the aim into its first step's act wherever the step is a way
      here (OR-466 does it only where the act is said in the aim's words) | the walk of every origin for OR-2130, 28
      November
    Status: open (28 Nov)
    How: the owner's call, a direction-level choice: which, if any; then the first frame of each origin has a gold
      row, held by the pin World › Gold to the deep with no take-up counted
    When: M22-beta, Game

  @OR-650 @P2 @requirement
  Scenario: A shut place with nothing found leads nowhere in its site
    Wanted: A shut place with nothing found leads nowhere in its site: at Porthalen Hall's press-door (iscoed, a mage,
      the reeve's receipt held), the door locked and nothing in the company to open it, the need says it wants the old
      press key, lockwork or a crowbar, and the cook who knows where the key hangs is never named, because the company
      has not yet been in her kitchen (Shut.found: never anywhere not yet been, AR-21); the Hall's rooms not yet
      looked into are not led either, and the gold-follower wandered off to Redkeep and Deepwater for forty acts. It
      had come to the kitchen only by the dead man's tablet, read off the bar before OR-370. Wanted: with the aim's
      place shut and nothing found, the site's rooms not yet been to are the frontier the page names, for every client
      (test/press-key now looks into the kitchen first) | the red-spec work, 25 Nov
    Status: open (25 Nov)
    When: M22-beta, Game

  @OR-6204 @P2 @requirement
  Scenario: Promises with terms, and a way to decline or defer one
    Wanted: Promises with terms, and a way to decline or defer one: no such act is in data/rules | split from US-04
      (register-1201, 1 Dec); its sources: E58, R4-E top2, BRF-99
    Status: open (1 Dec, register-1201, split from US-04): as US-04 said it (19 Nov, audit)
    When: M21, playability

  @OR-6163 @P2 @direction
  Scenario: A followed aim's row, ignored for a long run, says how the errand stands
    Wanted: A followed aim's row, ignored for a long run, says how the errand stands, so that the repeat carries news:
      the gold stays continuous to its destination by contract (LedUnchosen.aims), so the way toward the followed aim
      stays in the four however long it is passed over ("To the landing at Oakhythe" from every place in the reference
      town, thirteen turns to the s0 wanderer); after such a run its row (or the line beside it) tells something true
      and new of the errand (how far, what has changed, who asks after it), written to the world, never the same words
      again | cards-1201, 1 December (the repetition census's unchosen measure, which no longer counts the gold)
    Status: open (1 Dec)
    When: M22-beta, Game

  Scenario: leads out of a dead end, and from a room whose every way has been along, on toward a room not yet been to
    Spec: test/small/gold-site-rest.test.ts
    In: gold on through a site's rooms been to
    Test: leads out of a dead end, and from a room whose every way has been along, on toward a room not yet been to

  Scenario: leads one alone back to the help by gold where nothing more of the deep is open to her
    Spec: test/features/world/gold-to-help.pin.test.ts
    In: World › Gold to the help
    Test: leads one alone back to the help by gold where nothing more of the deep is open to her

  Scenario: leads the close look at the carved wall on the way to the choir, never the risk
    Spec: test/features/world/gold-to-help.pin.test.ts
    In: World › Gold past the snare
    Test: leads the close look at the carved wall on the way to the choir, never the risk

  Scenario: claims no seasoning nor want of a healer the world does not bear out, back at the shrine (OR-10190, OR-10191)
    Spec: test/features/world/gold-to-help.pin.test.ts
    In: World › The banner said true, back at the shrine
    Test: claims no seasoning nor want of a healer the world does not bear out, back at the shrine

  Scenario: leads in gold from the widow's word to the raiders' hold, the help hired or not (OR-8002)
    Spec: test/bounty-lead.test.ts
    In: the widow's price on iscoed
    Test: leads in gold from her word to the raiders' hold, the help hired or not
    Sources: OR-8002 (cold play impatient-presser-1, 7 Dec, iscoed at 390): the bounty's aim named no place, so nothing
      was gold and nothing said; it goes toward the raiders' hold now, the loft's map gold while it lies across the
      country

  Scenario: is followed, the gold on its way, and the aim it was taken over is followed again once it is done (OR-7985)
    Spec: test/small/gold-follows-the-job.test.ts
    In: a job taken up
    Test: is followed, the gold on its way, and the aim it was taken over is followed again once it is done
    Sources: OR-7985 (cold play gold-follower-1, 7 Dec: the rats job from Holgar "another aim", the gold back to the
      salt-house); since OR-12955, once the player follows it, never for the asking

  Scenario: can be set aside for any aim held, by the Follow rows of the company's menu (OR-7985)
    Spec: test/small/gold-follows-the-job.test.ts
    In: a job taken up
    Test: can be set aside for any aim held, by the Follow rows of the company's menu
    Sources: OR-7985 (the character page had drawn only "Following Earn your living (not now)")

  Scenario: leads to a bed, weary, never to the store, and says it waits until the company has slept (OR-7986)
    Spec: test/small/gold-waits-weary.test.ts
    In: an aim whose every act is refused now
    Test: leads to a bed, weary, never to the store, and says it waits until the company has slept
    Sources: OR-7986, OR-7537 (cold play gold-follower-1, 7 Dec: WEARY, the gold to Holgar's salt-house four times)

  Scenario: leads to where an opening is waited for, sits it out, and goes on in by the way it opens (OR-10561)
    Spec: test/small/gold-waits-opening.test.ts
    In: an aim whose place opens only at its hour
    Test: leads to where the opening is waited for, sits it out, and goes on in by the way it opens
    Sources: OR-10561 (at Sixways, the Lull shut, the gold had gone from the inn to the stone and back)

  Scenario: is said as resolving to ask, with its note, and told as an aim taken up (OR-8003)
    Spec: test/small/aim-row-resolve.test.ts
    In: the row that takes up an aim worded as a question
    Test: is said as resolving to ask, with its note, and told as an aim taken up
    Sources: OR-8003 (cold play impatient-presser-1, 7 Dec: "Ask Owain how many head came down" only took up the aim);
      OR-11109 (the owner's play, 28 December: "make _what_ your aim?")

  Scenario: is said by taking it up where the aim says how things stand, its words beside it (OR-8003)
    Spec: test/small/aim-row-resolve.test.ts
    In: the row that takes up an aim worded as a question
    Test: is said by taking it up where the aim says how things stand, its words beside it
    Sources: OR-8003

  @OR-8140 @P2 @requirement
  Scenario: The followed aim on the resting scene
    Wanted: One quiet line under the place's name names the followed aim and its progress ("Earn your living · 2 of 20", OR-8040's
      count), so the player always knows what they mean to do, with or without the gold | the lead's proposal, taken by the owner, 9 December (asks/2026-12-09-low-hanging.md (archived: docs-decisions-2026-12-28))
    Spec: test/small/aim-short.test.ts
    In: the aim followed, at rest
    Test: is said by its title, with its parts done counted
    Status: closed (8 Dec, befe9c796; closed 17 Dec in the lead's review of the sprint's backlog): the followed aim kept in
      view on the resting scene beside the purse, its title and its parts done counted (AimSaid.resting)

  Scenario: lights what it carries in the dark under the church, and goes on into the barrow, never back up
    Spec: test/features/world/gold-to-the-deep.pin.test.ts
    In: World › Gold to the deep
    Test: lights what it carries in the dark under the church, and goes on into the barrow, never back up

  Scenario: leads the Spectrum's walk to the stair under the fallen stones, and to a fight below it
    Spec: test/features/world/gold-to-the-deep.pin.test.ts
    In: World › Gold to the deep
    Test: leads the Spectrum's walk to the stair under the fallen stones, and to a fight below it

  Scenario: goes on into what the sister's cloak-pin tells of, once it is found, and says that the aim is met
    Spec: test/features/world/gold-past-the-errand.pin.test.ts
    In: World › Gold past the errand
    Test: goes on into what the sister's cloak-pin tells of, once it is found, and says that the aim is met

  Scenario: is said to be met alone where it opened none, and no other is followed for the player
    Spec: test/small/aim-met-said.test.ts
    In: an aim met
    Test: is said to be met alone where it opened none, and no other is followed for the player

  Scenario: An aim to find something out, or to meet someone, is said to be met where it led, and lapses where the same is learned elsewhere
    Spec: test/small/aim-met-said.test.ts
    In: an aim met
    Test: is said to be met by what is found out where it led, and lapses where the same is learned elsewhere
    Sources: OR-11508

  Scenario: claims no seasoning nor want of a healer the world does not bear out, back at the shrine
    Spec: test/features/world/gold-to-help.pin.test.ts
    In: World › The banner said true, back at the shrine
    Test: claims no seasoning nor want of a healer the world does not bear out, back at the shrine

  Scenario: marks Look by what it opens, not by the gold row the four already draw
    Spec: test/features/world/gold-to-help.pin.test.ts
    Test: marks Look by what it opens, not by the gold row the four already draw

  @OR-11150 @P1 @defect
  Scenario: With nothing to see by, the gold goes out toward a light, and no row leads back into the dark
    Spec: test/small/dark-ahead.test.ts
    In: the way into the dark, with nothing to see by
    Test: leads out toward the town from the mouth of the dark
    Status: closed (28 Dec): a led life's candle burned out in the old workings (talirawe, a warrior): the gold went out to
      their mouth and stopped, and the page led on "toward the air shaft", in and out of the dark five times over

  @OR-10378 @P1 @defect
  Scenario: An aim that cannot lead says why it cannot, and says only what is true
    Wanted: Where the followed aim leads nowhere now, the page says the reason its stand gives (shut until an hour,
      beyond the company as it is, barred and by whom, wanting what it has not got, sleep first) and leads to what would
      meet it; "what it waits on is still to be found" only where nothing the company knows bears on it. Never a lead
      gold on one side of a door that the other side denies. Then the page has no turn to fill with doors, and does not
      lead round | the trust floor, 28 December
    How: masked by the walks' own player, which bought the first of the shelf over and over (eight torches, six candles
      and six flasks of oil on talirawe), each purchase counted as something having happened. Made to leave such a
      keeper by the way out (test/support/honest-player), it shows two causes over test/gold-rounds and
      test/gold-rounds-b, on s0. Lives 5 and 8, standing__living ("hire on at the store"): gold to the store from the
      green, and in the store, in the evening, "Nothing here bears on your aim now: what it waits on is still to be
      found". Life 13, region__s1_job1_aim (the beetles in the back-stone, down a stair the company knows): the same
      line at every place above ground, and the page leads by doors alone for nineteen turns. A rule that never leads to
      a place twice was tried and dropped: it hid both
    Spec: test/small/aim-reasons.test.ts
    In: the gold's contract, of reasons
    Test: is broken by the generic line where the aim names a place, and by gold into a place that denies the aim
    Status: closed (28 Dec): test/small/aim-reasons, a class to a describe; test/gold-rounds and -b hold the contract
    Evidence: scripts/aim-census.ts, the twenty lives and iscoed, talirawe and a1, eighty moves each by the page's
      leads: 1706 turns, 514 at a frontier, 351 saying the generic line, before; 1716, 277 and 2 after, the two
      an aim that names no place (the dragon beyond the march).
      Life 13's stair was not known at all: the work was taken in a room of the barrow by one who had never been under
      the stones, no known way came to it, and nothing said so (209 of the 351, in five of the twenty); it is led to now
      a step at a time, as it was told of (AimLeading.told, KnownWays.told). The rest: the heir's debt, which only its
      day ends (47: said, with the coin it wants), a site's rest held by dwellers beyond the company (39), the prince's
      deed below the town, read as here (30: led to), work shut to hands after dark, the house's wood to be split all
      the while (22: led there, else to a bed till the light), someone never met (2).
    When: M22-beta r5, trust floor

  Scenario: A journey's later legs are not counted as decisions the player made (OR-10390)
    Spec: test/small/record-read-midway.test.ts
    In: a journey's legs in the record
    Test: are marked after the first, by a session's own journey, and are not written

  @OR-10392 @P2 @requirement
  Scenario: An heir who holds what is owed is not told only to wait
    Wanted: With the debt's hundred coin in hand and the day not come, the page says it is held ready and leads to what
      else the life has, not to waiting (89 turns over the twenty lives of scripts/aim-census.ts) | OR-10378's census
    Status: open (28 Dec)
    When: M22-beta r5, Game

  @OR-10393 @P2 @requirement
  Scenario: An aim that wants a map the company cannot pay for leads to earning it
    Wanted: The price is said and nothing leads to the coin (25 turns): the board's work, a sale, the store's hire |
      OR-10378's census
    Status: open (28 Dec)
    When: M22-beta r5, Game

  @OR-10394 @P2 @defect
  Scenario: The menu offers no journey out of the hex with the map shut
    Wanted: "Set out for Gatesend" was offered across the hex on the one-menu census's walk as a version of OR-10378's
      branch sent it (DR-033: ways to another hex only on the map); the walk no longer goes there, so no spec holds it |
      the builder of OR-10378, 28 December, not reproduced since
    Spec: test/small/beyond-the-hex.test.ts
    In: a way beyond the hex, the map had
    Test: is never led by the scene with no aim of it: the causeway west is the map's
    Status: closed (26 Dec, batch-triage): the contract is held in a fragment, not on the walk that first showed it: with
      the map shut no row of the four sets out across the hex, and an aim beyond it leads in gold to the map
    When: M22-beta r5, Game

  Scenario: is never a room that would only bring about what is done already
    Spec: test/small/aim-lead.test.ts
    In: the aim followed and its next step
    Test: is never a room that would only bring about what is done already

  @OR-13179 @P1 @defect
  Scenario: At the door of a wood or a ruin, the gold goes to whoever the aim is toward
    Wanted: An aim to ask somebody for something, who is known to be in a house beside the green, leads to that house from
      the green. In the village it had led into the woods, since old stones may be seen there and to know of them ends
      the aim, and at the wood's edge back to the house. Acceptance: outside a site, what the site could teach is no step
      while whoever the aim is toward is known to be elsewhere
    Spec: test/small/aim-lead.test.ts
    In: the aim followed and its next step
    Test: is whoever it is toward, where the company was told they are, and no wood beside the way that could teach as much
    Status: closed (28 Dec, village-hired): two of the site's eight reading lives had gone up to the woods and back on the
      way to the healer they had resolved to ask. Their work has been the church's since, so the fragment holds it
    When: M22-beta, Game

  @OR-11001 @P1 @defect
  Scenario: The one way home past a band the company could not beat is led still, and says who is there
    Wanted: A hurt company deep in a site, whose only way home, or to a light, passes a band it reckons could end the
      one who plays, was led nowhere, or in among them without a word: a monk of two hit points on s0 back down
      through every room he had done, and at move 86 nowhere (the long gallery's dwellers between him and the stair);
      a warrior of talirawe, her light gone, in gold in among the goblins of the adit. Acceptance: a clear way round
      leads where there is one; else that way leads, plain and never gold, its row marked with who is known to be
      there and the need naming them, after what would better the going where it can be done; never a round of the
      rooms already done, never nothing | CI run 51495243509 and the gold on talirawe, 28 December
    Spec: test/small/way-past-a-band.test.ts
    In: the one way home past a band the company met there
    Test: is led still, plain, its row marked with who is there, and the need names it
    When: M22-beta r5, trust floor

  @OR-12895 @P1 @defect
  Scenario: The way to a bed goes round a snare from one room, and back to it from the next
    Wanted: Hurt in the old halls, a cleric's company was led from the long gallery to the hall of the bones, "toward a
      bed", the quick way to the stair, and in the hall, where a glyph lies on that way, back to the gallery: to and fro
      for as long as they pressed, a clear way going straight from the gallery to the stair | CI run 52200278030,
      test/gold-rounds-c (tazegoze, a cleric of the map, moves 147 to 159), 27 December
    Spec: test/small/home-round-a-snare.test.ts
    In: the way to a bed, a snare on the quick way
    Test: goes the other way from two rooms off, as it does from beside it
    Status: closed (27 Dec, cold13-asks-1227): where the way home goes, further on, over a snare the company knows, the
      way round it is taken from every room (Homeward.way)
    When: M22-beta, Game

  @OR-11109 @P2
  Scenario: is said by the aim it takes up, once it is taken up (OR-11109)
    Spec: test/small/aim-row-resolve.test.ts
    In: the row that takes up an aim worded as a question
    Test: is said as resolving to ask, with its note, and told as an aim taken up
    Sources: OR-11109 (the owner's play, 28 December: "The narration just says "You make it your aim" for something but --
      make _what_ your aim?")
    Status: closed (28 Dec)

  @OR-11131 @P2
  Scenario: links "your aim" in the telling to the aside, at the aim (OR-11131)
    Spec: test/small/aim-row-resolve.test.ts
    In: the row that takes up an aim worded as a question
    Test: links "your aim" in the telling to the aside, at the aim
    Sources: OR-11131 (the owner's play, 28 December: "maybe … it could deep-link the text 'your aim' into the aside")
    Status: closed (28 Dec)

  Scenario: The gold over walked ground is one walk about the town as far as it goes, by the name of where it goes, and then the next way on
    Spec: test/small/gold-strides.test.ts
    In: the gold over walked ground
    Test: is one walk about the town as far as it goes, by the name of where it goes, and then the next way on

  Scenario: The gold goes no further than the company has been
    Spec: test/small/gold-strides.test.ts
    In: the gold over walked ground
    Test: goes no further than the company has been

  Scenario: The gold goes a step at a time where a band has come on to the way since, that the company knows nothing of
    Spec: test/small/gold-strides.test.ts
    In: the gold over walked ground
    Test: goes a step at a time where a band has come on to the way since, that the company knows nothing of

  Scenario: An aim that has come to a stop is not led back to where it stopped, and says so
    Spec: test/small/gold-stops.test.ts
    In: an aim that has come to a stop
    Test: is not led back to where it stopped, and says so

  Scenario: An aim that has come to a stop is led again once something of what it waits on has changed
    Spec: test/small/gold-stops.test.ts
    In: an aim that has come to a stop
    Test: is led again once something of what it waits on has changed, and for nothing else done

  Scenario: An aim that has come to a stop is led back to less soon each time it comes to the same stop there
    Spec: test/small/gold-stops.test.ts
    In: an aim that has come to a stop
    Test: is led back to less soon each time it comes to the same stop there

  Scenario: An aim that has come to a stop is not led back to after another aim was taken up there
    Spec: test/small/gold-stops.test.ts
    In: an aim that has come to a stop
    Test: is not led back to after another aim was taken up there

  Scenario: Where the aim stopped is not led back to for a place in it that no known way comes to, by a walk or a journey
    Spec: test/small/gold-stops.test.ts
    In: an aim that has come to a stop
    Test: is not led back to for a place in it that no known way comes to, by a walk or a journey

  Scenario: An aim to hand a thing over leads to where the thing is said to lie, and back with it in hand
    Spec: test/small/gold-fetched.test.ts
    In: an aim toward someone who is to be handed a thing
    Test: leads to where the thing is said to lie, and back with it in hand

  Scenario: An aim to hand a thing over leads to whoever it is toward where nothing told says where the thing lies
    Spec: test/small/gold-fetched.test.ts
    In: an aim toward someone who is to be handed a thing
    Test: leads to whoever it is toward where nothing told says where it lies

  Scenario: Someone to be taken home is led to be asked along first, and then home, never told to go their own way
    Spec: test/small/gold-escort.test.ts
    In: someone to be taken home
    Test: is led to be asked along first, and then home, never told to go their own way

  Scenario: With no aim, out in the country, the page leads on to what has not been seen, and then toward the town
    Spec: test/small/gold-homeward.test.ts
    In: with no aim, out in the country
    Test: leads on to what has not been seen, and then toward the town

  Scenario: An aim that waits, waits a road away too: the page leads home, never back to its door
    Spec: test/small/gold-homeward.test.ts
    In: an aim that waits
    Test: waits a road away too: the page leads home, never back to its door

  Scenario: What the company did for its aim and the world has undone is led to once more
    Spec: test/small/gold-undone.test.ts
    In: an act whose own work the world has undone
    Test: is the aim's step once more, and no third time

  Scenario: With nothing further on and its aim beyond the company, the page leads home to look for hands or seasoning
    Spec: test/gold-meanwhile.test.ts
    In: an aim beyond the company as it stands
    Test: leads home to the town, where hands and work are to be looked for, and nowhere from the town
    Sources: OR-11106; DR-423

  Scenario: Someone who would come along is past a hill deadly by night: a camp is led to, and the page says still who and where
    Spec: test/small/gold-meanwhile-night.test.ts
    In: someone to ask along, past a hill that is deadly by night
    Test: is led to by day, and by night a camp is, the page still saying who and where
    Sources: OR-11792

  Scenario: While its aim waits on the hour or a day, the page shows a way never taken after what is here
    Spec: test/small/aim-waits-by-story-days.test.ts
    In: an aim that waits for a day its story counts
    Test: shows one way never taken after what is here, and none once all are been along
    Sources: OR-11106; DR-423

  Scenario: While its aim is beyond the company, the page leads to another aim it holds that has a step to take
    Spec: test/gold-meanwhile.test.ts
    In: an aim beyond the company as it stands
    Test: leads to another aim held that has a step to take now, first of the four, and says so
    Sources: OR-11106; DR-423

  Scenario: Other work for a company that waits is of this country before any that leads out of it
    Spec: test/gold-meanwhile.test.ts
    In: an aim beyond the company as it stands
    Test: leads to work in this country before work that leads out of it, whichever was held first
    Sources: OR-11544

  Scenario: An aim that waits on hands leads to someone the company was told is looking for work, before any other work
    Spec: test/gold-meanwhile.test.ts
    In: an aim beyond the company as it stands
    Test: leads to someone it was only told would come, before other work, and says who and where
    Sources: OR-11544

  Scenario: Somebody who has left the place where the company knew them to be is named on no page, and whoever is there is asked who would come
    Spec: test/small/told-and-gone.test.ts
    In: somebody told of who is not where they were said to be
    Test: is not named, and whoever is there is asked who would come
    Sources: OR-14161; OR-12948; DR-510

  Scenario: A journey stopped short is gone on with after what the aim asks first where the company stands, which alone is gold
    Spec: test/village-crypt.test.ts
    In: the crypt under the village's church
    Test: is gone on to, a journey stopped short of it, after what the aim asks first: somebody at hand, a light lit
    Sources: OR-12949; DR-510

  Scenario: The way to the hands an aim waits on is led from each room on the way out to them
    Spec: test/small/gold-stops.test.ts
    In: an aim that has come to a stop
    Test: leads on to the hands that would do there, from each room on the way
    Sources: OR-11544

  Scenario: An aim that waits, its hands hired or none to ask, leads to each room of its own site not yet seen, before other work
    Spec: test/gold-meanwhile.test.ts
    In: an aim beyond the company as it stands
    Test: leads to each room of its site known of and not yet seen, before other work, and to none again
    Sources: OR-11621; DR-423

  Scenario: No room of the site is led to past what is beyond the company, nor any before whoever would come along
    Spec: test/gold-meanwhile.test.ts
    In: an aim beyond the company as it stands
    Test: leads to no room past what is beyond the company, and to whoever would come before any
    Sources: OR-11621; DR-423

  Scenario: A snare on the way to a room of the site not yet seen is seen to safely, and the room led to after
    Spec: test/gold-meanwhile.test.ts
    In: an aim beyond the company as it stands
    Test: leads to what is safely done at a snare on the way to such a room, and then into it
    Sources: OR-11676; DR-423

  Scenario: Of the other work a waiting company holds, the nearest to the aim that waits is led to first
    Spec: test/gold-meanwhile.test.ts
    In: an aim beyond the company as it stands
    Test: leads to the other work that lies nearest the aim that waits, before any further off
    Sources: OR-11676; DR-423

  Scenario: While an aim waits, a band that lets the company be shuts nothing of its site behind it
    Spec: test/gold-meanwhile.test.ts
    In: an aim beyond the company as it stands
    Test: leads on past a band that lets the company be, and not past the same band where it does not
    Sources: OR-11676; DR-423

  Scenario: What answers the danger here comes before a step that risks the same fight
    Spec: test/small/keeper-roused-by-delay.test.ts
    In: an act that outlasts a keeper's patience
    Test: comes after the way back, and after what would send them off
    Sources: OR-11709; OR-14120

  Scenario: The gold leads back in to none of a site past what could end the company, the pages looked at or not
    Spec: test/small/gold-site-rest.test.ts
    In: gold on through a site's rooms been to
    Test: leads back in to none of it past what could end the company, the pages on the way looked at or not
    Sources: OR-11714

  Scenario: With a level earned, the room before a stop leads home to a bed as the stop does
    Spec: test/small/gold-rests-grown.test.ts
    In: a level earned and not yet taken
    Test: is led home from a room whose way comes to such a stop too, and not on in for more of the site
    Sources: OR-11676; OR-11106

  Scenario: With a level earned, a room two short of a stop leads home to a bed, and not on to the stop and back
    Spec: test/small/gold-rests-grown.test.ts
    In: a level earned and not yet taken
    Test: is led home from a room it would go back through to such a stop, and not on to it and straight back
    Sources: OR-12922

  Scenario: Before a way into what is beyond the company, the gold leads back to the rooms of the site not yet seen
    Spec: test/small/gold-site-rest.test.ts
    In: gold on through a site's rooms been to
    Test: leads back to the rest of the site from before what is beyond the company, to a room further in than any it knows
    Sources: OR-11621

  Scenario: Every other room seen, the gold leads to a band that holds the way on and that the company should beat
    Spec: test/small/gold-site-rest.test.ts
    In: gold on through a site's rooms been to
    Test: leads, the rest seen, to a band that holds the way on and that the company should beat, and to no other
    Sources: OR-11622; DR-424

  Scenario: An aim set aside because it waited is taken up again first once someone has come along, by the player's own press
    Spec: test/aim-again.test.ts
    In: an aim set aside because it waited
    Test: is taken up again first once someone has come along, by the player's own press, and the page says why
    Sources: OR-11543

  @OR-13409 @P1 @requirement
  Scenario: An aim whose way on is held by more than the company can take waits, and other work leads
    Wanted: Told at the king's door that the hall was more than they could take, s0's warrior was led home and down to it
      again three times over, for a friend who made no odds and for a night slept, with the way to the Lull told him at
      his eleventh move. A door no more open than it was is led to no more, until something has changed that bears on it.
    Spec: test/barred-aim-waits.test.ts
    In: an aim whose way on is more than the company can take
    Test: waits, whatever else is done, and other work leads
    Status: closed (28 Dec, barred-waits): asked of the company as it is, so that somebody who makes the odds opens it
      again. At home, other work comes before the rooms still unseen; none followed, before that aim, the life's own or no
    When: M22-beta, Game

  Scenario: An aim that could be tried again, passed over for a job, is not led to before the job is done (OR-11789)
    Spec: test/aim-again.test.ts
    In: an aim set aside because it waited
    Test: is offered first no more once another is taken up in its place, and is gone back to when that is done
    Sources: OR-11789

  Scenario: An aim that could be tried again is not led to before a job asked for in its place (OR-11789)
    Spec: test/aim-again.test.ts
    In: an aim set aside because it waited
    Test: is offered first no more once a job is asked for in its place
    Sources: OR-11789

  Scenario: An aim set aside because it waited is kept while it has no step, and taken up when it has one
    Spec: test/aim-again.test.ts
    In: an aim set aside because it waited
    Test: is not gone back to while it waits, when the one taken up meanwhile is done, and is kept for when it does not
    Sources: OR-11543

  Scenario: An aim done where the company stands waits on no band beside it there
    Spec: test/small/keeper-in-no-site.test.ts
    In: an aim done in the room the company stands in
    Test: waits on no band beside it there
    Sources: OR-11541

  Scenario: A bar named is said again as the bar from the next place, and led back to once something has changed of it, not before
    Spec: test/small/bar-said-again.test.ts
    In: a bar on the aim's way
    Test: is said again from the green as the gap in the bridge, and is led back to once it is mended, not before
    Sources: OR-11542

  Scenario: A flooded way under a site is said again up the stair and at the door, and led back to once the water has run down
    Spec: test/small/bar-said-again.test.ts
    In: a bar on the aim's way
    Test: is said again up the stair and at the door as the water in the hall, and led back to once it has run down
    Sources: OR-11542

  Scenario: A bar listened at and gone from still bars the way, and is not led straight back to
    Spec: test/small/bar-said-again.test.ts
    In: a bar on the aim's way
    Test: stands when what was listened at is gone from, and is not led straight back to
    Sources: OR-11708

  Scenario: What holds the wheel that would drain the way is what the page says stops the aim, until it holds it no more
    Spec: test/small/bar-said-again.test.ts
    In: a wheel held by what is beyond the company
    Test: is said to be, from the hall, the stair and the door, and is led back to once the company can take them
    Sources: OR-11711

  Scenario: In a town, with nothing there for any aim, whoever has something to tell is led to before the pastimes
    Spec: test/small/promotion-obligations.test.ts
    In: the four, by obligation
    Test: comes to whoever has something to tell before the place's pastimes, where nothing here is for any aim
    Sources: OR-11710

  Scenario: The gold leads on to the rest of the site before a way in among what could end the company
    Spec: test/small/gold-site-rest.test.ts
    In: gold on through a site's rooms been to
    Test: leads on to the rest of the site before a way in among what could end the company

  Scenario: The gold leads on toward no room beyond the company where the one other way on is at a risk, and says so
    Spec: test/small/gold-site-rest.test.ts
    In: gold on through a site's rooms been to
    Test: leads on toward no room beyond the company where the one other way on is at a risk, and says so

  Scenario: The gold leads out of the room the aim names toward the rest of the site once, not back to it and out again
    Spec: test/small/gold-site-rest.test.ts
    In: gold on through a site's rooms been to
    Test: leads out of the room the aim names toward the rest of the site once, not back to it and out again

  Scenario: The gold leads out of a dead end the aim names, and back into it, no second time
    Spec: test/small/gold-site-rest.test.ts
    In: gold on through a site's rooms been to
    Test: leads out of a dead end the aim names, and back into it, no second time

  Scenario: The gold leads to what bars the way to the rest of the site, and to nothing else in its room
    Spec: test/small/gold-site-rest.test.ts
    In: gold on through a site's rooms been to
    Test: leads to what bars the way to the rest of the site, and to nothing else in its room

  Scenario: The gold leads to no gear standing where the company has not been, and says what holds what is left (OR-11790)
    Spec: test/small/gold-site-rest.test.ts
    In: the rest of a site held beyond the company
    Test: leads to no way worked from its other side alone, and says what holds what is left

  Scenario: A room the aim names past what holds the rest of its site is said to be so, not to have no known way (OR-11791)
    Spec: test/small/gold-site-rest.test.ts
    In: the rest of a site held beyond the company
    Test: says what holds what is left where the room the aim names is past it
    Sources: OR-11791

  Scenario: A site all seen but what lies past a band before its stair is said to want more hands, or more seasoning (OR-11794)
    Spec: test/small/gold-site-rest.test.ts
    In: the rest of a site held beyond the company
    Test: says so where a band that could end the company stands before the way to what is left
    Sources: OR-11794

  Scenario: The gold and the walk within a site go one way round a drop, and through no room held (OR-11797)
    Spec: test/small/site-walks.test.ts
    In: the way led within a site
    Test: goes through no room held by someone beyond the company who has warned it off: down the drop, or on from there
    Sources: OR-11797

  Scenario: Where no way known goes to a place told of, the one way out of here is the step (OR-11798)
    Spec: test/small/aim-reasons.test.ts
    In: an aim in a place no known way comes to
    Test: leads by the one way out of where no way known goes back
    Sources: OR-11798

  Scenario: What is left of a site past a fight that could fell the one who plays, the hurt rest first and come back whole
    Spec: test/small/gold-rests-hurt.test.ts
    In: the gold hurt, what is left of a site past a fight that could fell the one who plays
    Test: leads to a rest first under half, out of the site and not back in, and says why; not for less, below

  Scenario: One hurt so, where a bed is let, is led to it by day, and not out to the site again
    Spec: test/small/gold-rests-hurt.test.ts
    In: the gold hurt, what is left of a site past a fight that could fell the one who plays
    Test: leads to the bed where she stands, and once whole on again

  Scenario: The gold leads to a bed first for a friend one blow from falling, and names them
    Spec: test/small/gold-rests-hurt.test.ts
    In: the gold at low health, the way on into somewhere not yet been
    Test: leads to a bed first for a friend one blow from falling, and names them; not for one with a wound

  @OR-11156 @P2 @requirement
  Scenario: Someone who would go along is asked before a site known to be more than one alone can take
    Wanted: One alone is led in past whoever stands at a site's door and would go along, and finds out inside that they need them. Asked always, before any site not yet walked, it cost more lives than it helped: s4's hero mage went in with one friend and fell at 57, where alone and with care they reach Wrayford; the mage's first hour fell at 25 to the bone hounds with Hob along. Wanted: the asking comes first where the site is known, from what has been heard or seen of it, to be more than one alone can take, and the page says from what
    Status: open (24 Dec): tried as a rule and taken out (rounds-1228); acceptance: s4's and s0's lives all still enter an adventure, and the first-hour lives still stand
    When: M22-beta, Game

  @OR-11157 @P2 @requirement
  Scenario: Below, the only way out held by what is beyond the company, the gold does not go round
    Wanted: The aim is home, the one way out held by a band the company cannot take, and the page leads from room to room and back between things to look at (s4's hero mage, three in the company: the stope, the shaft head and the ore pass, 12 of 40 moves, each led toward the smith at Lakeland and back from the goblins at the drift). A stop that stands as long as its keeper does was tried: 40 moves back of 120 in place of 42, and Wrayford reached 13 acts later. Wanted: once what is here has been done, the page leads to what would change it, a rest, another way out, or the held way itself with its odds said
    Status: open (24 Dec): acceptance: of 120 moves of that life, no room led to a third time with nothing new in it
    When: M22-beta, Game

  @OR-12641 @P2 @requirement
  Scenario: What a page promised holds until it is kept, whichever part of the game keeps it
    Spec: test/promises-played.test.ts
    In: an aim, over two rooms and back
    Test: goes to its end and is carried home from there, what it becomes said as it does
    Wanted: Three promises broken in the blind outings were each made by one part of the game and broken by another, some
      presses later, where no spec looked. Acceptance: one kind of spec that plays from the promise to its keeping, in a
      fragment where a fragment will do. A bed paid for is offered at nightfall by that keeper and costs what was said.
      The weapon named at the making is the one worn, shown and struck with at the first blow. An aim followed over two
      rooms keeps its purpose, and a page come back to with nothing gained and no reason given is a failure | the owner
      passed on a review, 27 December (asks/2026-12-27-guidance-the-runtime-owns.md, DR-483)
    Status: closed (27 Dec, promises-1227): one kind of spec, in fragments of a country, plays each from the promise to its
      keeping. The bed is led to at nightfall, offered by that keeper and costs what was said. The weapon said at the making
      is the one worn, shown and struck with at the first blow. The aim keeps its purpose over two rooms and is carried
      home, and a page come back to with nothing gained and no reason given fails the spec
    When: M22-beta, Game

  @OR-12768 @P2 @defect
  Scenario: A rumour a question let fall never takes the gold off the aim being followed
    Wanted: A question asked in passing made "Bring the tuning-stone up…" the aim followed, over the one the reader was
      walking for. OR-7985 rules that a job taken up is followed, "never a rumour a question let fall"; a rumour was known
      from a job by the likeness of its id to the aim's, and this one's was like | careful-reader-v3-13, P73, 27 December
    Spec: test/small/gold-follows-the-job.test.ts
    In: a job taken up
    Test: is not a rumour told alone either, whatever its id: that is held, and offered to be followed
    Status: closed (27 Dec, cold13-1227): an aim that is held for having heard of a thing, and for nothing said or done
      besides, is a rumour whatever its id: it is told as another aim, with the row to follow it
    When: M22-beta, Game

  Scenario: A bed a keeper has promised is led to at nightfall, offered by them, and costs what was said
    Spec: test/promises-played.test.ts
    Test: is led to at nightfall, offered by them and costs what was said

  Scenario: The weapon said at the making is the one worn, shown and struck with at the first blow
    Spec: test/promises-played.test.ts
    Test: is the one said at the making, worn, shown and struck with at the first blow

  @OR-12953 @P2 @defect
  Scenario: An aim's row is never cut inside a number, nor to a sentence with another meaning
    Wanted: "Follow your aim to keep 9", of 9,000 coin, and "Follow your aim: The old stones lie" |
      careful-reader-v3-14, P33 and P80, 27 December
    Spec: test/small/aim-short.test.ts
    In: an aim as a row says it
    Test: cuts no number in two, and leaves how things stand with what it says of them
    Status: closed (27 Dec, cold14-1228): a comma or a point within a number ends no clause, and an aim that says how
      things stand is not cut at its first joint
    When: M22-beta, Game

  @OR-12954 @P2 @defect
  Scenario: An aim led on to its own next part is not said to be met, and one that waits says what for
    Wanted: "Your aim is met: now lay the dead carter to rest. Your aim waits: there is nothing to do for it yet",
      beside a panel that said where his penny goes and that it wants four of the tenth level | careful-reader-v3-14,
      P101, 27 December
    Spec: test/small/aim-met-said.test.ts
    In: an aim met
    Test: is not said to be met where what is followed now is the same undertaking's next part
    Status: closed (27 Dec, cold14-1228): the cart now says "Your aim waits. That wants four of the tenth level."
    When: M22-beta, Game

  @OR-12955 @P2 @defect
  Scenario: What the company follows is the player's to change: a job asked for is told as an aim, and followed by its row
    Wanted: Asking an innkeeper what work there was took the gold off the aim followed, and agreeing to kill a wolf
      neither did nor said that it was an aim now | careful-reader-v3-14, P58 and P79, 27 December; it takes back
      OR-7985's half that a job taken up is followed over the life's own errand
    Spec: test/small/gold-follows-the-job.test.ts
    In: a job taken up
    Test: is said to be an aim, and never followed for the asking: its row on the page follows it
    Status: closed (27 Dec, cold14-1228): "An aim to take up: Kill the hollow's wolf for Garrick Thorne." is said as
      the job is taken, and the scene has the row to resolve on it; a company that follows nothing follows it at once,
      as before
    When: M22-beta, Game

  @OR-13050 @P1 @defect
  Scenario: A way that something set going will clear is led to: its works, then the wait beside it
    Wanted: At the edge of a drowned hall, the sluice opened and the wheel going, eleven pages had no gold row, no
      reason and no way on; whether to wait, fight or go back was not said | impatient-presser-v3-9, P73 to P84, 28
      December
    Spec: test/small/way-that-clears.test.ts
    In: a way that something set going clears
    Test: leads to each of its works, the nearest first, waits beside it, and goes on in
    Status: closed (28 Dec, goldstops-1229): where a way opens by a count, the rules that run the count are read
      (WayClears): the works still idle are the step, then the wait is gold; beside a threat it says how long, and
      to fight or wait elsewhere
    When: M22-beta, Game

  @OR-13051 @P1 @defect
  Scenario: While no row is gold, every page says why
    Wanted: A reason was told on the first page it held for and dropped from the rest: 67 of 468 pages with an aim
      followed, in four led lives of a warrior, had neither the gold nor a word why | impatient-presser-v3-9, P65 to
      P84, 28 December; it takes back, for pages with no gold row alone, that a reason is told once (OR-12834)
    Spec: test/small/need-told-once.test.ts
    In: why no row is gold
    Test: is said on in its first sentence once it has been told, for as long as none is
    Status: closed (28 Dec, goldstops-1229): told whole once, then in short, what is wanted alone (NeedStood.still);
      none of the four lives' pages is so now. Counted every night over the lives held to: held.silent
      (scripts/census/held.ts, HeldNight)
    When: M22-beta, Game

  @OR-13052 @P2 @defect
  Scenario: The rooms of a site are led to in one order from wherever in it the company stands, the quiet ones first
    Wanted: The gold went by a lair before a quiet hall as near, and turned back for the hall from the lair's far
      side; from the foot of a stair it went for the room beside, by twenty minutes of pipe, and came back past the foot
      | impatient-presser-v3-9, P41 to P56, 28 December
    Spec: test/small/quiet-room-first.test.ts
    In: the rooms of a site still to be seen
    Test: are led to by the quiet ones first, before one past a fight the company should win
    Status: closed (28 Dec, goldstops-1229): a room past a fight comes after the quiet ones (SiteRest), and that order
      holds over the room beside this one, unless both are beside it and neither is the quieter
    When: M22-beta, Game

  @OR-13053 @P1 @defect
  Scenario: No way home is led that will not be set out on, nor down a drop in among what is beyond the company
    Wanted: At the head of an ore pass, a grey render come into the room behind, the gold was on a journey to the town
      that stopped before its first leg, five presses over; and then the one row led was the pass itself, down among mud
      elementals that felled all four | main's nightly of 28 December, talirawe's cleric
    Spec: test/small/way-past-a-band.test.ts
    In: two ways home, each past a band
    Test: is led down no drop in among them, where the other way is beyond them further on
    Status: closed (28 Dec, goldstops-1229): a journey whose first leg there is no coming back by is not led
      (JourneyLaid.halts), and the way out goes past what one of them could fall to before what is beyond them all; the
      cleric's life goes on to the next town

  @OR-13070 @P2 @defect
  Scenario: What lies here for the taking is had before the page leads the company on
    Wanted: With a gold way on on nearly every page, a find was the second row and never led to: s0's warrior went
      through a king's treasury past his torc, a golden idol, a ring of protection and a mantle of charisma, and over
      sixteen led lives things were taken up 59 times on the morning of 25 December and 22 that evening | OR-11772
    Spec: test/small/finds-first.test.ts
    In: what lies here for the taking
    Test: is led before the way on, and the way on, still gold, after it
    Test: is led once: gone on from, it stands second to the way on from then
    Status: closed (28 Dec, meets-1229): FindsFirst puts a find that is nobody's, had by one act at no risk, before a
      way out of the place, never beside a danger, in the dark or with somebody down
    When: M22-beta, Game

  @OR-13421 @P1 @defect
  Scenario: A find led first puts another row off the page than the one the page's own line names
    Wanted: At a haulage shaft's foot talirawe's warrior read "Your aim's way on is to the haulage way, at a risk", and a
      lump of star-iron, put before the four, had taken that row off the page
    Spec: test/small/finds-first.test.ts
    In: what lies here for the taking
    Test: puts another off the four than the row the page's own line names
    Status: closed (28 Dec, gold-reds-1228): the find takes the place of the last row that the line does not name
      (FindsFirst)
    When: M22-beta, Game

  @OR-13071 @P1 @defect
  Scenario: What takes its time is done on the way back from a band that would fell the company, not beside it
    Wanted: s0's mage, Thea down at the stair's foot, was led in gold to bind her wounds beside the forgotten wraiths,
      "more than the company can take", and talirawe's to light a candle whose own row said that it meant the haulers'
      fight; both died of it | OR-11772, main's run 52253267251
    Spec: test/back-from-a-band.test.ts
    In: one of the company down beside a band it could not beat
    Test: is led back the way they came, and the wounds bound there
    Test: is tended where they lie with nobody there, or one they would beat, or another such band behind them
    Status: closed (28 Dec, meets-1229): AimBack leads the way back first, and says why. In the same life the mage now
      has Thea carried to the shrine, hires another hand there, and is alive when it ends
    When: M22-beta, Game

  @OR-13072 @P2 @defect
  Scenario: A friend with a quarter of their hit points left is one blow from falling, as one with less is
    Wanted: A mage at one of four was led straight back down to what had felled her | OR-11772; OR-11106's rule was of
      less than a quarter
    Spec: test/small/gold-rests-hurt.test.ts
    In: the gold at low health, the way on into somewhere not yet been
    Test: counts a friend at a third, or at their last hit point, as one blow from falling
    Status: closed (28 Dec, meets-1229): a quarter or less, or the last one; a third since 30 December (OR-13730)
    When: M22-beta, Game

  @OR-13075 @P2 @defect
  Scenario: A ward on the page is raised before a fight there that somebody could fall in
    Wanted: Talirawe's mage and another, six hit points and five, were led first to bats that the row itself said could
      fell her friend, with Mage Armor the third row; both died there at the twenty-seventh move | OR-11772
    Spec: test/small/readied.test.ts
    In: a hard fight ahead
    Test: that somebody could fall in, led here, comes after a ward on the page beside it (OR-13075)
    Status: closed (28 Dec, meets-1229): the ward is the first row wherever it stands beside such a fight; taken as led,
      she wins, her friend is tended, and both are alive at sixty moves
    When: M22-beta, Game

  @OR-13073 @P2 @defect
  Scenario: Whoever dealt with what lived in a ruin has answered for it by saying so
    Wanted: Only the reply to the one thing more that is asked had ended "Take word of Palelake to Sable", so that a
      warrior and a thief of kite's were told for fifty moves that nothing at the taproom bore on their aim | OR-11772
    Spec: test/ruins-answered.test.ts
    In: the end of a ruin
    Test: is answered by that word itself, before the one thing more is replied to
    Status: closed (28 Dec, meets-1229)
    When: M22-beta, World

  @OR-13140 @P2 @defect
  Scenario: A job done leads on to the one other part of it taken on meanwhile
    Wanted: Falkor's takings fetched for him out of the toll-house at Winebridge, his rats there still to be smoked out,
      a warrior followed nothing for forty pages, the page's one row to a place two days off | the night's held lane,
      kite's warrior, 28 December
    Spec: test/small/gold-follows-the-job.test.ts
    In: a job taken up
    Test: leads on, once done, to its next step taken on meanwhile, as its author says, and to nothing where none is said
    Status: closed (28 Dec, goldstops2-1229; why-aims-1229): of the parts of a job, those that arose as another ended had
      been followed, and none held already. The herbalist's rats are written as the next step of his takings, and his
      takings of his rats (Objective … after; data/generation/works/renewal.kyrt), where a name had told it (OR-12937)
    When: M22-beta, Game

  @OR-13141 @P2 @defect
  Scenario: In a contested opening the gold goes by nothing where the company stands for one there who minds nobody at it
    Wanted: Aled let out, the gold went by the gear in the wheel cellar, for Kell beside it was reckoned beyond the
      two of them, up through the mill, into the wet pen and out again, and down to the cellar for it last, thirty
      minutes and six rooms more | main's full lane, test/features/world/the-contested-opening, 28 December
    Spec: test/small/contested-aim.test.ts
    In: the first of a contested opening's aims
    Test: leads beside someone beyond the company who minds nobody at it
    Status: closed (28 Dec, goldstops2-1229): for a company of two or more, a band that an aim does not name, that
      stands where they stand and lets them be, is no reason to go by the aim (Outmatched.outmatches); one alone is
      still led to a friend first. The order is as it was, gear before the way up
    When: M22-beta, Game

  @OR-13142 @P1 @defect
  Scenario: Where the room that comes first is behind a bar that can be worked at here, that work is the gold's step
    Wanted: At an adit's crossing the first room left was behind a barricade; the page led by the old stope beside it
      and turned back there for the head of the winze, over and over, until the mage fell | main's full lane,
      test/adventures-entered, s4's mage, 28 December; from OR-13052
    Spec: test/small/quiet-room-first.test.ts
    In: the rooms of a site still to be seen
    Test: are led to by the bar across the way to the first of them, where it can be worked at here
    Status: closed (28 Dec, goldstops2-1229): the bar is the step before the next room beside it (AimLeading.deeper);
      the same mage drags the barricade apart at her 28th move and goes on to the Delvers' hall with no turning back
    When: M22-beta, Game

  @OR-13143 @P2 @defect
  Scenario: Where the aim's way on is a row at a risk, the page says which row it is
    Wanted: At a shaft head the way over a pressure plate stood plain among the four, no row gold and no word that it
      was the aim's, and so did the way to the back-stone in a barrow | the night's held lane, talirawe's and s0's
      clerics, held.silent 2, 28 December
    Spec: test/small/risk-told.test.ts
    In: the aim's way on, where it is at a risk
    Test: is said on the page that offers it, and on every page while no row is gold
    Status: closed (28 Dec, goldstops2-1229): what the engine led by was never drawn; it is told as any stop of the
      gold is (GoldSaid.stops), "Your aim's way on is to the back-stone, at a risk."
    When: M22-beta, Game

  @OR-13144 @P1 @defect
  Scenario: A row into a room is kept from the lead by the reading of the fight there that the lead goes by
    Wanted: In the counting-room of Winebridge, the strongroom she was after behind the next door, a warrior was told
      six times that the place was still to be explored, and led out and in again until nothing was led | the night's
      held lane, kite's warrior, 28 December
    Spec: test/small/shunned-way.test.ts
    In: the aim's way on, its row kept back for the fight in there
    Test: is led at a risk, on the page, where the lead reads a fight they should win and the row's words doubt it
    Status: closed (28 Dec, goldstops2-1229): the row was kept back by the odds of all the fights reckoned, and the
      lead read by as few as settle it, which said she should win. The reckoning carries what those few say, and the
      one rule of which fights are led into reads it (LedFight.kept): where they say she should win and the words doubt
      it, the way is led to last, at a risk
    When: M22-beta, Game

  @OR-13145 @P3 @defect
  Scenario: An aim that only somebody not met yet can move on says that it does, and other work waits on the ways here
    Wanted: Promised that the seven names would be cast on the bell, a cleric was told "what it waits on is still to be
      found", and led to other work, on five pages of the same small town, the bell-founder who would cut them on a
      road out of it she had not taken | the night's held lane, s0's cleric, 28 December; as before goldstops-1229 too
    Spec: test/small/stranger-waited-for.test.ts
    In: an aim that waits on somebody not met yet
    Test: says so, and is not left for other work while a way here was never taken
    Status: closed (28 Dec, goldstops2-1229): "Your aim waits for somebody you have not met yet." where every act that
      would move it on is somebody's, and the company knows none of them (AimAside.stranger); never who
    When: M22-beta, Game

  @OR-13146 @P1 @defect
  Scenario: Toward a room known to lie further in, by no way the company knows, the gold goes into what is not yet seen
    Wanted: On the Bridge of Weights in the Numbered House, for the hall past it, the gold turned back to the near end;
      there, and in the middle again, the page said that the House was still to be explored, and nothing was gold | the
      night's held lane, kite's thief, 28 December
    Spec: test/small/room-further-in.test.ts
    In: the way on to a room known to lie further in, by no way the company knows
    Test: goes into what is not yet seen, and never back to the place the aim is told by, once been to
    Status: closed (28 Dec, goldstops2-1229): the first room not yet seen is the step there, as it is where nothing is
      known to lie within (AimLed.deeper); and a place the aim is told by is no step once it has been come to
      (AimGold.sought)
    When: M22-beta, Game

  @OR-13147 @P1 @defect
  Scenario: The way to more hands is gold past what lies here to be had
    Wanted: Sent out of a barrow for a hand to hire, a cleric came into the long passage, an offering of coins beside
      her, and was told that the barrow was still to be explored, nothing gold | the night's held lane, s0's cleric, 28
      December
    Spec: test/small/hands-from-afar.test.ts
    In: more hands wanted before a fight that whoever plays may well fall in
    Test: are led to past what lies on the way to be had
    Status: closed (28 Dec, goldstops2-1229): a find is led first by a rule of its own since OR-13070 (FindsFirst), so
      the way to the hands gives way to it no more (AimMeanwhile.hands), and stands gold beside it
    When: M22-beta, Game

  @OR-13148 @P1 @defect
  Scenario: The level the company is on is seen before a quiet room of the next
    Wanted: In the old workings under s4's beeches a commoner of four hit points was led off the first level, a room of
      it left past goblins his three should beat, to the quiet foot of a winze, and what goes about the level under it
      killed him | main's full lane, test/adventures-entered, s4, 28 December; from OR-13052
    Spec: test/small/quiet-room-first.test.ts
    In: the rooms of a site still to be seen
    Test: are led to by those of the company's own level, before a quiet one of the next
    Status: closed (28 Dec, goldstops2-1229): the order of a site's rooms goes level by level (SiteRest.read); he lives
      his hundred and twenty moves, and is in Wrayford by the hundredth
    When: M22-beta, Game

  @OR-13149 @P1 @defect
  Scenario: More hands are wanted still from along the road to them
    Wanted: Sent out of the toll-house at Winebridge for a hand to hire in Glenwatch, a warrior was told an hour along
      the road that Winebridge was an hour from there, nothing gold, and led back to it in the morning without one; and
      a thief, told there of the rats his aim waited on, set it aside for other work and was never led back to it | the
      night's held lane, kite's warrior and thief, 28 December
    Spec: test/small/hands-from-afar.test.ts
    In: more hands wanted before a fight that whoever plays may well fall in
    Test: are wanted still where the way back goes to the outside of the site alone
    Status: closed (28 Dec, goldstops2-1229): from afar the aim leads to the outside of a site, and what stopped it
      within is asked of the way on from there too (AimStops.further); and is what an aim set aside there is kept to
      have waited on (AimAgain.waited)
    When: M22-beta, Game

  @OR-13190 @P1 @defect
  Scenario: A company held in under the ground has one lead, the way out, and through unseen where one of it can
    Wanted: Mud elementals beyond them come to the foot of the winze, the only way home, a mage and his three were told
      for thirteen pages to sleep under a roof first, and led between the haulage way, the long haulage and a sealed
      stair whose keeper had turned them back, till nothing was led at all | main's full lane,
      test/adventures-entered, s4's mage, 28 December
    Spec: test/small/held-in-below.test.ts
    In: a company held in below by what is beyond it
    Test: is led through unseen where one of it moves quietly, at the odds its row says
    Status: closed (28 Dec, goldstops2-1229): what is left to see past a room they were turned back from puts off the
      way out no longer (WayPast.turned); beside those who hold it, the row that goes through unseen leads before the
      door (WayPast.unseen); and the page says who holds the way out in place of a bed that only lies past them
    When: M22-beta, Game

  @OR-13191 @P2 @defect
  Scenario: Come down from Gault's rail, the gold does not go back to his locked door for each thing done in the town
    Wanted: Sent down from the gatehouse leads, a company that would bury Wrayford's dead was told at the Bridge End that
      the door to the leads is locked; once the sheets were bought up, the Market Cross led it back there in gold, to be
      told so again | the met lives of 28 December, talirawe's thief (press 92) and cleric (87)
    Spec: test/small/gold-stops.test.ts
    In: an aim stopped by a door
    Test: is not led back to for what was done there and is led to there no more
    Status: closed (28 Dec, goldstops2-1229): what could be done at a place for the aim, asked from afar, is no act done
      there already that its own page leads no more (AimLeads.there, AimActing.stands)
    When: M22-beta, Game

  @OR-13193 @P2 @defect
  Scenario: Told all round the Bridge End that Gault's door is locked, a company is not led there once more to hear it
    Wanted: Led from the Bridge End along the bridge, and then to the burned toll-house, a company was told at each end of
      that that the door to the leads is locked; the Market Cross still led it to the Bridge End in gold, whose page then
      said so for the first time | the met lives of 28 December, talirawe's thief (press 85) and cleric (80)
    Status: open (28 Dec): a stop is kept for the place that said it, and the Bridge End had said none, its ways about
      not yet looked along; acceptance: neither life is led from the Market Cross to the Bridge End while the door is
      shut and nothing there opens it, and a gate that only its hour opens is still gone to and waited for
    When: M22-beta, Game

  @OR-13212 @P2 @defect
  Scenario: An act of the aim's that has failed twice is led again once it is worth another try
    Wanted: An act that has failed twice is never led again, and the page then says that nothing can be done here, over
      the act | aims-1229, 28 December (tried on Skelder Moor before OR-13206)
    Spec: test/small/spent-try.test.ts
    In: an act of the aim's that has failed twice
    Test: gives way to other work meanwhile, and is come back to when it is worth another try, the page saying so
    Status: closed (28 Dec, stories-1231): an act that has failed twice is led again once a night is slept or a day has
      turned, the company is larger, or its chance is better; until then the page says that it failed and what would
      make it worth another, and leads to other work, never that nothing can be done here (TriedAgain)
    When: M22-beta, Game

  @OR-13192 @P2 @defect
  Scenario: An aim that waits names nobody it could be moved on by as one to ask along who is no help to it
    Wanted: At Glenwatch's edge the page said that an aim to get past a door under the hill waits, while asking a goat,
      Bramble, to come along was read as what would move it on | kite's warrior in the held lane, 28 December, once, on
      the branch as it stood that morning, and not since
    Status: open (28 Dec): acceptance: the held lane's kite warrior, followed past the doors, reads no act on Bramble as
      the aim's (ProcessView.advancedBy)

  @OR-13180 @P1 @defect
  Scenario: A deed done is said to be done
    Wanted: s2's warrior hung the fisherman's lamp at the 63rd move and was told only that the aim was over; of the aims
      of sixteen led lives, eighty moves each, nineteen of eighty-eight ended with neither met nor lapsed said |
      scripts/census/ends.ts, 28 December
    Spec: test/small/aim-ended.test.ts
    In: an aim that denies one thing, and says no more
    Test: is met by what a rule does in answer to the act, and not by what a rule does at its hour
    Status: closed (28 Dec, untils-1229): nineteen to none, seventy-nine met and nine lapsed. AimsConcluded reads the one
      thing denied (KyrObjectives.denied), brought about by the act and not by the hour (ActBrought); aims that deny none or
      several name their end, but for six of the world's and seventeen of the adventures', which
      test/small/aims-ended-told counts
    When: M22-beta, Game

  @OR-13259 @P1 @defect
  Scenario: An aim held only while nothing threatens lapses at a barrow's door, and the game goes on
    Wanted: The village's aim to tell the priest of her bushel, held while the company is in no peril, stopped the game as
      they went in at a barrow: "within compares what is bound". What the aim stood on was asked a piece at a time, and
      a piece that only compares what the rest has found is no question by itself | test/founders-bushel, 28 December
    Spec: test/founders-bushel.test.ts
    In: the founder's bushel
    Test: is an aim of the village's, and leads nobody out of a place where something means them harm
    Status: closed (28 Dec, testimony-1229): AimsConcluded asks no such piece by itself (compares). And s0's warrior is no
      longer led up out of the barrow half seen to talk of a corn-measure
    When: M22-beta, Game

  @OR-13333 @P1 @defect
  Scenario: A light is not led to where it would burn no longer than the one that burns
    Wanted: s0's thief, no torch left in the pack, was led at the back-stone to have the cleric cast Light over each of
      the four, twice each, and again at the stair's foot: a Light of the first level lasts ten minutes, and is in its last minutes
      as soon as it is cast | the village's walks, 28 December
    Spec: test/small/light-lit-from-the-last.test.ts
    In: a light in its last minutes
    Test: goes out in no breath it is cast in, and is no reason to cast another no longer
    Status: closed (28 Dec, village-3): a light is led to before the one that burns goes out only where it would burn
      longer than that has left (AimRelit.longer, by the caster's level: Lights.burns). s0's thief is led to Light cast once
      at the back-stone, and on down
    When: M22-beta, Game

  @OR-13334 @P1 @defect
  Scenario: The way to a place above the ground is never led by a stair under it
    Wanted: with the aim at the old ride in the woods, s0's gold set out from the healer's house for the stair under the
      fallen stones, went back by the vault and the crypt to the church, and set out for the stair again, round and round |
      the repetition census on the village, 28 December
    Spec: test/small/ways-in-above.test.ts
    In: the ways into a site, for an aim at one of its places
    Test: to a place above the ground are those above it
    Status: closed (28 Dec, village-3): the places outside a site that it is entered from had held the stair that comes
      up in it. To a place above the ground, none of them is under it (AimPlaces.fronts)
    When: M22-beta, Game

  @OR-14008 @P1 @defect
  Scenario: The way to a house above the ground is never led by a stair under it
    Wanted: with Undley House the aim, s0's warrior stood on the green with the way there open, and the gold set out for the
      stair under the fallen stones; it stopped in the crypt with nothing to see by, went up to the church for a light that
      is not sold there, and down again, three times, and then led nowhere. The crypt's page kept its rows, the way up
      among them, so nobody was held there | test/adventures-entered on main, On demand run 52898507209, 30 December
    Spec: test/small/ways-in-above.test.ts
    In: the ways into a site, for an aim at one of its places
    Test: to a house above the ground are those above it
    Status: closed (30 Dec, entered-1230): OR-13334 was mended for a room above the ground alone, and a house among the
      woods is a building. Whatever stands above the ground in a site is come to from above it (AimPlaces.fronts); the same
      warrior sets out for the gates and goes in at Undley House
    When: M22-beta, Game

  @OR-13856 @P1 @defect
  Scenario: What stands here that the company could not fight is said to be so
    Wanted: s7's warrior, of the first level and alone, met two of the restless dead at the foot of the halls' stair on her
      way to the king's door. The page said that they were there and led straight back out, and that she would lose to
      them, by its own reckoning three times in four or worse, stood on their own row alone. The test's player stood its
      moment after a journey beside them, and she was killed: a life read as lost at its fourteenth move
      | test/adventures-entered on story-way-1230, On demand run 52910219139, 31 December
    Spec: test/small/every-danger-said.test.ts
    Test: says every danger here, not the first alone
    Spec: test/small/walker-warned-off.test.ts
    In: the walker who follows the page
    Test: stands none beside anything that could fall on it
    Status: closed (31 Dec, story-way-1230): of whoever is here that the company reckons grave or deadly the page says so
      among what it must know, "The restless dead are more than you can take." (ThreatBearing.beyond), whether or not it
      is led anywhere. The test's player stands no moment after a journey beside anything that could fall on it: no page
      led to that
    When: M22-beta, Game

  @OR-13855 @P1 @defect
  Scenario: A story told of at its own door is the first offered there
    Wanted: the porter at the gates of Undley House told s0's warrior of the lights, and the page's one row then was
      "Set out to look for your sister Godith", which led in at those same gates, or away to the fallen stones; to find
      out who comes to the house at night, whose door they stood at, was on no row
      | a led life read by page, 30 December (OR-14008), and the same on 9fbbbfe213
    Spec: test/small/trouble-brought-up.test.ts
    In: a trouble somebody knows of
    Test: is offered before the company's own errand in the town that told it, and after it once gone from there
    Status: closed (31 Dec, story-way-1230): an aim that rests on what somebody standing here has told the company, where a
      way from here goes straight into the place it leads to, is offered before its own errand and any other
      (Troubles.near). At the gates it is "Set out to find out who comes to Undley House at night"
    When: M22-beta, Game

  @OR-13335 @P2 @requirement
  Scenario: A Light of the first level lasts more than a room or two
    Wanted: Ten minutes a level is one watch of the world's time, and an act in the deep takes one: a company that sees by
      a first-level caster's Light has it cast again at every other room, a press each time. The spell's length in the
      deep's own time, or cast again without a press while the caster has it ready
    Status: open (28 Dec): seen on s0's thief and in test/small/light-lit-from-the-last
    When: M22-beta, Game

  @OR-13387 @P2 @defect
  Scenario: An aim taken up says that the one before it is kept
    Wanted: "You make it your aim to ask Aiden. The one before it, to bring the tuning-stone up out of the old halls
      under the beeches, is kept among your aims." The first aim had gone with no word of it, and was thought lost for
      sixty presses | the impatient presser's cold play of the live village, 28 December (v3-11, P83)
    Spec: test/small/aim-row-resolve.test.ts
    In: the row that takes up an aim worded as a question
    Test: says that the aim followed until then is kept, by its own words, and says it of none let go or never taken
    Status: closed (29 Dec, played-pages-1229): told with the taking up, where the aim before it is held still
      (HeldActs.made)
    When: M22-beta, Game

  @OR-13338 @P2 @defect
  Scenario: A spell of light is one row, whoever of the company it may be cast on
    Wanted: A caster's light is offered once in the dark, where a page had held a row for each of the company.
    Spec: test/small/light-lit-from-the-last.test.ts
    In: a light in its last minutes
    Test: is one row by a spell, whoever of the company it may be cast on
    Status: closed (28 December, village-4): a light spell is offered once in the dark by each caster, on the first of the company it may be cast on.
    When: A company of two or more stands in the dark with a caster.

  @OR-13339 @P2 @defect
  Scenario: A wait until dark is one press in a village whose folk come and go
    Wanted: Waiting until dark is one press on the green, where each neighbour come in from the fields had broken it off: three presses for one evening.
    Spec: test/small/village-hours.test.ts
    In: the hours those for hire keep
    Test: are told of as a wait goes on, and break off none but one kept watch in
    Status: closed (28 December, village-4): a wait until dark on the green goes on as neighbours come in from the fields and go, each told of; only watching is broken off.
    When: A company waits out of doors where people keep their hours.

  @OR-13380 @P2 @defect
  Scenario: The ways on never take the place of a move in a game being played
    Wanted: With a hand of cards or a riddle before the company, each of its moves is on the first page, where More ways… had put the fourth move on the next.
    Spec: test/small/place-rows-gathered.test.ts
    In: the ways of a place of more rows than two pages hold
    Test: give the four to the moves of what the company is engaged in, every one of them
    Status: closed (28 December, village-4): the moves of cards or a riddle hold the first page while the company is engaged, and the ways are not gathered into it.
    When: A company sits down to cards at a place of many ways.

  Scenario: is whoever it is toward, where the company was told they are, and no wood beside the way that could teach as much
    Spec: test/small/aim-lead.test.ts
    In: the aim followed and its next step
    Test: is whoever it is toward, where the company was told they are, and no wood beside the way that could teach as
      much

  @OR-13420 @P1 @defect
  Scenario: The first page of a life in debt comes at once
    Wanted: The first page of a life in debt comes as soon as any other's: what its aim waits for is not looked for in the company's purse, fourteen days ahead.
    Spec: test/small/aim-waits-by-story-days.test.ts
    In: an aim that waits for a day its story counts
    Test: is never looked for in the company's purse, whatever pays it by the hour
    Status: closed (28 December, suite-mends-1228): the first page of a life in debt comes in 0.2 s, where it stood twelve; what its aim waits for is looked for in nothing the company's purse holds, however many days ahead, and is asked last, where a night's level is to be taken.
    When: the page of an aim is led

  @OR-13441 @P1 @defect
  Scenario: A fight's page is no page the place led by: the aim is never said to have stopped where a fight was
    Wanted: A thing knocked over in the choir of the old halls, and a fight come of it, "Nothing at the choir bears on your aim now: what it waits on is still to be found" was said in the next room, nothing gold, with rooms of the halls still to see | impatient-presser-v3-11, P79, 28 December
    Spec: test/small/page-read-only.test.ts
    In: a reading of the page
    Test: is the page an act was chosen from, never one of the fight that came of it
    Status: closed (29 December, blind-gold-1): each page drawn in a fight, the act that began it still under way, had been remembered in place of the page the act was chosen from, and that the aim goes no further there with it. Only a page of the place is remembered (Narrator.shown). No led life could show it: they draw no page in a fight.
    When: A fight comes of an act, and the game is played on the page.

  @OR-13442 @P1 @defect
  Scenario: Where a room beside this one is gone by for the fight in it, the page says so
    Wanted: The humming in the stone was "louder toward the tuning-room, the way to the singing door", and the gold went to the singing-school, back, and to the cantors' rooms, with no word in the choir of why the tuning-room was not the way | impatient-presser-v3-11, P65 to P78, 28 December
    Spec: test/small/quiet-room-first.test.ts
    In: the rooms of a site still to be seen
    Test: are led to with the reason said, where one beside this holds a fight the company could fall in
    Status: closed (29 December, blind-gold-1): "In the tuning-room is a fight you could fall in. Not yet seen: the singing-school." It had been said only where the gold turned back (SiteRest.turned); it is said where the gold goes on by such a room too (SiteRest.passed).
    When: The gold goes on into one room of a site beside another that is feared.

  @OR-13415 @P2 @defect
  Scenario: The ways out of a place stand behind one row, never two
    Wanted: On the village's green at phone size, "More ways…" stood over "Ways and time ›": the gate and the smithy were
      behind the first, and the road out was on the page the second turns to | the village looked at, 28 December
    Spec: test/small/place-rows-gathered.test.ts
    In: the ways of a place of more rows than two pages hold
    Test: are every one of them behind that row or before it, and none on the page after
    Status: closed (28 Dec, ways-row-1228): More ways… has every way that its page does not lead with, where the three
      pages it asks on hold them, as they do a village's green's six; else as few as bring the place to two pages

  @OR-13417 @P2 @defect
  Scenario: Whoever keeps a house in a town is known to be found at it
    Wanted: Deep in the barrow, with word of a sister to ask of Finnan, the page said "Nobody has told you where Finnan
      is", in a village whose green has the row "To Finnan's house" | s0's commoner led, step 153, 28 December
    Spec: test/a-keeper-out.test.ts
    In: somebody an aim is toward, not where the company has seen them
    Test: is looked for at the house they keep, by its sign, never met
    Status: closed (28 Dec, few-topics-1228): whoever lets a bed or sells wares under a roof is looked for there once
      the company knows a way to the door, met or not; anybody else it has seen to be gone was last seen somewhere, and that
      is said
    When: M22-beta, Game

  @OR-13448 @P2 @defect
  Scenario: Hands wanted for a place come out of are asked one after another in the town, before the company sets out again
    Wanted: Kite's thief went home from Palelake's pillared hall for Sarra Godsell on the market-place, back to the
      hounds, and home again for Caradoc, who had been in the taproom the first time: 43 of her hundred moves went back
      the way she came | the met reading of sixteen led lives, 29 December
    Spec: test/hands-asked-together.test.ts
    In: more hands wanted for a place come out of
    Test: are asked one after another in the town, before the company sets out again
    Status: closed (29 Dec, turned-back-1): while what is left of a place lies past a fight that one of the company
      could fall in, whoever would come for the coin it has and is in the same town is led to, one person at a time
      (HandsSought.more). One who asks more than the purse is never led to
    When: M22-beta, Game

  @OR-13449 @P2 @defect
  Scenario: Ground the company knows under a town is gone over in one walk, home and down again
    Wanted: Of 477 moves that sixteen led lives made back over their own ground, 345 were rooms gone straight through, a
      press each: the church's crypt, the bone-house, the vault and the stair, down and up again every time | the met
      reading of 29 December
    Spec: test/known-ground.test.ts
    In: ground the company knows
    Test: is gone over in one walk home from the bottom of a ruin under the church, and in one down again
    Status: closed (29 Dec, turned-back-1): the rooms been to under a town, and a site's with nothing left in them, are
      walks for the gold alone (SiteWalks.under), and the gold goes by a way made sure too (AimStride). They are no more
      rows of a page
    When: M22-beta, Game

  @OR-13693 @P2 @defect
  Scenario: Home in a town, other work in hand is led to before the unseen rooms of a place beyond the company
    Wanted: Talirawe's mage and thief, home with their finds, were led from the shop and the church straight back under
      the beeches for a room unseen, three times between them, and in a hundred moves saw the village, its deep and
      nothing else | the met reading of sixteen led lives, 30 December (towns and sites, 2.5 of 3)
    Spec: test/gold-meanwhile.test.ts
    In: an aim beyond the company as it stands
    Test: leads to other work before the rooms unseen once the company is home, and to those where there is none
    Status: closed (30 Dec, r6-1230): once the company is home, other work in hand comes before the rooms unseen
      wherever the stop is told, there or on the way to it (AimMeanwhile.homework)
    When: M22-beta, Game

  @OR-13482 @P1 @defect
  Scenario: The journey set out on is gold where it is the step that the aim asks
    Wanted: On her way down to ask Orabel along, stopped in the dark of the crypt and her candle lit, Wenna had a page
      with nothing gold on it: the walk to the stair was the aim's step, and the journey held, which is the same walk,
      stood plain in its place | the named specs of 29 December, on pufopude
    Spec: test/small/one-way-one-row.test.ts
    In: a journey held
    Test: is gold where it is itself the step that the aim asks, and says why
    Status: closed (29 Dec, whole-walk-1): a journey held is plain beside the aim's step here, and gold where it is that
      step (Glance.held)
    When: M22-beta, Game

  @OR-13483 @P2 @defect
  Scenario: The way out from under a town is said in the same words on every page
    Wanted: In the cellar under a corn-store the page said "To the camp" of the walk that its compass and the terminal
      call "Out to the camp" | the interior walk in the browser, 29 December
    Spec: test/small/under-the-town-led-up.test.ts
    In: under a town, gone through
    Test: leads up by the way open, marked, never into the crypt to listen at a barred stair
    Status: closed (29 Dec, whole-walk-1): the page's rows of walks take their word from the engine's
      (WalkRows.towards)
    When: M22-beta, Game

  @OR-13489 @P1 @defect
  Scenario: The gold back toward a site she has only been told the way to goes whole over ground she has walked
    Wanted: Finnan paid with his bell, the aim is a crown in the barrow, whose stair she has not yet seen: from his house
      the gold went to the green, then the church, then the crypt, a press each, all of it walked that morning. Four
      led lives took nine presses from home to down again where others took four | the loop's gate, On demand
      52525200340
    Spec: test/small/gold-strides.test.ts
    In: the gold over walked ground
    Test: goes whole toward a site by the ground it knows, the way into the site only told
    Status: closed (29 Dec, walk-home-1): the way toward such a site is read whole (AimLeading.mouths,
      AimActing.along), where only its first step had been
    When: M22-beta, Game

  @OR-13547 @P2 @requirement
  Scenario: The gold lays the thing wanted where it is wanted when the company stands there with it
    Wanted: a company with the dead miner's tag in hand was sent home through the very hall it hangs in, and past its hook:
      another aim was followed by then, the tag's having been put off for a fight on the way back that the road home went
      through all the same. And at Merefast (`s4`) the gold will not enter that hall while a bear is in it, which lets a
      company pass for seven minutes, and leads round every other room of two levels | two lives, 29 December
    Status: open (29 Dec)
    How: at a place where an aim's own act stands and can be done, it comes before the way on to another; a fight that
      judges the way to an aim barred judges the way home barred too; and a band that lets a company pass is a way through,
      at a risk, once there is no other
    When: M22-beta, Game

  Scenario: leaves no life short of its way in
    Spec: test/features/world/the-town-leads-on.pin.test.ts
    In: the gold followed from the first town into every province
    Test: leaves no life short of its way in

  Scenario: judged the gold on every walk, and on the way home
    Spec: test/features/world/the-town-leads-on.pin.test.ts
    In: the gold followed from the first town into every province
    Test: judged the gold on every walk, and on the way home

  @OR-13925 @P2 @requirement
  Scenario: In the dark one answer is given, and it helps: on to daylight, a light that will burn here, one that can be had, or a lit place that goes on
    Wanted: The company with no light is led to any place that is lit (CompanyLight.seen), which is much less than a
      place that mends its want. The answer is worked out in three files: CompanyLight, AimNeeds, AimKindle | the
      owner, 30 December (asks/2026-12-30-defects-by-cause.md, DR-639)
    How: one reading, its alternatives in that order, and else the page says what is in the way and leaves the rest
      open. Acceptance: following it changes the light, moves the aim or names the obstacle; two rooms gone between
      with nothing changed turn the spec red. Then OR-11036, OR-12532, OR-13215 and OR-10868 by their own
    Spec: test/dark-one-answer.test.ts
    In: in the dark
    Test: leads to no light where light dies, but on
    Test: leads up to the daylight alone where the aim goes on there, the light plain
    Test: leads in gold to no light past what is beyond the company, and says where it is
    Test: leads to no lit room that goes nowhere but back
    Test: leads on past it where a way does go on, and not between the two
    Status: closed (31 Dec, dark-1231): the order is one, on to daylight, a light that shows something here, one that can
      be had, a lit place that goes on; else what is in the way is said, and nothing is led that would change nothing. Each
      of the four is led from as a player met it, and two rooms gone between with nothing changed turn its spec red. Still
      worked out in three files, each asking the one reading of what the company has to see by (CompanyLight)
    When: M22-beta, Game

  @OR-13926 @P2 @requirement
  Scenario: An aim that wants more hands is kept while hands are found, and gone back to
    Wanted: The aim, the obstacle, the want, who would answer it, the next step, and the way back to the aim: said as
      one thing, and not decided in turn by AimMeanwhile and HandsSought by where the company stands | the owner, 30
      December (asks/2026-12-30-defects-by-cause.md, DR-639)
    How: after OR-13924, and drawn from the two together: food, a fare, a healer, a key or an hour may come to use it,
      each on its own evidence. Acceptance: one aim beyond a lone warrior, entered from four places of the town, leads
      to the same person, and after they join leads to the aim. Then OR-10869, OR-12661 and OR-11693 by their own
    Spec: test/hands-kept.test.ts
    In: an aim beyond one alone
    Test: leads to the same one from anywhere the company stands, and once she has joined, to the aim
    Status: closed (31 Dec, dark-1231): one aim beyond a lone warrior, entered from six places in and about the town, says
      the same want and the same person, and leads to her and to no foe before she joins; every step after is the aim's.
      Hands are found by the one record of it (Recourses), and AimMeanwhile's word gives way to it wherever a foe is what
      holds the aim (AimReason.hands). Food, a fare, a healer or a key are as they were, each by its own evidence
    When: M22-beta, Game

  Scenario: leads every life on coast12 by gold into the deep, and a first expedition home
    Spec: test/features/world/gold-to-the-deep.pin.test.ts
    In: World › Gold to the deep, on the coast
    Test: leads every life on coast12 by gold into the deep, and a first expedition home

  @OR-14037 @P3
  Scenario: Wherever an aim waits on more hands, the page says who would go, if anybody is known who would
    Wanted: In the undercroft the page says that the aim waits on "more hands, or more seasoning", and names nobody; in the
      charnel passage, the old working face and the old drain beside it, it goes on "Joyce Hayward, at Falkor's herb-shop, is
      looking for work." | what led lives meet, the night of 31 December (52928281753): kite's mage, moves 30 to 39
    Spec: test/gold-meanwhile.test.ts
    In: an aim that waits on hands
    Test: says who and where though no way to them is known from here
    Status: closed (31 Dec): whoever would go was named only where a row leads toward them; they are named now wherever
      the aim waits on hands, a way to a room not yet seen leading or none. Shown in a small country, down a drop with
      no way back known; kite's undercroft itself was not played again
    When: M22-beta, World

  @OR-14163 @P1
  Scenario: Somebody who waits on an answer has the aim's way on beside the answers, in its gold
    Wanted: Ten leads out of the first town went dead in Levan's shop: asked about a bill, he answered, and had then a
      question of his own, and nothing on his page was gold. At the mill Morrow waited on an answer, and his page had that
      answer alone | four specs red on main from 31 December, batches 52 to 62
    Spec: test/small/talk-answers-turned.test.ts
    In: a question with more answers than a page has rows
    Test: puts no aim's gold out: the way on is beside them, in it, and the place's row for her bears her own alone
    Status: closed (31 Dec): a question of theirs waits for the company's since OR-14094, so that it is owed on pages where
      none had been, and such a page kept no row for the aim's step. It keeps one wherever the answers leave room. With
      it the row for somebody at the place no longer bears what an answer to them would teach, which is the answer's own;
      and of a hire's two terms one alone keeps its place before a question that bears a colour (OR-13996)
    When: M22-beta, Game
