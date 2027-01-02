# II. World › Places to explore.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Dungeons and sites

  Scenario: generated traps scale their DC by deep-level depth
    Spec: test/deep-country.test.ts
    In: the first dungeon's own country
    Test: scales generated trap DC tiers with depth

  Scenario: No way below ground joins places whose depths differ by more than one, generated or authored (OR-9201)
    Spec: test/small/depth-steps.test.ts
    In: a way below ground
    Test: joins no two levels of a generated deep more than one apart, nor its way in to any but its first

  Scenario: No authored passage joins two places whose given depths differ by more than one (OR-9201)
    Spec: test/small/depth-steps.test.ts
    In: a way below ground
    Test: joins no two authored places whose depths differ by more than one

  Scenario: A floor below the makers' works is drawn as a shape by Deem, gone into by one way and home by another (OR-10951)
    Spec: test/deep-shapes.test.ts
    In: a floor below the makers' works
    Test: is gone into by one way and home by another, with no dead end, and is never shaped as the floor above

  Scenario: Something is told of each way through such a floor before one is taken, and its end is shown where it begins (OR-10951)
    Spec: test/deep-shapes.test.ts
    In: the ways through a floor below the makers' works, on ten seeds
    Test: part before its way down, something told of each before one is taken, and its end shown where it begins

  @OR-11186
  Scenario: A town offers its dungeon's jobs and counsel from the dungeon's plan, before a line of the dungeon is written
    Spec: test/small/deep-plan.test.ts
    In: a deep's plan
    Test: has everyone its lines have, by name, kind, number, rank and room, and nobody else

  Scenario: What shapes the first hex and its deep are, read as places and ways, is counted on ten seeds and grows no worse (OR-10896)
    Spec: test/small/place-shapes.test.ts
    In: the first hex and its deep, on ten seeds
    Test: have no more dead ends, nor more ground walked twice, nor fewer ways round than kept

  Scenario: Each level of a deep says what it was for and the one thing to be seen there, once, and the Book keeps it (OR-11171)
    Spec: test/small/deep-told.test.ts
    In: a level come to for the first time
    Test: says what it was for and what is there, once, and marks the way deeper where the ways part

  Scenario: Every level of every deep has its purpose, its landmark and its gate, told wherever it is come in to (OR-11171)
    Spec: test/small/deep-told.test.ts
    In: what a level of a deep site says of itself
    Test: is told wherever the company comes in to it, and kept in the Book

  Scenario: Where the ways of a makers' level part, their sign shows which goes deeper, and its row says so (OR-11172)
    Spec: test/small/deep-told.test.ts
    In: what a level of a deep site says of itself
    Test: shows which way goes deeper at every parting of the makers' levels, and following it comes to the way down

  Scenario: A room made to hold things of worth holds what its level has most of, the level holding no more than it did (OR-11173)
    Spec: test/small/deep-hoards.test.ts
    In: a room its makers kept things of worth in
    Test: holds what its level has most of, and no room of the level but a camp holds more

  Scenario: The way down of each makers' level is held by a leader of its own, who gathers a blow in sight (OR-11176)
    Spec: test/deep-gates.test.ts
    In: the gate of a makers' level
    Test: is held by one of them in every deep, always as itself and at its post, with no fight more on the level

  Scenario: Who holds a makers' level's way down differs from world to world, never one kind twice in a deep (OR-11176)
    Spec: test/deep-gates.test.ts
    In: the gate of a makers' level
    Test: is held by any of them, from world to world, and never by one kind at two gates of a deep

  Scenario: Whoever holds a makers' level's way down is its declared leader, and the Book does not name them on arrival (OR-11176, OR-13788)
    Spec: test/deep-gates.test.ts
    In: the gate of a makers' level
    Test: is declared to be led by whoever holds it, whom the Book does not name on arrival

  Scenario: Every floor of every deep has a leader and a cache for the page to tell of (OR-13788)
    Spec: test/floors-told.test.ts
    In: a floor of a dungeon
    Test: has a leader and a cache on every level of every deep that is drawn

  Scenario: No level of a deep holds one kind of creature twice, whatever it is called (OR-11178)
    Spec: test/small/deep-variety.test.ts
    In: a level of a deep
    Test: holds no kind of creature twice, whatever it is called

  Scenario: No level of a deep says one scene twice while its rooms have another (OR-11179)
    Spec: test/small/deep-variety.test.ts
    In: a level of a deep
    Test: says no scene twice while its rooms have another

  Scenario: What lies in wait in a deep, or falls on whoever comes in, is told of from the next room (OR-11175)
    Spec: test/small/deep-plan.test.ts
    In: a deep's plan
    Test: has nobody in a room who lies in wait or falls on whoever comes in, but is told of from the next

  Scenario: is walked by the offered rows alone, out and back twice, and the town answers
    Spec: test/features/world/the-loop-under-porthalen.pin.test.ts
    In: the reference journey under Porthalen
    Test: is walked by the offered rows alone, out and back twice, and the town answers

  Scenario: fought at the second level, taken at the undercroft's rest, the vault's keeper can still kill
    Spec: test/features/world/the-loop-under-porthalen.pin.test.ts
    In: the reference journey under Porthalen
    Test: fought at the second level, taken at the undercroft's rest, the vault's keeper can still kill

  Scenario: gone all three ways with care, grows to the second level, the dead's book opens the way past the keeper, and what is brought up out of the workings sends the company down again, another way and deeper
    Spec: test/features/world/the-loop-under-porthalen.pin.test.ts
    In: the reference journey under Porthalen
    Test: gone all three ways with care, grows to the second level, the dead's book opens the way past the keeper, and
      what is brought up out of the workings sends the company down again, another way and deeper

  Scenario: meets fewer and stranger things below, and is told the hall under the town once, at the bottom
    Spec: test/features/world/under-the-town.pin.test.ts
    In: under the town, by the gold
    Test: meets fewer and stranger things below, and is told the hall under the town once, at the bottom

  Scenario: is noticed from the first town, prepared for, recruited for, explored, fought, searched and returned from
    Spec: test/features/world/opening-dungeon.pin.test.ts
    In: World › The opening dungeon, unmistakable
    Test: is noticed from the first town, prepared for, recruited for, explored, fought, searched and returned from

  Scenario: trades with both traders, finds the way down in the old woods, descends, retreats, recovers, sells and descends again
    Spec: test/features/world/the-reference-loop.pin.test.ts
    In: World › The reference loop
    Test: trades with both traders, finds the way down in the old woods, descends, retreats, recovers, sells and
      descends again

  Scenario: is made from below with a rope, stays made, and is offered from the level above straight down to it
    Spec: test/features/world/the-way-down.pin.test.ts
    In: World › The way down
    Test: is made from below with a rope, stays made, and is offered from the level above straight down to it

  Scenario: in the mine is the cage, hooked to its chain with oil once the winding wheel above is free
    Spec: test/features/world/the-way-down.pin.test.ts
    In: World › The way down
    Test: in the mine is the cage, hooked to its chain with oil once the winding wheel above is free

  Scenario: is there for every level below the first of every kind of deep site, whatever its draw
    Spec: test/features/world/the-way-down.pin.test.ts
    In: World › The way down
    Test: is there for every level below the first of every kind of deep site, whatever its draw

  Scenario: leads a new life from the green to the crypt under the church and down into resistance, and nowhere else
    Spec: test/features/world/the-start-is-the-dungeon.pin.test.ts
    In: World › The start is the dungeon
    Test: leads a new life from the green to the crypt under the church and down into resistance, and nowhere else

  Scenario: shows the stones from the ride, and the way down between them, to one who has asked nobody
    Spec: test/features/world/the-stones-in-sight.pin.test.ts
    In: World › The stones in sight
    Test: shows the stones from the ride, and the way down between them, to one who has asked nobody

  Scenario: has a humming stone among them, whose cut door is the shrine-keeper's answer
    Spec: test/features/world/the-stones-in-sight.pin.test.ts
    In: World › The stones in sight
    Test: has a humming stone among them, whose cut door is the shrine-keeper's answer

  Scenario: leads the herb-wife's word straight to the stones and down, not round by the shrine
    Spec: test/features/world/the-stones-in-sight.pin.test.ts
    In: World › The stones in sight
    Test: leads the herb-wife's word straight to the stones and down, not round by the shrine

  Scenario: leads every life creation offers on s0 down under the village within twelve moves
    Spec: test/features/world/every-origin-finds-the-deep.pin.test.ts
    In: World › Every life finds the deep
    Test: leads every life creation offers on s0 down under the village within twelve moves

  Scenario: has someone to take on, and a lantern and food to be found by searching
    Spec: test/features/world/the-ledge-below-the-vault.pin.test.ts
    In: the ledge below the vault (OR-311)
    Test: has someone to take on, and a lantern and food to be found by searching

  Scenario: rolls what newcomers carry on Deem by their kind and depth, more deeper
    Spec: test/features/world/the-deep-renewed.pin.test.ts
    In: World › The deep renewed
    Test: rolls what newcomers carry on Deem by their kind and depth, more deeper

  Scenario: sends one band after another into the room emptied, each leaving what it carried where it fell
    Spec: test/features/world/the-deep-renewed.pin.test.ts
    In: World › The deep renewed
    Test: sends one band after another into the room emptied, each leaving what it carried where it fell

  Scenario: moves in where the dwellers were put to flight, as where they died, and so lets them lose heart
    Spec: test/features/world/the-deep-renewed.pin.test.ts
    In: World › The deep renewed
    Test: moves in where the dwellers were put to flight, as where they died, and so lets them lose heart

  Scenario: is said where a bed is let, and the bed leads, plain, among four rows at most
    Spec: test/small/empty-below.test.ts
    In: a level emptied until first light
    Test: is said where a bed is let, and the bed leads, plain, among four rows at most

  Scenario: leaves half of its rooms or more open, whichever one is shut
    Spec: test/small/deep-second-way.test.ts
    In: the second level of a deep site
    Test: leaves half of its rooms or more open, whichever one is shut

  Scenario: is in its own lair again by the first dawn the company is off the level
    Spec: test/deep-homeward.test.ts
    In: a band that went about its level
    Test: is in its own lair again by the first dawn the company is off the level

  Scenario: stays where it is while the company is on the level, or where others hold its lair
    Spec: test/deep-homeward.test.ts
    In: a band that went about its level
    Test: stays where it is while the company is on the level, or where others hold its lair

  Scenario: A band faced down leaves its things where it stood, keeps its purse, and goes
    Spec: test/deep-leaves.test.ts
    In: what a band of the deep leaves where it was
    Test: is its things and not its purse where it is faced down, told, taken as a pile, and it goes
    Sources: OR-10695

  Scenario: A band put to flight leaves its things and keeps its purse, and one killed leaves all it had
    Spec: test/deep-leaves.test.ts
    In: what a band of the deep leaves where it was
    Test: is its things and not its purse where it is put to flight, and all it has where it is killed
    Sources: OR-10695

  Scenario: A band talked round keeps its own
    Spec: test/deep-leaves.test.ts
    In: what a band of the deep leaves where it was
    Test: is nothing of its own where it is talked round
    Sources: OR-10695

  Scenario: A band that yields gives up its things, its purse and its arms
    Spec: test/deep-leaves.test.ts
    In: what a band of the deep leaves where it was
    Test: is all it has, its arms and its purse, where it yields
    Sources: OR-10695

  Scenario: A band that has yielded goes when asked, and what it gave up stays
    Spec: test/deep-leaves.test.ts
    In: what a band of the deep leaves where it was
    Test: stays where it is as a band that has yielded goes when asked, handing over no coin
    Sources: OR-10695, OR-8103

  Scenario: Every band of a deep site leaves what it has with it by one rule
    Spec: test/deep-leaves.test.ts
    In: what a band of the deep leaves where it was
    Test: is said of all that any band of a deep site has with it, its coin its purse but a hoard's
    Sources: OR-10695

  Scenario: can be spoken with, and goes once warned off; a beast cannot, nor whatever keeps the bottom
    Spec: test/deep-spoken.test.ts
    In: a band of the deep that has speech
    Test: can be spoken with, and goes once warned off; a beast cannot, nor whatever keeps the bottom

  Scenario: pays what beating it pays, talked round or faced down, and nothing more once it has
    Spec: test/small/overcome-paid.test.ts
    In: a band overcome without a killing
    Test: pays what beating it pays, talked round or faced down, and nothing more once it has

  Scenario: pays nothing for a lie, which holds a night, nor for a band left where it stands
    Spec: test/small/overcome-paid.test.ts
    In: a band overcome without a killing
    Test: pays nothing for a lie, which holds a night, nor for a band left where it stands

  Scenario: leaves the aim's own step its gold where the one it goes on by lets the bed
    Spec: test/small/empty-below.test.ts
    In: a level emptied until first light
    Test: leaves the aim's own step its gold where the one it goes on by lets the bed

  Scenario: is the act that sets the snare off, never the look that only tells of it, nor the risk
    Spec: test/small/empty-below.test.ts
    In: a way past a band the company refuses, by its snare
    Test: is the act that sets the snare off, never the look that only tells of it, nor the risk

  Scenario: goes on one level below the grave, from the guard room, and leaves the levels above as they were
    Spec: test/features/world/the-old-dark.pin.test.ts
    In: World › The old dark below the makers' works
    Test: goes on one level below the grave, from the guard room, and leaves the levels above as they were

  Scenario: holds its depth's dwellers and treasure, its den kept for its warden and the hoard under it
    Spec: test/features/world/the-old-dark.pin.test.ts
    In: World › The old dark below the makers' works
    Test: holds its depth's dwellers and treasure, its den kept for its warden and the hoard under it

  Scenario: goes down six floors or more on every kind and seed, each reached from the way in, two floors drawn per seed
    Spec: test/features/world/the-big-dungeon.pin.test.ts
    In: World › The Big Dungeon under the old woods
    Test: goes down six floors or more on every kind and seed, each reached from the way in, two floors drawn per seed

  Scenario: keeps on every floor below the makers' a warden on a hoard, a riddle, a forewarned trap, a camp and a lead
    Spec: test/features/world/the-big-dungeon.pin.test.ts
    In: World › The Big Dungeon under the old woods
    Test: keeps on every floor below the makers' a warden on a hoard, a riddle, a forewarned trap, a camp and a lead

  Scenario: is more dangerous floor by floor below the makers', each warden a level stronger than the one above
    Spec: test/features/world/the-big-dungeon.pin.test.ts
    In: World › The Big Dungeon under the old woods
    Test: is more dangerous floor by floor below the makers', each warden a level stronger than the one above

  Scenario: is the same by the same key, and leaves the makers' levels as they were
    Spec: test/features/world/the-big-dungeon.pin.test.ts
    In: World › The Big Dungeon under the old woods
    Test: is the same by the same key, and leaves the makers' levels as they were

  @HP-03 @P1 @requirement
  Scenario: One complete emotional expedition, in Gone under
    Wanted: One complete emotional expedition, in Gone under: image, preparation with a person, a companion's
      observation, complicating evidence, a choice between goods, return, interpretation, and a durable change at
      home. Chiefly authored Kyr; runtime concepts (return context, open questions with evidence) only once the slice
      repeats a need. **Acceptance:** a blind player completes it, returns of their own accord, says what changed at
      home and what is unresolved, and a later visit still bears it; no unrelated successor aim replaces the return.
      Joins BL-11 (what became of her)
    Status: open (19 Nov, re-checked)
    How: no slice of Gone under's emotional expedition built; no commit names it since the 15 Nov audit. Wants the
      owner's choice of mission, as its home says
    When: the next principal achievement (owner's choice of mission)

  @OA-12 @P1 @requirement
  Scenario: The compact, tense expedition (the M21 brief's Phase 2, "restore the dramatic core"
    Wanted: The compact, tense expedition (the M21 brief's Phase 2, "restore the dramatic core"; the retrospective's
      acceptance scenario; the review's one exemplary expedition): one light, one ration, one companion, a warned
      danger, a retreat and a return the town remembers; two builds play it differently; recovery costs something
    Status: open (19 Nov, re-checked)
    How: not started; no document names this expedition since the M21 brief (grep of doc/architecture/mission-22:
      none). Its nearest kin is HP-03 (Gone under's emotional expedition) and the golden route's barrow (S2-4,
      test/barrow-forewarned), neither of which carries one light, one ration and a remembered retreat
    When: M21, playability

  @OR-280 @P1 @requirement
  Scenario: The opening dungeon unmistakable in drawn countries, not only Iscoed
    Wanted: The opening dungeon unmistakable in drawn countries, not only Iscoed: from the first town of a generated
      world, over seeded countries, the Atlas leads to one substantial place in the town's hex or within two, plain by
      scenery, rumour or approach, with someone to recruit near its entrance and light and provisions to be had, and
      the loop (notice, prepare, recruit, explore, danger, discover, return) walked headless (split from OR-311) |
      OR-311
    Status: open (24 Nov)
    When: M22-beta, World

  @ST-03 @P1 @requirement
  Scenario: The last sea-gate
    Wanted: The last sea-gate: the saboteur's interest acting inside the six-day window (obstruction, blame, a seized
      bank), the hamlet divided over what to do, the gate shutting settling a political claim, not only averting water
    Status: open · progress (18 Nov)
    How: the claim the sawn pin reveals has a maker: Ifan Rhys, an eel-man of the hamlet, whose family has run the
      sluice-cut since before the Wardens shut it ("Ask Ifan who wanted the gate open": the reeve's gate the Rì's toll
      by another name); his clock before the tide (the gatehouse prowled on the third day, the eel-men told the gate
      is cursed on the fifth); and the crisis at the shut gate, his boat up the cut against it: let it through a tide
      or turn it back, each leaving its own lane (test/sea-gate-claim). 19 Nov (burn-7): the crisis's two choices are
      in the four where the boat comes, about the boat under the shut gate (a Thing come to the gatehouse with it,
      each choice taking it away), not Ifan's beside his talk (test/sea-gate-claim: from the four, no talk). The
      shared cause mended (19 Nov, burn-8, the lead's option a): a person's own deeds beside his talk are candidates
      with the reason `own` (Affordances.deeds), one for each person still (Promotion.room), and not one the aim waits
      on, which the talk is led for already (test/small/person-deed-led, failing before); on cold plays 4 to 7's lines
      the four are as they were, turn for turn, and compat --quick against the parent is the same. CL-31's telling is
      a topic inside the talk, not a deed, and still wants its reason (the atlas hold). The handoff to Mardle is
      ST-04's (built). And the reeve at the gate: shown the sawn pin, she rides out herself and stands at the slot
      when the boat comes; let through or turned back in front of her, she knows who ("So that is who"; Ifan named for
      the toll since the new moon), and says so at Porthalen after (test/sea-gate-claim). Open: Nest at the gate
    When: M22, lead

  @T24-27 @P1 @requirement
  Scenario: After two or three notice jobs, the next lead bent toward the region's own history (its works,…
    Wanted: After two or three notice jobs, the next lead bent toward the region's own history (its works, its
      makers), not only toward the nearest site something known leads to (src/presentation/succession.ts) (split from
      T24-18, 20 November)
    Status: open (20 Nov)
    When: M22, playability

  @OR-1500 @P2 @requirement
  Scenario: Pointless wandering on the reference game was not measured
    Wanted: Pointless wandering on the reference game was not measured: the owner's playtest of 27 November found
      quests thin and fetching, few of the Atlas's colours met, and the first dungeon hard to find, circled for; the
      five expeditions begin at the dungeon's mouth and say nothing of the first hour | the owner's playtest, 27
      November
    Status: open (27 Nov)
    How: a requirement. The instrument is scripts/quantity/leads.ts (fifteen lives on s0, by the page's leads and by a
      wanderer who never follows the gold), held in the world gate as five reports (the moves to the mouth, the
      wanderers that never find it, the colours met above ground, the aims that open something, the moves with nothing
      in reach); acceptance: each a ratchet once it moves
    When: M22-beta, World

  @OR-2220 @P2 @direction
  Scenario: A pattern language for story shapes
    Wanted: A pattern language for story shapes: threads (the macguffin, a person, a debt) bound once and carried
      through every act, beats with a declared dramatic function (setup, rising, crisis, falling, resolution) checked
      against what their situation does, situations that serve beats, shapes as grammars of beats over threads, and
      sagas that fill beats from the library by need; authors told whether they are writing a story or rows for an
      existing shape | the owner, 28 November, evening
      (doc/design/direction-2026-11-28-story-shapes.md (archived: docs-prune-2026-12-28))
    Status: open (28 Nov)
    How: a direction; its proving case the brothers' writing carried through five expeditions in the Barrow, after the
      Barrow saga's first episode
    When: M22-gamma, World

  @OR-2334 @P2 @direction
  Scenario: The stolen writing, the joint proving slice of the story shapes (OR-2220) and the middle…
    Wanted: The stolen writing, the joint proving slice of the story shapes (OR-2220) and the middle architecture: the
      brothers' writing a durable entity with a keeper and a claimant, taken by goblins who mean to sell it, evidenced
      by tracks and witnesses, won back by buying, stealing, fighting or bargaining, a yielding goblin a prisoner or
      guide, its history readable | an external review shared by the owner, 28 November, night
      (doc/architecture/mission-22/beta/review-2026-11-28-middle.md (archived: docs-prune-2026-12-28))
    Status: open (29 Nov)
    How: a direction: the first proof of OR-2330 to OR-2333 in the reference game **29 Nov, the chronicle review:**
      its acceptance gains the six accounts from one settled event graph, every factual sentence supported by state,
      event or attributed belief, and the history leaving a present playable consequence
      (doc/reviews/high-fantasy-chronicle-2026-11-28.md (archived: docs-prune-2026-12-28) §7)
    When: M22-gamma, Game

  @OR-1214 @P3 @direction
  Scenario: The Rose of Orlane under compactification
    Wanted: The Rose of Orlane under compactification: its hoard is placed by hand (the briar crown), its people are
      named by hand, its dragon is the eighth level against a new company, and it stands as a province away from the
      start, where the map now hidden would lead; the owner's ruling asks treasure rolled on Deem tables, names drawn
      by Markov chain, and an adventure's needs supplied within the one place | The Rose of Orlane's friction
      (adventure/romance), integrated 26 November
    Status: open (26 Nov)
    How: kept as authored (welcome, ideally human) until generation over kits can overlay or repurpose it; noted for
      the compactification exercise
    When: M22-beta, World

  @OR-1640 @P3 @requirement @deferred
  Scenario: The Pitch of the Glass's thin parts (doc/adventures/pitchpass/friction.md (archived: docs-compact-2026-12-28))
    Wanted: The Pitch of the Glass's thin parts (doc/adventures/pitchpass/friction.md (archived: docs-compact-2026-12-28)): no beat reads the company's
      calling (a musician who hears the glass's note without Nesta, a ranger who reads the fog); the eleven mules are
      prose (Alidade in two lines, Gnomon one passage); Lathe never pursues, his consequence one fate line and an
      ending; the chord is told, never heard; the dawn on the Saddle comes only of the camp's wait; the reach tool
      stops at the fourth turn, its greedy player spending no ration on Gnomon, so the journeys are the only evidence
      above it; its author looked at no page and no human has played it (AU-23). Mended at integration, 27 Nov: it was
      in no country, and is a province now (north, the Organ Stair, its marker Gnomon); the pipe the glass matches was
      drawn by the test company's file alone, so in a world it was none, Nesta said "pipe zero" and the chord could
      never be set, and it is drawn with the site; a company over the Cut had no way back down the Stair (a softlock
      once the ending lets the world go on), and the Cut is a way on foot once the train is over, the train waiting on
      the far side; seven talks whose words were all they did teach what they tell, and Lathe's offer, refused, is
      read at the Shelf | doc/adventures/pitchpass/friction.md (archived: docs-compact-2026-12-28) (adventure/the-glass-mule-train, 83c929081), integrated
      27 November
    Status: deferred (28 Dec): to decomposition (DR-344). Was: open (27 Nov)
    How: its author's thin parts, kept whole; the mends held by test/pitchpass (16) and test/pitchpass-placed
    When: M22-beta, World

  @OR-1720 @P3 @requirement
  Scenario: The old dark below the reference dungeon is written with its site, not realised when first…
    Wanted: The old dark below the reference dungeon is written with its site, not realised when first reached: its
      rooms, bands and hoard are in every reference world from the start | the World builder's readings for OR-1622,
      27 November
    Status: open (27 Nov)
    How: acceptance: the level below realised when its way down is first reached, by its own key, the same as written
      eagerly (SP-02's proof against eager)
    When: M22-beta, World

  @OR-1788 @P3 @requirement
  Scenario: The Venturing Guild is one safehouse with a finite survey (ES-F11)
    Wanted: The Venturing Guild is one safehouse with a finite survey (ES-F11): reports of actual finds, exhausted
      honestly, renewed only by new installations; the halls across the world, category commissions, requests for a
      particular item and the comic commissions are not built | the Empty Seat branch's friction log, 27 Nov (beside
      MT-22, which promises institutions, not these commissions)
    Status: open (27 Nov). Wanted
    How: real halls and their renewal first, then a commission with a generated situation and payoff, never a funny
      name alone (test/small/venturing-surveys holds what is built)
    When: M23, World

  @OR-1789 @P3 @direction
  Scenario: Generated prose is not generated plot (ES-F12)
    Wanted: Generated prose is not generated plot (ES-F12): Act IV's 33 of 38 deliveries are drawn, but swapping
      delivery text changes few dependencies, solutions or reversals | the Empty Seat branch's friction log, 27 Nov
    Status: open (27 Nov), direction. Next experiment
    How: two table-selected station situations with distinct needs and solutions, each ordinary Kyr, their profile,
      acts and consequences shown to agree before structural variation is claimed
    When: M23, World

  @OR-1790 @P3 @requirement
  Scenario: One permanent sense is not an instrument portfolio (ES-F16)
    Wanted: One permanent sense is not an instrument portfolio (ES-F16): the counting glass earns structural sense and
      the orrery Astronomy; a second glass gives no second faculty, and the twelve constellation drawings cannot
      honestly yield a three-dimensional orrery or an eclipse forecast | the Empty Seat branch's friction log, 27 Nov
      (data/goings-on/theemptyseat/MATHEMATICAL-WORLD.md (archived: docs-compact-2026-12-28))
    Status: open (27 Nov). Wanted
    How: one distinct second instrument with a new perception and a reason to revisit an old place; a forecast only
      once a world model supports it
    When: M23, World

  @OR-2263 @P3 @requirement
  Scenario: Nine Rules anchored at a place, that do not wait for the company there and do nothing to the…
    Wanted: Nine Rules anchored at a place, that do not wait for the company there and do nothing to the company but
      latch on it, are done wherever the company is and so may be used up unheard: the Dorothea's voice of the sky,
      the combs, the lamp and the gull, Weatherdrove's pen, grave and glass, the Grand Tour's chest that bites and the
      air-bell emptied. `bin/kyrie lint` advises of each (anchor), reading the latch as what the rule does to the
      company; written `once`, the latch would reach no one and the advice fall silent, so the census leaves them
      (kyr-modern). Each wants its author's choice: `heard at` (done wherever, heard there), `at(party, …)` in its
      condition, or within an area; then `once`. And the anchor lint should read a rule whose only change is its own
      latch as the BOF-27 shape it is | OR-2260's remainder (28 Nov, modern-1128)
    Status: open (28 Nov)
    When: M22-beta, World

  @OR-401 @P3 @requirement @deferred
  Scenario: The Weather Drove's east_fires, fires_sniff and letter_obs were never seen by reach (signs…
    Wanted: The Weather Drove's east_fires, fires_sniff and letter_obs were never seen by reach (signs that want the
      ridge before the fires go out): unverified in play | doc/adventures/weatherdrove/friction.md (archived: docs-compact-2026-12-28)
      (adventure/rain-drove, 827aeebcc), 24 Nov
    Status: deferred (28 Dec): to decomposition (DR-344). Was: open (24 Nov)
    When: M22-beta, adventures

  @OR-422 @P3 @requirement @deferred
  Scenario: The Leaving Supper's pacing
    Wanted: The Leaving Supper's pacing: the first right pot may come too easily (8:00 to 17:00 with a perfect run of
      about five hours, Imke found early), and its soldiers are scenery but for four; its author verified the journeys
      headless and did not look at it in the browser; the ladle's telling teaches only what it is (integration, 24
      Nov), where it could be what brings Imke to the Captain's table, the author's to weigh |
      doc/adventures/leaving/friction.md (archived: docs-compact-2026-12-28)
    Status: deferred (28 Dec): to decomposition (DR-344). Was: open (24 Nov)
    When: M22-beta, World

  @OR-672 @P3 @requirement @deferred
  Scenario: The Going Bank's thin parts (doc/adventures/the-going-bank/friction.md (archived: docs-compact-2026-12-28))
    Wanted: The Going Bank's thin parts (doc/adventures/the-going-bank/friction.md (archived: docs-compact-2026-12-28)): Ketter's choice is one question
      to Osbel, and the folk the endings name (old Moll, the Pettifers' twins) are never met; the kite east at dusk is
      a one-way flight with no ending of its own for Bettony; a ranger's pack holds rope already, so the hand-line is
      not scarce for one; only the ranger was walked, the thief's, bard's and cleric's voices written and not played;
      Varnish's noon crossing is said wherever the company is (lint: unheard); no paintings, no look in the browser,
      no human play. Mended at integration, 25 Nov: the reeve greeted the company as Rudd, a surname given up for
      Hendry; the placed form held only the site, so a world that reached the Gape met no one there (placed.json now
      carries the folk, the Gape, the voices and the endings: test/goingbank-placed walks to it); twelve topics whose
      words were all they did each teach what they tell (test/small/inert-acts), Bettony's winds now what her kite
      waits on and Varnish's plan for the pins what asking him to the wall waits on (test/goingbank) |
      doc/adventures/the-going-bank/friction.md (archived: docs-compact-2026-12-28)
    Status: deferred (28 Dec): to decomposition (DR-344). Was: open (25 Nov)
    When: M22-beta, World

  @OR-2160 @P3 @direction
  Scenario: Sagas: a very few scripted arcs (the Barrow, the Succession, perhaps the Wanderer's) that ask…
    Wanted: Sagas: a very few scripted arcs (the Barrow, the Succession, perhaps the Wanderer's) that ask the library
      for episodes by need, never by name, the library answering by what each situation does (its roles, acts and
      consequences as Kyr shows them), episodes keyed by saga, act and place, their casts bound from people the world
      has (doc/design/direction-2026-11-28-sagas.md (archived: docs-prune-2026-12-28)) | the owner, 28 November ("a very
      narrow few true scripted
      adventures … that call on all the richness available very naturally")
    Status: open (28 Nov)
    How: a direction for Gamma's content; its one proving case is Beta's, after the dungeon is findable (OR-2109): the
      Barrow saga in miniature on s0, three returns each posing a different episode chosen by what the last expedition
      did, from two kits and the barrow's levels, held by a transcript of five expeditions and a pin that the episode
      after a return reads that expedition's facts. Its call is OR-2152's staging (a saga's request is a staging whose
      bindings are drawn)
    When: M22-gamma, World

  @OR-2163 @P3 @requirement
  Scenario: Three of the five kits the owner approved are not yet in the library
    Wanted: Three of the five kits the owner approved are not yet in the library: the Rite That Failed (the largest
      family: weatherdrove, raingourd, low-water, cleave, goingbank, the-lull, parliament-of-books, winter-in-carth,
      wetdrusilla, leaving, windfall; with the old keeper and the child who knows the way), the Whale Out of Place
      (tailrace, overexall, and nine kin), the Broken Crossing (goingbank, cleave, muster, and the tidal causeways) |
      OR-2151's split (kits-1128)
    Status: open (28 Nov)
    How: acceptance: each a data/situations module with Deem tables swapping the object, the keeper, the terrain and
      the people, staged from a module's Kyr and played to each end, its seeds named
    When: M22-beta, World

  @OR-2590 @P3 @requirement
  Scenario: The other 27 of the Ash's counts are not the kit's template
    Wanted: The other 27 of the Ash's counts are not the kit's template: their count.kyr (OR-2162's census) has the
      coin and the board but other machinery about them. Seven (Eel Bell, Book of Faces, Cleave, Gosse's Company, Half
      the Hive, Hessel, Hollins) are one second template, the collector arriving by its own `Arrives`, refused into a
      fight or turned by a local trick, with no coin, oath or board way past; five (the Grand Tour, the House That
      Grows, the Liberty of the Ice, the Lull, Leaving) a third, topics for a sworn company among the ways; fifteen
      singular (Tallow's 151 lines, Hexworth, Romance, Raingourd, Overexall, Sallowfield, Quiet in the Sky, Low Water,
      the Patient Star, Muster, Quittance, Goingbank, the Parliament of Books, Weatherdrove, Let One Remember). Staged
      on the kit as it is, each would gain the ways past its author did not write (the coin's, the oath's, the
      board's) and lose its own; the kit wants parts a staging may leave out (an if-section on a given or bound value,
      OR-2134's construct), then the second template as the kit with its coin way left out, each replayed by its
      digest as the thirteen were (test/ash-count-replay); patient-star's and tallow's count.kyr are in no manifest's
      sources, so play nowhere | OR-2162's closing, 29 November (tide-1129)
    Status: open (29 Nov)
    How: acceptance: the second template's seven staged on the kit, each byte for byte by its digest; the rest staged
      or said why not, one by one; the two unlisted files placed or deleted
    When: M22-beta, World

  @OR-7353 @P1 @direction
  Scenario: The first dungeon and the way to it vary from life to life
    Spec: test/first-deep-varies.test.ts
    In: the first dungeon over the page's seed pool
    Test: is of three kinds or more, up two ways or more
    Status: closed (3 Dec, vary-1203): what lies under the old woods is drawn by the world's seed from the deep
      repertoire (FirstDeep: the Barrow-Kin's barrow, the Delvers' workings, the Water-Wardens' cisterns, the
      Stone-Singers' halls, each never of the country's own deep work's art), and the way up through the woods from its
      approaches (woods.kyrt's `approach`: the old ride and the slope, the burners' clearing and the deer-path, the
      hollow way from the woods' edge), the herb-wife's word, the shrine-keeper's letter and the aims saying it; the
      deep's second door, its vent's head in the woods (woods.kyrt's `top`), is where the lost sister went in, while the
      dead man's map marks the stones over the stair; what the reasons say of it (its prize, the shrine-keeper's
      reading, what pays the debt) is the drawn deep's (DeepPurpose.woods). The pool draws cisterns by the burners'
      clearing (pufopude), workings by the old ride (talirawe), halls by the burners' clearing (nuvabefu) and the
      barrow by the hollow way (tazegoze); the world gate's reference lives keep theirs (s0, s7: barrow; s4: workings;
      all by the old ride). Every kind holds the first dungeon's guarantees on the pool (test/first-deep-held: two levels
      held, a companion, a light, food and gear at the stair). The gold probe (4 seeds × 5 origins, 70 acts): four kinds
      by three ways, the lost sister's first steps never the map's (she goes in by the vent); deaths 14 → 3; gold-less
      acts while following 135 → 153 of the first 35 acts (19.3% → 21.9%), 256 → 284 of the first 50 (27.1% →
      28.8%), 332 → 455 of 70 (29.3% → 33.7%: lives that had died now play on into second levels, and the cisterns'
      doorway; filed OR-7363); longest gold-less stretch 10 → 12 (the barrow's robbers' camp, nine before)


  Scenario: The first dungeon under a fen, the fells or the snow holds the country's own on its first level
    Spec: test/deep-country.test.ts
    In: the first dungeon's own country
    Test: holds the country's bands and leaders on the first level, the level's other draws as they were

  Scenario: The first dungeon in the woods is the woods' as written, and elsewhere the country's habitat below
    Spec: test/deep-country.test.ts
    In: the first dungeon's own country
    Test: leaves the woods' deep as written, and dresses the fen's, the fells' and the snow's

  Scenario: The first dungeon's country bands of kinds the canon has, no stronger than its own first level
    Spec: test/deep-country.test.ts
    In: the first dungeon's own country
    Test: writes every band of a kind the canon has, no stronger than the deep's own first level

  Scenario: The first dungeon's levels below draw the country's habitat's creatures, none of it in the woods
    Spec: test/deep-country.test.ts
    In: the first dungeon's own country
    Test: draws the country's habitat's creatures below the first level, and nothing of it in the woods

  @OR-7590 @P1 @direction
  Scenario: The first town is one of several archetypes, chosen by the first country's terrain
    Spec: test/fresh-seeds.test.ts
    In: the coast's first town, over a pool of seeds
    Test: has a trader at its gate, a healer, and a church to the sea's god to rest at
    Status: closed (5 Dec, coast-1205): the reference settlement is one template among archetypes
      (SettlementArchetypes): the woods' on a forest, as it was, and the coast's on the frost country: a fishing town
      (the strand at its heart), a chandler and a net-maker and fishmonger, a shrine of Lir, its own matters and
      witness, and the headland beyond the strand (woods.kyrt's `coast` groups, the woods' ids): the cliff path, the old salt-pans in
      the cove, the conger's ledge, the fallen stones on the headland's back and the stair down between them, its way
      out drawn among the cliff path, the cove (a strand under the cliff open only at low tide) and the gully. The deep
      under it is the repertoire's, told in the headland's words (each purpose's `coast`). A fresh life draws either.
      Proved over six coast seeds by properties (test/fresh-seeds; test/first-deep-held: the first dungeon's guarantees)
      and by walks on two of them, one to each deep a coast is drawn (test/features/world/gold-to-the-deep, test/more-countries: every
      life led by gold into the deep within twelve acts, a first expedition home)

  @OR-7591 @P2 @direction
  Scenario: The marsh has a first town of its own, the fen beside it and the deep under its island
    Spec: test/fresh-seeds.test.ts
    In: the marsh's first town, over a pool of seeds
    Test: shows its dungeon from the town, one way out into the fen and down, within the town's hex

  Scenario: The marsh's first town keeps its two traders and a shrine, in none of the woods' or the headland's words
    Spec: test/fresh-seeds.test.ts
    In: the marsh's first town, over a pool of seeds
    Test: says none of the woods' or the headland's words in its own places

  Scenario: The mountain has a first town of its own, the fell above it and the deep under its shoulder (OR-8753)
    Spec: test/fresh-seeds.test.ts
    In: the mountain's first town, over a pool of seeds
    Test: shows its dungeon from the town, one way up the fell and down, within the town's hex

  Scenario: The mountain's first town keeps its two traders and a shrine, and a dwarven mountain stays its people's own
    Spec: test/fresh-seeds.test.ts
    In: the mountain's first town, over a pool of seeds
    Test: is the mountain archetype on every seed, its trader, its healer and a church to rest at

  Scenario: The mountain's first town says none of the woods', the headland's or the fen's words
    Spec: test/fresh-seeds.test.ts
    In: the mountain's first town, over a pool of seeds
    Test: says none of the woods', the headland's or the fen's words in its own places

  @OR-8766 @P2 @direction
  Scenario: The river has a first town of its own
    Wanted: the archetype after the woods, the coast, the marsh and the mountain (OR-8753 closed for the mountain,
      19 December, vary2-1219): a river town (a ford and a mill, a weir's undercroft); its two traders, its shrine, its
      wild beside it within the hex and its deep's words (each purpose's own dress), proved over a pool of seeds
    Status: open (19 Dec)
    How: the river is a landmark of a country, not a terrain of the region table, so a river town is an archetype
      chosen by the first town's site (on a river), which SettlementArchetypes.of cannot yet ask: of(terrain) to take
      the town's site, then woods.kyrt's `river` groups as the mountain's were written
    When: M22-beta, World

  @OR-8664 @P2 @requirement
  Scenario: The first dungeon varied by seed, and not dull
    Wanted: OR-7353 closed on 3 December with the first dungeon varied by seed; on 5 December the owner found it
      "terminally dull" (owner-play-1204). Variety by seed is not interest: rooms, foes, finds and a reason to go deeper
      differ in kind, not only in arrangement, read by the fifth-expedition walk (product-critical-path-2026-12-15.md)
      | the lead's spin-down review, 15 December (rows closed without the thing asked)
    Status: open (15 Dec)
    When: M22-beta, World

  @OR-10762 @P2 @direction
  Scenario: A dungeon is a deep place with a life of its own, and cannot run out
    Wanted: "dungeon should mean something": the word, and its icon (OR-9911), kept for a place that is "self-renewing/has
      a monstrous ecosystem of some sort plus 'Explore...' activities so it can't run out … at the limit it could be a
      40-level deep tower that's preconstructed but it should have some dynamic elements. One level deep is not enough
      here". So: more than one level; dwellers that move, feed on one another and come back (RegionRenewal takes a work
      again once only; DeepTime moves a deep's bands in after others fall); Explore… within it (OR-8126); and a site of
      one level called by what it is (a barrow, a cellar, a tower), never a dungeon | the owner, 28 December
      (asks/2026-12-23-first-hex.md)
    Note: after m22. BRIEF.md §11.4 asks that a significant dungeon be explored, and the first dungeon has two levels and
      more below; a place that cannot run out is not asked
    Status: open (28 Dec)
    How: the first dungeon first: its bands' return and an Explore… on each level, read by the fifth-expedition walk
    When: M23, World

  @OR-8900 @P2 @requirement
  Scenario: The first dungeon's first level holds a cache in every start
    Spec: test/small/deep-guarded.test.ts
    In: the first dungeon's bosses and their caches
    Test: gives the leader who holds the gate of a first or second level short of a cache the stones that make one
    Status: closed (19 Dec, vary8-1219): on each of a first dungeon's first two levels (the deep under the woods and
      the one under the town) whose rolled treasure comes to less than a cache at a dealer's, the strongest band drawn
      there keeps the stones that make it one and not much over (DeepGuarded): each is Orsino's gemstone rolled on
      Deem's template, never placed, seen behind the band while it stands (below.kyrt's `guarded`), set down where it
      falls, and drawn by keys of its own. A level that holds a cache already is as it was, the reference country's
      deep among them (s0's first two levels, 49 and 307). The census on the branch's first version (nightly
      49741770386, one stone on every boss) left 6 of 100 first levels under a cache. Read whole on those six and on
      tapagado and getenujo, every first level now holds 25 to 32, and the hundred starts' census on the branch
      (nightly 49747971645) has every first level holding a cache, 25 to 327 (median 56). A hoard of
      Deem's `carried` template on every boss had piled the reference life's purse (571 against its ratchet's 315) and
      taken the first level past half the second (test/features/world/the-first-level-pays), so neither is used. The
      first find, the census (shapes2-1219, nightly 49720041340): 17 of 100 first levels held less than a cache, from 0
      to 327, median 51
    When: M22-beta, World

  @OR-13666 @P3 @requirement
  Scenario: The singing halls' first level pays whoever fights through it
    Wanted: On nuvabefu four of the six bands of the halls' first level stand over nothing, and in the cisterns of
      pufopude all four stand over something, so that a monk's second expedition fought five times and came home with
      less coin than it had set out with, and 66% of lives can buy something new on their second return where the world
      gate asks for 75 | the purse over the first expeditions, 30 December
    Spec: test/small/deep-fights.test.ts
    In: the deep's fights
    Test: holds dwellers in most rooms not the keeper's, and no more treasure drawn for it (${art})
    Status: closed (30 Dec, nights-1230): bands stand over nothing no longer: the coin was drawn for every room, and lay
      only where the room had been drawn for a hoard, a leader or a mob, so that a band in a trap's room or a riddle's had
      its coin dropped. It lies now wherever a band stands (DeepPlacement.coin), nothing more being drawn. The monk's
      second expedition comes home with more coin than it set out with, and 84% of lives (27 of 32) can buy something new
      on their second return, by the world gate's own reading of the purse
    When: M22-beta, World

  @OR-8901 @P3 @requirement
  Scenario: The first dungeon's second level led by more than its kind's two
    Spec: test/deep-country.test.ts
    In: the first dungeon's own country
    Test: holds the country's leaders on the second level, no heavier, the level's other draws as they were
    Status: closed (19 Dec, vary8-1219): under a country it was not written for, a room of the second level held by one
      of the deep's own leaders (as drawn, before any party of the canon's creatures is composed in its place) holds the
      country's instead one time in two (country.json's `leaders`: the fen's old crocodile, fen-ghoul and great eels; the
      fells' old pair, crag eagles and fell-hounds; the snow's tigers, winter pair and old tigress; the hills' and the
      desert's). It is drawn by the room under keys of its own, is of the same bearing, and is no heavier than the leader
      it stands for or the deep's strongest of that level. The level's traps, riddles, wonders and treasure are as they
      were, and the forest's deep is as written. On the deep's plans over every kind and country, its strongest band's
      kinds go from 22 to 31. The hundred starts' census on the branch (nightly 49747971645): the second level's leaders
      of 18 kinds where they had been of 15 (the country's crocodile, crag eagles and wolves among them), the first two
      levels' together 36 where the world gate's ratchet kept 34, raised to 36. The
      first find, the census (shapes2-1219): the second level led by the deep's own two leaders of that depth, or a band
      of its creatures (15 kinds across the hundred starts: spirits 16, mud elementals 11)
    When: M22-beta, World

  @OR-9696 @P2 @direction
  Scenario: A compact proving-ground dungeon, played by martial, magical and mixed companies, and the census of meaningful exercise
    Wanted: "Establish a compact representative dungeon containing several different kinds of challenge. Play the same
      dungeon with distinct martial, magical and mixed-company builds, recording their different approaches and
      consequential uses of capabilities. Extend the corpus saturation census beyond implementation and acquisition to
      meaningful exercise. Identify spells, feats, items and conditions that are technically available but rarely
      useful, and determine what is missing from the world or its encounter repertoire. A new spell family is not
      demonstrated merely by implementing its catalogue. Demonstrate the difference it makes to actual play. Retain the
      ambitious epic and prestige designs as the long-range horizon. Continue closing beta rather than expanding its
      critical path to encompass all of this immediately." Acceptance: the proving ground as a small world (a fragment
      where it can be); three companies' walks through it kept, their uses of capabilities counted; the rarely-useful
      list generated | the owner, 23 December (asks/2026-12-17-design-threads.md)
    Status: open (23 Dec)
    How: the integration census's fifth level (OR-9690); the reference dungeon's floors the source of its challenges;
      the encounter-pressure tables (OR-9695)
    When: M22-gamma, Game

  @OR-10896 @P2 @direction
  Scenario: A deep drawn as a shape by Deem: its order of rooms, its rising threat, and what calls back to what
    Wanted: "Less wandering/circularity in general -- more structure in how we generate things could be good (it seems
      like Deem could be well-used here -- Orsino built simple gauntlets with it with different rooms and escalating CR
      for encounters, but we could also teach Deem a topological strategy or introduce callbacks etc)." Acceptance: a
      deep whose shape is a Deem template, not only its rooms: a graph kind it is drawn as (a gauntlet, a loop with a
      short way back, a hub with keys), the threat rising along it, and at least one thing met early that is answered
      late, declared in the template and checked by a spec on ten seeds; the ways back walked by the one who follows
      the page no longer than now | the owner, 28 December (asks/2026-12-23-defects-openings-loops.md)
    Status: open (28 Dec): designed (doc/design/proposal-2026-12-28-hex-shape.md) and counted before it is built, on
      ten seeds (scripts/place-shapes.ts): 9 to 13 dead ends in 36 to 49 rooms, the way home from the deepest place 21
      to 28 rooms, 231 of 241 of them gone along on the way in. 28 Dec: the way of drawing is built and proved on the
      three floors below the makers' works (OR-10951: a ring and a gauntlet, data/generation/deep/shapes.json; 72 dead
      ends where the ten deeps had 104, the way home 215 rooms where it was 241, 187 of them gone along already); left
      are the makers' own levels, the first level last, and the hub with keys. 24 Dec: every level has its purpose, its
      landmark and its gate on its own record (MeantLevel; OR-11171), and its partings say which way goes deeper
      (OR-11172), which the makers' levels drawn as cells will need: the landmark's room is one the level always has, so
      a cell is anchored there; the gate is the first way down only, so a second way down wants its own; a hidden vent
      counts as a parting, though the company does not see it yet; what a room is for has no part in what is drawn for it
      (DeepPacing deals its guides out in the order of the rooms), so a hoard was given its worth by an exchange
      (OR-11173) and a cell should say what each of its rooms holds; and a page shows two sentences of a room's scene
      with what is told on arriving, so a cell's rooms are written to two
    How: Orsino's gauntlet tables read first; Deem's own language changed only where a table cannot say it (a strategy
      beside weighted and exhaustive ones, and a name kept from an earlier draw)
    When: M22-gamma, World

  @OR-11174 @P2 @requirement
  Scenario: A town is written while its dungeon's rooms are still unwritten
    Wanted: The plan of a dungeon is made before a line of it is written, and the board and the priest read the plan
      (OR-11186), but a country is still written whole: the town waits for every room below it. Acceptance: the town of
      a country is written, and can be played in, with the dungeon's rooms still unwritten; the rooms are written from
      the same plan before the company can come to them; ten seeds' countries come out word for word as they do now.
      And of a level still unwritten: its name and its number are the plan's, the same by the stair, the vent, the
      shortcut and a save taken up (Depth.numbered counts the levels the module lists, in its order); and no rule that
      asks for the lack of a thing takes one unwritten for one that is not there: what an installed rule reads of the
      level, a band dead or gone among them, is written with the town or keeps the level from waiting (DR-408)
      | split from OR-11186, 24 December (asks/2026-12-24-arch-review-dungeon-plan.md, DR-403;
      asks/2026-12-24-arch-review-leverage.md)
    Status: open (24 Dec): DeepSites.plan gives the plan alone, and DeepSites.lines takes it. What still wants the
      rooms' lines is the assembling of the country's files (RegionUndertown.catacombs, RegionWriter.files). **Read 25
      December, s0 with the second level and all below left out:** 296 KB of the deep's 644, 338 of 13,386 entities,
      168 of 1,185 rules; no start or turn shorter than the readings differ among themselves (half a second of six, the
      machine busy). It pays once a dungeon has many more levels. What ties the town to them: 124 declarations outside
      the levels name something on them (a tally rule for each band, none since OR-11180; the jobs; the overdue hand; the
      brother of whoever waits at the stair)
    How: the lines of a deep as a file of their own, written on a turn after the town's (Turns); the start's own
      measures (OR-8490) say whether it is worth its cost
    Note: three other costs of the start that a profile had named, read again (26 Dec, frame-1226: twenty starts each of
      a1, kite, s0 and a prince through the page's own host, a process a start, load 4 to 14; medians to the first
      frame). None is a cut to take. JSON written and read back is 266 to 374 ms, not one round trip of 100 but many
      callers' small ones. The shared rules read again for each module are 3 or 4 ms, no more than 39 in any start,
      where 100 to 200 had been read. Template declarations are 322 to 632 ms, where 185 had been, spread over reading
      each template's shape and filling it. The largest part that no page read was the checks (OR-12320)
    When: M22-beta, World

  @OR-11180 @P3 @requirement
  Scenario: One rule keeps the tally of every band of a dungeon
    Wanted: The town's tally writes a rule for each band of its dungeon (42 on s0, 60 on s4: notice.kyrt's band), and
      the hail of the overdue another. Acceptance: what a band is worth is a fact said of it, where it is placed, and
      one rule reads it; ten seeds pay what they pay now | OR-11174's reading, 25 December
    Spec: test/tally-board.test.ts
    In: the standing bounty
    Test: pays by one rule that names no band, each once, what it is said to be worth
    Status: closed (28 Dec, bounty-1230): the deep says of each band it places what it is worth to the town that keeps a
      tally of it (sites.kyrt's worth), and the town's one rule owes that once, naming no band. s0 to s9, 482 bands of
      them, pay what they paid, band by band and all together, put down or driven off, and every other entity, rule,
      act, aim, observation and first fact of the ten countries is word for word what it was: 21 to 63 rules fewer. The
      keeper's hail of a first return still has two rules for each band of the first level, since each names its own
    When: M22-beta, World

  Scenario: Every band of a deep says what it is worth to the town above it
    Spec: test/small/deep-plan.test.ts
    In: a deep's plan
    Test: says of each of them what it is worth to the town that keeps a tally of it
    Sources: OR-11180
    When: M22-beta, World

  Scenario: offers a detour for the ring against the dragon drawn below the works
    Spec: test/features/world/the-big-dungeon.pin.test.ts
    In: World › The Big Dungeon under the old woods
    Test: offers a detour for the ring against the dragon drawn below the works

  @OR-13074 @P1 @defect
  Scenario: Who goes about a level comes into no room whose own dwellers still stand in it
    Wanted: Told of a hard fight they would likely win at the foot of the stair, s0's warrior and her friend won it, and
      the wraiths of the mourners' hall, come in as they did, killed them both there; s0's mage's company fell to the
      same band in the same room | OR-11772, main's run 52253267251
    Spec: test/small/wandering.test.ts
    In: who goes about a level
    Test: comes to a company in an empty room, and into none whose own dwellers stand in it
    Status: closed (28 Dec, meets-1229): one watch in twenty as before, into any other room of the level
    When: M22-beta, World

  @OR-13787 @P1 @requirement
  Scenario: The first dungeon goes down five floors and more, each its own
    Wanted: "the starting dungeon needs to be much deeper". Two levels are guaranteed under the crypt, and led lives come
      to the second within a hundred moves | the owner, 30 December (asks/2026-12-30-deeper-and-more-kinds.md, DR-628)
    How: acceptance: in twenty drawn countries the first deep has at least five floors below the crypt, no two alike in
      what they were for, who holds them and the shape of their ways; each has a leader, a cache and a way down; a led
      life over three outings comes deeper on each, and still meets as many towns and adventures as now
    Status: open (30 Dec): planned floor by floor in doc/design/2026-12-30-first-dungeon-by-floors.md; six or seven floors stand
      already, too much alike. The third is come to by three lives of twelve in a hundred moves, since what stopped them was
      mended, and none comes to the fourth so soon (DR-619). Next, the barrow's floors in shapes of their own
    When: M22-beta, World

  @OR-13731 @P1 @requirement
  Scenario: The danger of a dungeon goes up a floor at a time
    Wanted: The second floor's gate was held at the fifth level, the third's in three kinds of four at the first or second,
      with a king of the twelfth beside it; the old dark's warden was of the eighth, and rats of the first lived beside
      him | the plan of the first dungeon, and the lead, 30 December (DR-619)
    How: acceptance: for every kind of site, each floor's leader is a level or so above the last, its keeper no more than
      three above whoever holds the way down beside him, and nobody on a floor more than three under its leader
    Spec: test/deep-gates.test.ts
    In: the gate of a makers' level
    Test: is held by a leader a level or so past the last, the keeper within three of it, and nobody far under
    Status: closed (30 Dec, first-deep-1230): one rule for all four kinds (src/world/deep/deep-danger.ts): a floor's leader is
      of the fourth level on the first and one more on each, or one under that where the kind is the more dangerous; the
      site's keeper two above it; the least on a floor three under it. The king of the barrow goes from the twelfth level
      to the eighth, and the slight leaders of the third floors are drawn from kinds that can be of the sixth
    When: M22-beta, World

  @OR-13788 @P1 @requirement
  Scenario: The page says which floor this is, who holds it, and what of it is found
    Wanted: "much clearer indication of floors, end bosses, treasure caches, ways down etc" | the owner, 30 December (asks/2026-12-30-deeper-and-more-kinds.md, DR-628)
    How: acceptance: on every floor the page names it as a floor and by its name; the Book lists the floors come to, with
      the leader (standing, beaten, or not met), the cache (found or not) and the way down (known or not); nothing unmet is
      given away; both clients draw it of one row, looked at in 390 and 1280
    Spec: test/floors-told.test.ts
    In: a floor of a dungeon
    Test: is said by its number and name, with who leads there, its cache and its way down as each comes to be known
    Status: closed (30 Dec, first-deep-1230): on every floor the page's head names it as a floor ("Dungeon, floor 2") and by
      its name, and so does the news of going down to it. The floors come to are listed, the lowest first, with the leader
      (standing, beaten, or not met yet), the cache (found, or not found yet) and the way down (where it is, or not found
      yet): in the Book's notes, and on the character's page where no journal is kept yet; the aside says the one the
      company stands on. Nothing unmet is given away: the Book's own note had named who holds the way down as the company
      first came to the floor, and no longer does. Both clients draw it of one row (Screen.floors), looked at in 390 and
      1280, painted and Spectrum (DR-618)
    When: M22-beta, World

  @OR-13901 @P3 @direction
  Scenario: A company wandered about a dungeon of ours by the keys, its fights fought by themselves
    Wanted: "a simple roguelike where you wander around a dungeon we've created with your party": hjkl on the map, foes that keep
      coming and are closed with unasked, levels gained and gear changed for the better by itself, and still the player's to
      change. A minigame, or a thing of the encyclopedia's; a tiny experiment, which is to crowd nothing out | the owner,
      30 December (asks/2026-12-30-a-wandering-dungeon.md)
    How: after the drawn floors (OR-13870) and fights fought alone (OR-13891), of which it would be the first other use; then
      one floor, one company, an hour's work to see whether it is any fun
    Status: duplicate of OR-13983 (30 Dec)
    When: later, Game

  @OR-13978 @P1 @requirement
  Scenario: A site has a building of its kind, made for the land it stands in
    Wanted: "make sure we actually are putting these structures into the world as well!" | the owner, 30 December
      (asks/2026-12-30-structures-by-principle.md; DR-665)
    How: a table of kinds by lands, each with its record of rooms, ways and things, from which both the plan and the
      places are made; the stately home first. Acceptance: a player comes to one from the first town by ordinary
      means, walks all of it, and finds a reason for having come; a country on a shore and one in a desert have no
      building alike
    Status: open (30 Dec): the stately home stands and is walked (OR-13733). The table is `landStructure` in
      data/generation/tables/places.json, with a temple in the creeks for a shore or a marsh (OR-13735), a forge for a
      mountain (OR-13736), a wood in rings for a forest (OR-13737) and a nave in a glacier for a land of frost (OR-13739),
      and a queen's tomb for a desert (OR-14030). A building is given to one country of a world at most, the countries
      gone through outward from the first by the seed and the map (test/small/land-structures). The works wait behind the
      stories already here (the lead, 31 December); the first temple waits for its three rooms that nobody can reach
    When: gamma, World

  @OR-13735 @P1
  Scenario: A temple of a wet land is gone through by the tide
    Spec: test/tide-bell.test.ts
    In: the temple in the creeks
    Test: is come to and left by the hour, and its bell rings when the water is let in to it
    Sources: OR-13735 (split from OR-13978, 30 December; DR-665)
    Status: closed (31 Dec): data/structures/tide.json and data/situations/tide-bell. Its four causeways are under water twice
      a day, and its great one is broken until the bell has rung for three days. One stands in a country with a shore or a
      marsh.

  @OR-13736 @P1
  Scenario: A forge in a mountain is gone through by working it
    Spec: test/smiths-beat.test.ts
    In: the forge in the mountain
    Test: is gone through by turning its floor, and by making the bridge that it lacks
    Sources: OR-13736 (split from OR-13978, 30 December; DR-665)
    Status: closed (31 Dec): data/structures/forge.json and data/situations/smiths-beat. Its floor turns to its four halls or
      to its four shops, never to both, and the bridge to its last hall is cast by going round the shops in order. One
      stands in a country with a mountain

  @OR-13737 @P1
  Scenario: A temple of a wooded land is gone through by the names of the dead
    Spec: test/named-wood.test.ts
    In: the wood where a tree is planted for each of the dead
    Test: is gone through by name, and opens to its own green wood
    Sources: OR-13737 (split from OR-13978, 31 December; DR-665)
    Status: closed (31 Dec): data/structures/grove.json and data/situations/named-wood. No wall in it is higher than a
      knee. The tree beside each gap of its rings lets by whoever greets it by its name, and the names are found in the
      wood; its last gap is opened by a green shoot of the ash that was felled there, or is hacked through. One stands in
      a country with a forest

  @OR-13739 @P1
  Scenario: A temple of a land of frost is gone through by one light
    Spec: test/one-light.test.ts
    In: the nave with one light
    Test: is gone through by where the light is left
    Sources: OR-13739 (split from OR-13978, 31 December; DR-665)
    Status: closed (31 Dec): data/structures/nave.json and data/situations/one-light. Carried, the light opens the doors of
      ice, and the lake in the nave will not bear it; left on a hook, it opens the doors that it shines on. It will wake
      one of the forty who sleep there, and no more. Two people ask for it who are both right, and nothing puts it
      right. One stands in a country of frost

  @OR-14030 @P1
  Scenario: A tomb of a desert land is gone through by weight
    Spec: test/queens-weight.test.ts
    In: the queen of the wells
    Test: is gone through by weight, a jar of sand for each of its stones
    Sources: OR-14030 (split from OR-13978, 31 December; DR-665)
    Status: closed (31 Dec): data/structures/pyramid.json and data/situations/queens-weight. Every stone in it hangs from a
      plate, and is up while something lies on the plate; a jar of sand will do, and each has to be carried in. Whoever
      lifts the gold off the last plate too lightly is shut in with it, and the one way that stands open then wants both
      hands. The old man at the door has written down who goes in for sixty years. One stands in a country of desert

  @OR-13738 @P2
  Scenario: The act that opens a way from a site's place has a row on the first coming
    Spec: test/small/four-seats.test.ts
    In: the resting page's four rows
    Test: keep a row for the act of a site's place that opens a way from it, on the first coming
    Sources: OR-13738 (the lead's reading of OR-13736, 31 December)
    Status: closed (31 Dec): each way not yet taken had a row before it, so that at the forge's turning floor the lever was
      in the words alone. It keeps its row as a prize seen does (FourSeats.works), and the ways that give theirs are
      behind More ways…

  @OR-13733 @P1
  Scenario: A great house is drawn and walked from one record
    Spec: test/stately-home.test.ts
    In: a building kept as a record
    Test: has in the world the rooms and the ways of its record, and no others
    Sources: OR-13733 (split from OR-13978, 30 December; DR-665, DR-668)
    Status: closed (30 Dec): data/structures/manor.json has 16 rooms and 22 ways, and is named among the sources of
      data/situations/stately-home, whose places and passages are read from it. The map inside the house is that record's
      plan (kyr-cartographer's StructurePlan): the last door is drawn shut until it is opened, and a hidden way is drawn once
      it is found. It stands off the edge of the first town's wild in every country that has the village, told of in the
      town or seen from there after dark, once the company has been below (test/wild-meetings). It is drawn as
      a house that is lived in (OR-13877)

  @OR-13979 @P2 @direction
  Scenario: Every kind of structure is another building on every land
    Wanted: "Each of the terrains could have a variation (desert temple = pyramid...)"; and of a first try: "These
      mostly just read as the exact same dungeon type against slightly varying backgrounds?" | the owner, 30 December
      (asks/2026-12-30-structures-by-principle.md; DR-665)
    How: five kinds on five lands in doc/design/2026-12-30-structures-by-principle.md, some seven of them drawn.
      Acceptance: shown in grey, any two are told apart by somebody who was told nothing
    Status: open (30 Dec)
    When: gamma, World

  @OR-13980 @P1 @requirement
  Scenario: A palace, a necromancer's tower and a temple garden stand in the world
    Wanted: "We could also think about 'paragon' structures (an eminent 'good' place like a palace, an 'evil' place
      like necromancer tower; but maybe also some 'neutral' places like a beautiful temple garden with fountains and
      statuary)" | the owner, 30 December
      (asks/2026-12-30-structures-by-principle.md; DR-665)
    How: drawn already; one of each at the most in a country; each with its people, a thing out of order, and
      something had nowhere else. Acceptance: each is come to and walked by a led life
    Status: open (30 Dec)
    When: gamma, World

  @OR-13984 @P1 @requirement
  Scenario: A great place is put together from great parts by an assembler
    Wanted: "the garden is just one 'macro-cell' that the temple assembler could pick as one of its major components"
      | the owner, 30 December
      (asks/2026-12-30-structures-by-principle.md; DR-665)
    How: a part fills whatever ground it is given and says nothing of its neighbours; an assembler has a principle,
      parts it must have and parts it may. Acceptance: over 200 keys no two temples have the same parts in the same
      places, each can be walked by PlanChecks, and each has its threshold and its last room
    Status: open (30 Dec)
    When: gamma, World

  @OR-13985 @P1 @requirement
  Scenario: Twenty stately homes are of one tradition, and no two are laid out alike
    Wanted: "Can we generate twenty stately homes that are recognizably part of the same architectural tradition but
      whose layouts differ substantially?" Small and enormous, poor and very rich; courtyards, detached kitchens,
      private chapels, concealed stairs, older wings | the owner, 30 December
      (asks/2026-12-30-structures-by-principle.md; DR-669)
    How: a tradition as a Deem grammar: what is always so, what goes by means, what is chance. Acceptance: twenty keys
      give twenty homes, each true to every rule of the tradition, no two with the same rooms in the same places; and
      a second tradition is told from the first by its plan alone
    Status: open (30 Dec)
    When: gamma, World

  @OR-13986 @P1 @direction
  Scenario: A ruin is a whole building to which things happened
    Wanted: "A ruin should ideally be the result of an architectural transformation, not simply an arrangement of
      broken walls": abandonment, fire, flood, another's use, collapse, a fortress made of it, built into another,
      taken by the forest | the owner, 30 December
      (asks/2026-12-30-structures-by-principle.md; DR-669)
    How: events as changes to the record of a building, in order, each leaving what it can be told by. Acceptance: one
      temple through eight events gives eight places that differ in their ways and not in their dress alone; a company
      who reads the traces finds one thing they would not have found
    Status: open (30 Dec)
    When: gamma, World

  @OR-13987 @P2 @direction
  Scenario: A monastery, a castle and an academy are places made of places
    Wanted: "I would love to see them recursively composed": a monastery with its temple, dwellings, gardens, stores
      and catacombs; a motte and bailey; an academy of several colleges; a first level with as much in it as three of
      these | the owner, 30 December
      (asks/2026-12-30-structures-by-principle.md; DR-669)
    How: after OR-13971 and OR-13984. Acceptance: each has fifty rooms or more, a principle at every size, and a
      second visit that goes elsewhere than the first
    Status: open (30 Dec)
    When: gamma, World

  @OR-13988 @P1 @requirement
  Scenario: What a plan shows can be walked, and nothing else can
    Wanted: "Are the passages represented in the map actually traversable? ... are there geometrically adjacent rooms that are
      correctly inaccessible from one another?" | the owner, 30 December
      (asks/2026-12-30-structures-by-principle.md; DR-668)
    How: the open floor of the drawing walked room by room, and what is found compared with the ways the place has.
      Acceptance: over 200 floors, both ways, with none wrong; and the same can be asked of any building
    Spec: test/floors-walked.test.ts
    In: two hundred floors as they are walked
    Test: go from room to room by their ways, and by nothing else
    Status: closed (30 Dec, plans-roles-1230): PlanWalked walks a floor on the mask it is painted by, and StructureWalked a
      building by its outlines and its mouths. Fourteen floors of the 200 were drawn untrue: rock now stands between what
      lies side by side and is not joined, and a way that goes over another is drawn as a bridge with a wall on either
      side. None of 200 is wrong now, whole or half known, and none of the 594 written by hand. The rest is OR-13876
    When: gamma, Instruments

  @OR-13876 @P1 @requirement
  Scenario: A bridge down, a door locked and a hidden way found are seen in the drawing and in the going
    Wanted: "Does a destroyed bridge sever access? Does a locked door remain a meaningful threshold? Can a character
      discover and subsequently use a concealed route?" | the owner, 30 December
      (asks/2026-12-30-structures-by-principle.md; DR-668)
    How: split from OR-13988. One life under the ground, the plan drawn before each event and after it, and the way
      tried both times; and a gate that asks StructureWalked of every building in data/structures. Acceptance: each
      event changes the drawing and the going together; no building is let in that is untrue
    Spec: test/ways-shut.test.ts
    In: a way that something happens to
    Test: is shut and open in the drawing as it is in the going, whether it falls, is locked, or is found
    Status: closed (30 Dec): a way that nobody can go along, and that has no door to be drawn shut, is drawn as its two
      ends with rock between, and whole again when it can be gone along. The same spec lets in no file of data/structures
      whose plan is untrue. A story with a place within one it is given is refused as it comes in where it may not have
      it there, and test/small/places-given holds every staging in the data to that. No building has a fallen way yet,
      so that is held of a floor under the ground alone. A shut stair and the look of a shut door are OR-13734
    When: gamma, World

  @OR-13734 @P2 @requirement
  Scenario: A door shut, and a stair that cannot be gone down, are seen to be shut
    Wanted: "Does a locked door remain a meaningful threshold?" | the owner, 30 December
      (asks/2026-12-30-structures-by-principle.md; DR-668)
    How: split from OR-13876. A door that stands open is painted with its leaf across the way, as a barred one is but for
      a thin bar; and a way off the floor that is flooded or barred is painted as one that is open. Acceptance: shown both
      of either, somebody who was told nothing says which is shut
    Spec: packages/kyr-cartographer/test/shut-ways.test.ts
    In: a way that nobody can go along
    Test: is seen to be shut where it is a way off the floor
    Status: closed (30 Dec, plans-free-1230): a door that can be gone through stands open, its leaf turned back; one that
      cannot is across its way with a beam or a lock on it; and a stair, a hole or a way out that is shut has two beams
      crossed over it, or a lid. A shut one in a side wall fills the gap from wall to wall
      (31 Dec). An agent that was told nothing, shown two floors with some doors open and some shut, took every open
      one for open and every shut one for shut, those in side walls at 78 to 88 in a hundred, where another had been
      55 to 75 sure before, and the locked wooden ones for locked; a bar it saw as something across, and could not name
    When: gamma, Instruments

  @OR-13983 @P2 @requirement
  Scenario: A wizard lives as long as they can in one great hall, casting by themselves
    Wanted: "a single level infinite autobattler mostly focused on evaluating the SRD spells and equipment and seeing
      what actually works effectively/is interesting to watch"; "can this wizard make it to level 20 this way?" | the
      owner, 30 December (asks/2026-12-30-a-plan-to-press-and-a-friday-game.md; DR-667). "single wizard running around a
      dungeon autocasting projectile attack … also with an area attack that fires occasionally, aura around the caster, and a
      signature move"; "each of these slots … configurable by 'charms'" | the owner, 31 December
      (asks/2026-12-31-a-row-a-classical-look-and-four-slots.md; DR-683)
    How: a small sword beside the hammer on the title page; one hall, one wizard, four slots and four charms (fork, echo,
      chain, mirror), eight spells or so, five kinds of foe that want different answers, gear worn or sold. The fight code
      is the game's own. Acceptance: three builds (many bolts, a burning ground, doubles of oneself) play unlike each other
      and each can win; a run is resolved with no page, from its key and its choices, to the same end; a thousand runs rank
      the spells of each level by how far they carry; and it is played for ten minutes by choice
    First: one very large hall, one mage and a practice dummy, for motion and targeting alone: walking, the view that
      follows, one bolt cast by itself, its range and its walls. No foe, level, charm or score until that is a pleasure
    Status: open (31 Dec): begun on Friday, 1 January 2027
    When: M22-beta, Game, beside the first hour and never before it

  @OR-13990 @P1 @requirement
  Scenario: A great place is written from patterns joined by their ports, in realms
    Wanted: "Use named connection points to compose subordinate templates" | the owner, 30 December
      (asks/2026-12-30-a-pattern-language-for-architecture.md; DR-670)
    How: the words realm, port, join, up, built and after beside the place forms; the castle, abbey, academy, town and
      deep of the trial are the examples. Acceptance: over 200 keys each, none wrong by PlaceChecks and none refused;
      100 different plans or more of each kind; a name wrongly written is refused with the names there are
    Spec: test/great-places.test.ts
    In: great places written from patterns
    Test: draw each kind by two hundred keys, in a hundred plans or more
    Status: closed (30 Dec, patterns-1230): the words are in src/topology/place-words.ts, and what befalls a place in
      place-events.ts; the five kinds and an abbey in ruin are data/generation/great-places.json, each drawn by 200 keys
      at the first asking, in 130 to 195 plans; and a place in no realm, or behind a hidden door and not secret, is
      refused (test/small/place-words; DR-653). Nothing in the world is written with them yet
    When: gamma, World

  @OR-13991 @P1 @requirement
  Scenario: A castle, an abbey, a campus and a town are laid out as themselves
    Wanted: "Keep metric geometry and graphical realization downstream of the authoritative topology" | the owner, 30
      December (asks/2026-12-30-a-pattern-language-for-architecture.md; DR-670)
    How: parts say how they stand: open ground with ranges about it, one wall with its gatehouse in it, a corridor the
      last resort, stairs that come up where they went down. The sketch stood 23 of 24 up, with 21 of 917 ways not
      drawn. Acceptance: over 200 keys each, every ground floor passes OR-13988, and somebody shown the plans in grey
      names the kind
    Status: open (31 Dec). The abbey is OR-13878, the campus OR-13881 and the castle OR-13887; the town is still to do
    When: gamma, Instruments

  @OR-13878 @P1 @requirement
  Scenario: An abbey is laid out as itself
    Wanted: "Keep metric geometry and graphical realization downstream of the authoritative topology" | the owner, 30
      December (asks/2026-12-30-a-pattern-language-for-architecture.md; DR-670)
    How: rooms that belong together are stood up together: four walks about a garth, two houses with the church between
      them, a garden with terraces over it, a court with its ranges, a gatehouse in the front. A passage is the last
      resort. Each kind of room has its own floor and walls. Acceptance: over 200 keys every room and way is there,
      true by OR-13988 on the ground and under it, and no passage is longer than 16 squares
    Spec: test/abbeys-stood.test.ts
    In: an abbey stood up from its rooms and what joins them
    Test: has every room and every way, by two hundred keys, and no passage that goes far
    Status: closed (31 Dec, plans-abbey): packages/kyr-cartographer/src/stand stands it up, told of each role by
      data/generation/stands.json; 200 of 200, the longest of them in a sixth of a second. One is kept as a
      record (packages/kyr-cartographer/test/structures/abbey.json). A forest country lays one of its own (OR-13879)
    When: gamma, Instruments

  @OR-13881 @P1 @requirement
  Scenario: An academy is laid out as itself, and no two of them alike
    Wanted: "Keep metric geometry and graphical realization downstream of the authoritative topology" | the owner, 30
      December (asks/2026-12-30-a-pattern-language-for-architecture.md; DR-670)
    How: colleges stand each about a court of its own, or with one side of it open: on a great court, along a walk, or
      on either hand of one. A gatehouse has one of four fronts. A stair goes up as well as down. Acceptance: over 200
      keys every room and way is there, true by OR-13988 on every floor, no passage is longer than 16 squares, and each
      plan and each front is met with at least fifteen times
    Spec: test/academies-stood.test.ts
    In: an academy stood up from its rooms and what joins them
    Test: has every room and every way, by two hundred keys, and no passage that goes far
    Status: closed (31 Dec, plans-academies): 200 of 200 (packages/kyr-cartographer/src/stand/block-quads.ts). What a room
      is called and holds in an academy is under kinds in data/generation/stands.json. One is kept as a record
      (packages/kyr-cartographer/test/structures/academy.json). A mountain country lays one of its own (OR-13885)
    When: gamma, Instruments

  @OR-13882 @P1 @defect
  Scenario: A name on a plan is in its own room or beside it, and rooms of a kind have one name between them
    Wanted: a name on a plan says which room it is of, and ten rooms alike are not a list | found by the lead, 31
      December, in the picture of an abbey
    How: a name goes outside the wall, nearer to its own room than to any other, or on that room's own floor; or it is
      left off until the company is there. Rooms told apart by a number alone are of a kind, with one name for the most of
      them that stand together. The company's own room, and one with a note on it, is named by itself
    Spec: packages/kyr-cartographer/test/ink-names.test.ts
    In: the names on the plan of a great place
    Test: stand each on its own floor, or outside the wall and nearer to its own place than to any other
    Status: closed (31 Dec, plans-academies): the church and the frater of an abbey had been named on the yard between
      them, two walks on the garth, and a mill-yard on the room with the hay. A cell stays without a name of its own even
      where somebody is in it, for now. The abbey's story may put somebody in one, and this is looked at again then
    When: gamma, Instruments

  @OR-13886 @P2 @defect
  Scenario: The name of a place nobody has come to does not stand where a room's own name should
    Wanted: a name on a plan says which room it is of | found by the plans helper, 31 December, in the picture of an
      academy at a phone's width
    How: about the company's own room, the places that its ways go on to are named first. Everywhere else the rooms on
      the plan are named before them
    Spec: packages/kyr-cartographer/test/ink-names.test.ts
    In: the names on the plan of a great place
    Test: are those of the rooms before those of where the ways go on to, but about the company
    Status: closed (31 Dec, plans-laid-academy): the great court of an academy had had no name but that of the chapel
      beyond it
    When: gamma, Instruments

  @OR-13883 @P2 @defect
  Scenario: A plan opens on a phone far enough out to show what is about the room the company is in
    Wanted: the rooms next to the one stood in are on the page | found by the lead, 31 December, in the picture of an
      abbey's gate at a phone's width
    How: a map handed over is as wide as the page and no wider, with at least 24 squares by 16 on it and names of its own
      size on a phone; the page's own plan draws no nearer than some twenty points to a square there. A room that nobody has come to
      is still only a name where its way goes
    Spec: test/maps-handed-over.test.ts
    In: a map handed over
    Test: is seen whole on a phone, with ground about what little is known
    Status: closed (31 Dec, plans-academies)
    When: gamma, Instruments

  @OR-13884 @P1 @defect
  Scenario: A plan turned on its side has every wall it had
    Wanted: a plan that is wider than it is tall is the same building on a phone | found by the plans helper, 31
      December, in the picture of an abbey at a phone's width
    How: the open ground among the rooms is turned with the rest of a plan. Acceptance: four quarter turns of a plan
      give the plan
    Spec: packages/kyr-cartographer/test/structure-plan.test.ts
    In: a floor of a building told as a record
    Test: is itself again after four quarter turns, the open ground among its rooms with the rest
    Status: closed (31 Dec, plans-academies): the ground had lain where it was before the turn, and taken the walls
      between the sisters' cells and those of their church
    When: gamma, Instruments

  @OR-13879 @P1 @requirement
  Scenario: A country lays a great building of its own, and the company goes through it
    Wanted: "maybe good to also make sure we actually are putting these structures into the world as well!" | the owner,
      30 December (asks/2026-12-30-structures-by-principle.md)
    How: a situation names how a kind is laid (data/structures/laid) where another names a record. It is laid by the
      country's key when the company first comes to its gate, and is then a building like any kept as a record.
      Acceptance: one is gone into from the road, somebody in it is talked to, every room gone to is on its plan, the
      same key lays the same one, and a game kept has it still
    Spec: test/abbey-laid.test.ts
    In: an abbey that a country lays
    Test: is no part of the world until its gate is come to, and is then gone through as it is drawn
    Status: closed (31 Dec, plans-laid): a forest country has an abbey, or the wood of OR-13737 (data/situations/abbey-road
      and great-abbey), with a porter at its gate and a prior in its church. Laying takes from a twentieth to a fifth of a second, once. The
      castle has a file beside data/structures/laid/abbey.json (OR-13888), and the town wants one once it stands
      (OR-13991)
    When: gamma, Instruments

  @OR-13885 @P1 @requirement
  Scenario: A mountain country lays an academy, and the company goes up to it and through it
    Wanted: "maybe good to also make sure we actually are putting these structures into the world as well!" | the owner,
      30 December (asks/2026-12-30-structures-by-principle.md)
    How: it is laid as an abbey is (OR-13879), by its own file beside the abbey's. Acceptance: somebody at its gate is
      talked to, and somebody in a room beyond its library, which is gone to by the ways on its plan; and both have a room to be
      in, whatever country it is laid in
    Spec: test/abbey-laid.test.ts
    In: an academy that a country lays
    Test: is gone up to and through, with somebody at its gate and somebody beyond its library
    Status: closed (31 Dec, plans-laid-academy): a mountain country has an academy, or the forge of the beaten sword
      (data/situations/academy-road and great-academy), with a porter at its gate and a chancellor beyond its second
      library. Its story is OR-13864's
    When: gamma, Instruments

  @OR-13887 @P1 @requirement
  Scenario: A castle is laid out as itself, with one wall about its wards and the keep at their head
    Wanted: "Keep metric geometry and graphical realization downstream of the authoritative topology" | the owner, 30
      December (asks/2026-12-30-a-pattern-language-for-architecture.md; DR-670)
    How: a ward is open ground, and what the household needs is built against its wall. The keep is at the head of the
      last ward, over a ditch where a bridge goes to it. The gate is at the foot. Acceptance: over 200 keys every room
      and way is there, true by OR-13988 on every floor, with no passage; and each of three ways to come to the keep is
      met with at least forty times
    Spec: test/castles-stood.test.ts
    In: a castle stood up from its rooms and what joins them
    Test: has every room and every way, by two hundred keys, and no passage at all
    Status: closed (31 Dec, plans-castles): 200 of 200 (packages/kyr-cartographer/src/stand/block-wards.ts and
      block-ranges.ts), a tenth of a second each. The crawl from the foot of the keep goes down through its floor and
      out of the building
    When: gamma, Instruments

  @OR-13888 @P1 @requirement
  Scenario: A marsh country lays a castle, with a way in that is watched and another that is not
    Wanted: whoever goes in by the gate is seen and spoken to, and by the crawl is not, and the world knows which it
      was | the lead, 31 December, for the owner's "maybe good to also make sure we actually are putting these
      structures into the world as well!" (asks/2026-12-30-structures-by-principle.md)
    How: it is laid as an abbey is (OR-13879). The serjeant of the gate writes the company in his book. A search of the
      ground before the gate finds a crawl to the foot of the keep. Acceptance: each way in is walked from one kept
      game, and the lookout, the castellan and the serjeant each speak by which it was
    Spec: test/abbey-laid.test.ts
    In: a castle that a country lays
    Test: has a gate where whoever comes in is written down, and a keep whose top shows the country
    Status: closed (31 Dec, plans-castles): data/situations/castle-road and great-castle. A marsh country has a castle, or
      the tide bell. It has no story yet, and nobody is the worse for having come in unseen
    When: gamma, Instruments

  @OR-13889 @P1 @requirement
  Scenario: The country is seen from the top of a castle's keep, and more is known of it from there
    Wanted: from the top something is learnt of the country that is not to be had below, a way or a place shown on the
      map | the lead, 31 December
    How: a building says which of its rooms is a lookout over the country (data/rules/discovery.kyr), and the country writes
      what is seen from there as it does for its own heights (src/world/region-sights.ts): what is within two hexes,
      each site by its name and with the way to it. Where no site is in sight, the lookout tells of the nearest. The
      map opens there though the top is the whole of its floor (src/frame/plan-told.ts), and the country is one press on
    Spec: test/abbey-laid.test.ts
    In: a castle that a country lays
    Test: has a gate where whoever comes in is written down, and a keep whose top shows the country
    Status: closed (31 Dec, plans-castles)
    When: gamma, Instruments

  @OR-13860 @P1 @requirement
  Scenario: The great abbey has a story, told by going through it
    Wanted: "use at least five of its rooms, so that going through the building is the story; turn on a choice between two
      people who are both partly right, and not on a grief put right; leave something in the world that is seen on a second
      visit" | the lead, 31 December (OR-13879's abbey had a porter and a prior with a few lines each)
    Spec: test/abbey-laid.test.ts
    In: the lock of the abbey
    Test: is found by going through the building, and hung on the gate is read there by whoever comes
    Test: laid away again, it leaves a lamp at the gate and a white leaf in the book
    Test: is led to by the page from the gate, and what is to be done with it is led to either way
    Status: closed (31 Dec, abbey-tale-1231): data/situations/great-abbey/lock.kyr. The porter's black key opens nothing. The
      gate, the cloister, the vestry, the church and the crypt each tell a part of what was locked with it once, and the
      frater keeps a sign of it. The copyist would hang the lock on the gate, and the prior would lay it away; what is
      seen at the gate, in the cloister and in the frater from the next day is as it was given, and it is heard of at the
      next inn. Its rooms are bound by their kinds (called, data/structures/laid/abbey.json), in whatever plan
    When: gamma, World

  @OR-13864 @P1 @requirement
  Scenario: The great academy has a story, of fourteen letters that somebody below cannot read
    Wanted: "Take it from the letters … whether the brother is still there to be found, is yours to decide. The terms are the
      abbey's: rooms by kind and never by a seed's names, a choice between two people who are both partly right, and
      something left that a second visit sees" | the lead, 31 December
    Spec: test/abbey-laid.test.ts
    In: the fourteen letters of the academy
    Test: are taught from the first of them, and a page of leaning letters is pinned up by the gate
    Test: are read out, all of them, and hang on the wall in their order for whoever comes in
    Test: are led by, from the gate through the rooms that he learned them in, until both have been heard
    Test: are asked after by the brother, of a company that has come up to the academy first
    Status: closed (31 Dec, academy-tale-1231): data/situations/academy-road/road.kyr and great-academy/letters.kyr. The
      innkeeper below cannot read, and has kept every letter that a brother sent down. The first is the letter A, forty
      times over. The gate, the kitchen, the library and the hall tell how he learned his letters and sent each home as
      he had it. He would have them taught, and the chancellor would have them read out tonight, since his eyes are
      failing. Either is done at the inn; the gate, the hall and what is said in both are changed by it, and it is heard
      of at the next inn. A company that comes to the academy first is sent down by him to ask whether the letters come
    When: gamma, World

  @OR-13880 @P2 @defect
  Scenario: A building in a country has one mark on its map, at its own hex
    Wanted: the map of a country marks a building once, where it stands | found by the plans helper, 31 December, in
      the picture of an abbey
    How: the hex of a building that a story brought is that of its way in. Its rooms are not marked on the country's map
      one by one, and the map handed over from inside is the building's own plan. Acceptance: from within, the map of
      the country says that the company is at the building, and marks no room of it
    Spec: test/abbey-laid.test.ts
    In: an abbey that a country lays
    Test: is no part of the world until its gate is come to, and is then gone through as it is drawn
    Status: closed (31 Dec, plans-laid): every room gone into had been a mark about the middle of the wild country, for
      tide-bell and smiths-beat as well, and the map handed over was the country's (LandModel, PlayMaps)
    When: gamma, Instruments

  @OR-13992 @P1 @requirement
  Scenario: A ruin can be read: what is missing is where the tradition says
    Wanted: "inferring from previous explorations that there ought to be another chamber beneath the central shrine.
      They excavate. And they're right." | the owner, 30 December (asks/2026-12-30-a-pattern-language-for-
      architecture.md; DR-671)
    How: a table by tradition of what each room gives and wants, kept when a place is made. Acceptance: two shrines
      whole and one a ruin, of one tradition, within one country; the ruin's founder can be dug for with no word from
      the page that it is there; and a blind player finds it from the other two
    Status: open (30 Dec): the table is there (data/generation/traditions.json; src/topology/place-traditions.ts; DR-654),
      and is kept by whatever is built by it: 200 keys each of a shrine, a hall and a library in two traditions are told
      apart by the plan alone, and what an abbey in ruin goes without is named (test/great-places; test/small/place-words).
      Left: all of it in play, the two shrines and the ruin in one country, the digging, and the blind player
    When: gamma, World

  @OR-13993 @P1 @requirement
  Scenario: What is offered in a great place goes by its realms
    Wanted: "It can fundamentally improve the intelligibility of the action menu" | the owner, 30 December (asks/2026-12-30-a-pattern-
      language-for-architecture.md; DR-670)
    How: ways are grouped by the realm they lead to, and Back goes to the realm about this one. Acceptance: in none of
      the five kinds over 200 keys is a player offered more than four intentions, wards and squares among them
    Status: open (30 Dec)
    When: gamma, Game

  @OR-13994 @P2 @direction
  Scenario: What befalls a building changes its plan, by time or by the player's hand
    Wanted: "Transformations should alter architecture, traversal, use and relevant world state" | the owner, 30
      December (asks/2026-12-30-a-pattern-language-for-architecture.md; DR-672)
    How: the events as changes to a kept plan; ten are written in the trial. Acceptance: a place burned, held and dug
      out in one game keeps every room's name; the ways a player can go are those of the changed plan after a save is
      taken up again; and somebody in the world speaks of what was done
    Status: open (30 Dec)
    When: gamma, World

  @OR-13995 @P2 @direction
  Scenario: A deep of several peoples, with frontiers, is come back to
    Wanted: "A persistent multilevel dungeon with alternative routes, distinct regions and recognizable frontiers of
      progress" | the owner, 30 December
      (asks/2026-12-30-a-pattern-language-for-architecture.md; DR-672)
    How: after OR-13973 and OR-13990. Acceptance: three regions, two ways in, and a short way opened from within; a
      second visit starts elsewhere than the first; and one frontier has moved because of what the player did
    Status: open (30 Dec)
    When: gamma, World

  @OR-14074 @P2 @requirement
  Scenario: Once a great building's story is done, the page has a way straight out of it
    Wanted: "what the page could offer once the choice is made (a way straight out, as other places have)" | the lead, 31
      December (the great abbey, walked by the page after its lock was given up: some forty presses through rooms with
      nothing to be done in them, before the page led out by the gate)
    How: a site's way out is one journey, gone room by room and stopped by whatever happens on it (src/presentation/
      compass.ts), and is one of the four where nothing before it has more claim to the place. Learn first why it was
      not in the abbey. Rooms not yet seen are a reason to stay while the building's own story is under way, and none
      once it is done. Acceptance: from each of the rooms that the choice may be made in, in five countries' abbeys,
      the way out is on that page, and brings the company to the gate at one press; before the choice no page changes
    Status: open (31 Dec)
    When: gamma, World

  @OR-14119 @P2
  Scenario: The sword on the title page opens the arenas, to be chosen and looked over
    Spec: test/small/arena-named.test.ts
    In: an arena pointed at
    Test: answers by its room from far off, and by the pillar or the shelf from near
    Sources: OR-14119 (the owner, 31 December: "go ahead and add a sword icon, and just make it an arena
      selector/inspector for now"; "especially important to be able to _zoom in_ and out of the map smoothly"; "we could
      put a commoner in there for now with no actions"; asks/2026-12-31-the-map-asks-the-world.md; DR-686)
    Status: closed (31 Dec): web/arenas, a page of its own with one arena in it, the hall of the last king. Its pictures are
      drawn as the site is built and kept by what they are drawn from (scripts/arenas/kept.ts); the title asks for none of
      them. Come to and left by mouse, keys and touch in test/encyclopedia-press-browser; brought near and far, and
      walked in, in test/small/arena-lens and arena-walk; point for point on the screen in test/arena-canvas-browser. What is done there, by E and by a blow, is OR-14145; the mage and the dummy are OR-13983

  @OR-14141 @P2 @requirement
  Scenario: A shelf the map drew for itself is asked about, and the world says what is on it
    Wanted: "pass _back_ to Deem/world assembler and _ask_ for the generation of a collection of books or items to fill the
      container"; "the world engine can choose whether or not to integrate those items in any deeper way" | the owner, 31
      December (asks/2026-12-31-the-map-asks-the-world.md; DR-686)
    How: one door, given the thing's name, kind, room, use, age and theme, and answered by key from Deem's tables: first a
      shelf, a crate and a tomb. Described, then told, then taken up, and only the world moves a thing on. Acceptance: the same
      shelf answers the same in every client and after a reload; nothing is drawn for what is not looked at; two libraries of
      different ages hold different books; one book taken up is carried off and is gone from its shelf, with nothing else on the
      floor moved; a card promises no find
    Status: open (31 Dec): the described card is OR-14121's; left are the card on the page (OR-14119), and told and taken up
    Next: 1. Measure what a module brought in by Campaign.install costs in the middle of a life; all below waits on that.
      2. Told: what somebody says of a shelf is kept with the life, by the shelf's name, and the card says it from then on.
      3. Taken up: a small module of the book's kind, the book, its room and the act of reading it, as antique-books.kyrt
      writes them, brought in by that door, with a step of its own in the life's record, so that a replay has it at the same
      place. The card leaves out a spine whose book is in the world. Only the world takes a thing up, and for a reason:
      somebody asked for it, or a story wants it. Opening a card never does
    When: M22-gamma, World

  @OR-14319 @P1 @requirement
  Scenario: Nearly every spell is drawn by one grammar, read from what the spell is
    Wanted: "a coherent visual grammar for effects so that we can model almost all spells quickly (and then refine)" | the owner, 1 January
      (asks/2027-01-01-a-grammar-of-effects-and-beasts-in-the-round.md; DR-714)
    How: shape, substance, moments and measure, from the spell's school, descriptors, range, targets and harm. Acceptance: of the spells of the
      catalogue, nine in ten are drawn by the rule alone, and a book plays any of them at a press and counts the rest; of twenty shown with
      no names, somebody who has not seen them says of most what they are made of, where they go and whether they harm; the hall's own
      spells and its foes' blows are drawn by it, and by nothing else
    Status: open (1 Jan)
    When: M22-beta, Game

  @OR-14320 @P1 @requirement
  Scenario: Most beasts are made in the round from their kind of body and its measures
    Wanted: "simple 3-space models for most beasts and enemy types" | the owner, 1 January
      (asks/2027-01-01-a-grammar-of-effects-and-beasts-in-the-round.md; DR-714)
    How: a dozen kinds of body, each with its bones, its gait, a blow and a fall, and measures read from the creature's type and size, as the
      figure's and the rat's are (web/arenas/figure). Acceptance: of the books' creatures, eight in ten are made with no line of their own, and a
      page turns any of them about; thirty are told apart by their outline alone; the hall's rat, kobold and ogre are of them, and a
      hundred cost what a hundred rats do
    Made so far: web/arenas/beasts. Bodies on four legs and on two, birds and bats, and serpents and worms (beasts.json), one pair of wings
      for whatever has them (wings.ts), and people, who are the figure in the round by their people's measures, hair and arms
      (peoples.json); which of them a creature is made as is read from its name, type, size and blows (rule.ts, kin.json), and it is
      drawn well only if it has what it is known by (test/beasts.test.ts). Of the books' 445, 172 well and 97 passably; of the game's
      own 142, 62 and 42. A page from the arenas' own list (/arenas/beasts) has all of them on one sheet, whole or in outline,
      and turns any one about, with the creatures made as it is (test/beasts-browser.test.ts).
      The workshop (bun scripts/models/build.ts) draws every model in six poses. Both human builds share their clothes,
      grips and stance (DR-748, test/beasts.test.ts). The body count includes the shoulders (test/small/figure-mesh.test.ts)
      Nine heads take their measures, colours and details by sitting id. Each can be turned beside its painting and
      tried at either end of each measurement. The irises meet the whites and the beards follow
      the moving jaw from the lower lip to the throat (DR-769, DR-770, DR-764, test/beasts.test.ts)
      At three quarters the far eye meets the field on either side (DR-766, test/beasts.test.ts)
      The shoulder rounds into the arm. The facings and undersleeves meet along shared seams
      (DR-767, test/beasts.test.ts, test/small/figure-mesh.test.ts)
      A short skirt turns with the knees. The back of a robe lifts over the returning boot
      (DR-768, test/beasts.test.ts). The cloak clears the coat through a stride (test/figure-cloak.test.ts)
      The dressed human keeps 1,200 triangles or fewer with a cloak, weapon, shield and charm.
      The thumb joins the palm. The fingers turn around the haft and clear the guard through a stroke
      The wrist stays at the end of the forearm and the blade keeps its length between poses
      (DR-760, DR-762, DR-763, DR-765, test/small/figure-mesh.test.ts, test/beasts.test.ts, test/small/figure-carried.test.ts)
      The two human builds and the nine sitters stand close to eight heads tall, measured without
      hair, hats or boots on the common rest pose (DR-761, test/beasts.test.ts)
    Status: open (1 Jan)
    When: M22-beta, Game

  @OR-14312 @P1 @requirement
  Scenario: A city is planned from a key, and its quarters differ in their grain
    Wanted: "dense and rich cities with rivers and bridges, meaningfully different quarters" | the owner, 1 January
      (asks/2027-01-01-out-through-the-gate.md; DR-713)
    How: a large grid of wards (DR-715): each cell's use, wealth, height, water and age are read from its place and its neighbours, and its
      blocks and levels follow; two cells agree on their shared edge first. Acceptance: of two cities from two keys neither is the
      other's copy; every door is reached from every gate; somebody shown a piece of each of six wards with no names tells them apart
    Status: open (1 Jan)
    When: M22-beta, World

  @OR-14321 @P1 @requirement
  Scenario: A ward stands in levels, whose ways cross over one another and are all walked
    Wanted: "very clear architectural structure of multiple overlapping z-levels of bridges and overpasses" | the owner, 1 January
      (asks/2027-01-01-a-city-on-the-grid.md; DR-715)
    How: water, quay, street, raised walk, high bridge and roof, in the grid's own record of a building. Acceptance: each level is reached
      on foot from each other with no page between; from a high bridge three levels under it are seen, each deeper in the fog and
      shifting as one walks; what is overhead is held up by something, and thins for whoever goes beneath it
    Status: open (1 Jan)
    When: M22-beta, World

  @OR-14313 @P1 @requirement
  Scenario: Buildings stand up: walls, storeys, roofs, towers and spires, from the street and from far over it
    Wanted: "castles with tall walls and spires" | the owner, 1 January
      (asks/2027-01-01-out-through-the-gate.md; DR-713)
    How: a theme of the one grid (DR-715), in the hall's own way of seeing, with their shadows; a roof thins for whoever goes in under it.
      Acceptance: the castle has its outside, made from the plan of its wings; the palace's ward is drawn at sixty frames a second
      on the owner's kind of card, from the whole down to one door with no jump
    Status: open (1 Jan)
    When: M22-beta, World

  @OR-14314 @P1 @requirement
  Scenario: The city lies on a table, and shows which patterns made it
    Wanted: "give me a tool for starting to see how our city-building and architectural patterns are fitting together" | the owner, 1 January
      (asks/2027-01-01-out-through-the-gate.md; DR-713)
    How: the whole, zoomed smoothly to a street, and walked in at a press; each layer of the plan shown and hidden; what is pointed at says its
      pattern, its quarter and what it was made from; another key, another city. Acceptance: it opens from the arenas' own list, and a
      fault seen there is copied out in one press with the key and the place
    Status: open (1 Jan)
    When: M22-beta, World

  @OR-14337 @P1 @requirement
  Scenario: A place can be looked at from the eyes of whoever stands in it
    Wanted: "what the world would look like from the character's perspective" | the owner, 1 January (asks/2027-01-01-a-city-on-the-grid.md)
    How: a tiny experiment, when the finished bay of the quay stands (DR-724): the same record, solids and lights of the one engine, with the eye
      put at the head's height, looking the way the figure faces. To learn: what the drawing leaves out because it is never seen from above
      (ceilings, undersides, far walls), what it costs on the card, and whether it makes one want to stay. Acceptance: one key goes into it
      and out again in the bay, and the owner has looked about; then it is kept or dropped
    Status: open (1 Jan)
    When: M22-beta, World

  @OR-14331 @P1 @requirement
  Scenario: The upper floors of a city are places laid out for themselves, and no wall is pulled up from a footprint
    Wanted: "_construct_ the vertical space using layers" | the owner, 1 January (asks/2027-01-01-a-city-on-the-grid.md; DR-723)
    How: the record of a place refuses a building higher than a storey over ground that can be walked, unless a terrace, gallery, balcony, bridge or
      court breaks it there. Acceptance: on the quay every level has its own shape, use and through way, with two ways on to it or more; one can
      cross the quay from end to end without touching the ground; shown one level alone, somebody can say what is done there
    Status: open (1 Jan)
    When: M22-beta, World

  @OR-14329 @P1 @requirement
  Scenario: A length of harbour quay is laid out by its work, and is told for a harbour at a glance
    Wanted: "a real harbor or palace economy" | the owner, 1 January (asks/2027-01-01-a-city-on-the-grid.md; DR-722)
    How: a ship, a crane, a weigh floor, three stores, a cooper's yard, fish steps and the foot of the cart road, on forty squares by thirty.
      Acceptance: a still at play scale from anywhere on it shows three kinds of work that somebody told nothing can name; no more than a
      quarter of it is bare paving; the ship or the crane is always in view; the owner likes walking there
    Status: open (1 Jan)
    When: M22-beta, World

  @OR-14328 @P1 @requirement
  Scenario: The people of a town do work that others wait on, and whoever plays can help, hinder or follow it
    Wanted: "give them useful things to do" | the owner, 1 January (asks/2027-01-01-a-city-on-the-grid.md; DR-721)
    How: places and things offer work, people take it, and goods are moved and counted. Acceptance: in the town at the gate a fish goes from barge
      to stall to kitchen by three pairs of hands; every walk has an end one can name; stop the porter, and the stall runs out and its keeper
      comes to see why; carry the basket up oneself, and somebody thanks one for it; who has watched for a minute can say what three people do
    Status: open (1 Jan)
    When: M22-beta, World

  @OR-14327 @P1 @requirement
  Scenario: What is looked at most in the hall and the town has each been made with care, alone, and liked
    Wanted: "a similarly careful treatment of _most_ elements" | the owner, 1 January
      (asks/2027-01-01-the-book-of-spells-is-rough.md; DR-720)
    How: in DR-720's order, each on the stage it is played on, filmed beside the last one, its faults named and mended. Acceptance: for the
      missile, a foe struck, a foe's death, the rat, the walk, the floor, and a wall, a roof, paving and water of the town, a film or a still
      that the owner has seen and found at least okay, and its cost on the card beside it
    Status: open (1 Jan)
    When: M22-beta, World

  @OR-14326 @P2 @requirement
  Scenario: A city is made from patterns of every scale, each of them first built by hand and liked
    Wanted: "slowly start building up a _pattern language_ of forms at different scales" | the owner, 1 January
      (asks/2027-01-01-a-city-on-the-grid.md; DR-719)
    How: each pattern says its scale, what it needs beside it and what it gives, in the shape of DR-670. Acceptance: three patterns or more read
      out of the town at the gate make a second ward that is another place and is liked when walked; the palace and the water each have a
      ward that suits them; a temple precinct or a palace is laid out by the work done in it
    Status: open (1 Jan)
    When: M22-beta, World

  @OR-14322 @P2 @requirement
  Scenario: A great place has a map from far over it, by which one finds the way
    Wanted: "the freeform map as a city overview" | the owner, 1 January (asks/2027-01-01-a-city-on-the-grid.md; DR-716)
    How: drawn from the same large grid as its wards: plain blocks in rows, with walls, gates, water, bridges, great roofs and spires standing
      out. Acceptance: every gate and bridge on it is come to on foot; a press on a part goes down into it; whoever has not seen it before
      finds the castle, the market and a way out of the city within ten seconds; a stately house with its park, farms and hills is
      made by the same rule
    Status: open (1 Jan)
    When: M22-beta, World

  @OR-14315 @P1 @requirement
  Scenario: The gatehouse is two great towers and a bridge over the road, out of doors
    Wanted: "I imagined that being much larger (and honestly mostly outdoors, ie part of the castle exterior too)" | the owner, 1 January
      (asks/2027-01-01-out-through-the-gate.md; DR-713)
    How: the bridge joins the towers over the gate, the wall is walked on from both of them, and the city is seen from its top. Acceptance: under
      it, over it and along the wall are gone by foot with no page between, and the road goes on out of the gate into the quarter
    Status: open (1 Jan)
    When: M22-beta, World

  @OR-14316 @P2 @requirement
  Scenario: The air of a place is its own: smoke, ash, fog and leaves
    Wanted: "ash and fog and smoke and leaves etc" | the owner, 1 January
      (asks/2027-01-01-out-through-the-gate.md; DR-713)
    How: read from the plan: a hearth smokes, a forge sheds ash, the river breeds fog, a garden its leaves. Acceptance: a quarter is known by its
      air from far off; it gives way first where frames are short; nothing flashes (test/small/no-flash)
    Status: open (1 Jan)
    When: M22-beta, World

  @OR-14146 @P2 @requirement
  Scenario: The king's messenger carries letters out from the throne, each further than the last
    Wanted: "a simple messenger game could be fun to let me explore and review the props and layouts/designs -- you start at the
      king's throne" | the owner, 31 December (asks/2026-12-31-the-kings-messenger.md; DR-689)
    How: a letter names its bearer's errand in words and is given by hand; five letters within the hall and the library first,
      then a wing at a time, the gate, the city's quarters, the fields. A key keeps a note of what is faced. Acceptance: the five
      are carried by somebody who has not seen the plan, with no arrow and by asking; each leads to a room not yet entered; a
      note names the thing it was made of, and the list is copied out in one press; where the drawing ends is a barred door that
      says so; it is walked from the throne to the last room with no page between
    Status: open (31 Dec)
    When: M22-gamma, Game, after a passage leads on (OR-14145) and the library stands (OR-14143)

  @OR-14143 @P2 @requirement
  Scenario: The great hall's passages open into the wings of its castle, one wing at a time
    Wanted: "make the passage connect to other wings of the castle? Slowly start opening it up?" | the owner, 31 December
      (asks/2026-12-31-the-map-asks-the-world.md; DR-686)
    How: one floor, joined by the ports of the pattern language (OR-13990): a gallery and a library to the east of the hall; then
      the kitchens and stores, a chapel, a cloister with a garden, the lodgings, a gatehouse. Acceptance: a commoner walks from the
      throne to a shelf of the library with no page between; every opening drawn can be gone through and no other (DR-668); a
      wing added moves no wall that was there; each wing is told from the others from far off, with its name covered; the
      whole is zoomed as smoothly as the hall alone; a door can be shut for a fight
    Status: open (31 Dec)
    When: M22-gamma, World, after the hall of three squares

  @OR-14145 @P2 @requirement
  Scenario: What stands in the hall is used with one key and struck with another, and flies, breaks and lies where it fell
    Wanted: "handle `e` to interact (or just show flavor text/description of an item if no interaction"; "pressing ` ` to deal
      damage"; "show their hp and make them part of some crazy ragdoll physics" | the owner, 31 December (asks/2026-12-31-the-map-asks-the-world.md; DR-683)
    How: loose things are painted apart from the floor and are small rigid bodies on its plane; each has the rules' figures for an
      object of its size and make. Acceptance: a passage leads to another arena and back, by the key and by walking; a barrel
      struck slides, knocks over a stool and breaks, its pieces staying; an outlined thing shows how much is left of it; the
      same key and presses end the same with no page; how many bodies can move at once within a frame is measured and said
    Rats: "put some little rats in there with him" (the owner, the same evening): six or eight, by the rules' own figures, that
      keep to the walls, scatter, creep back and nip; he falls at none of a commoner's hit points, and wakes by the throne
    Status: open (31 Dec)
    When: M22-gamma, Game, before the mage of OR-13983

  @OR-14147 @P2 @requirement
  Scenario: A stair in the hall goes down into a dungeon, whose floors are the game's own
    Wanted: "make a dungeon he can descend into" | the owner, 31 December
      (asks/2026-12-31-the-map-asks-the-world.md; DR-683)
    How: a bridge from the game's floor plans to the form an arena has, so that any floor of a life can be walked and looked over;
      one floor first, then a stair down from each, by key. Acceptance: down and up again by stairs that meet; every way drawn
      can be gone, on fifty floors; a floor is seen within a second of the stair; rats are there; no floor is stored on the site,
      if the page can draw one in time
    Status: open (31 Dec)
    When: M22-gamma, Game and World, with OR-14145

  @OR-14144 @P3 @requirement
  Scenario: Whoever walks in the hall is a person, clothed and breathing, and a few others are there
    Wanted: "the human figure could be refined a bit"; "variations in clothing, letting them breathe slightly, articulating the
      rigging"; "put some _very simple_ npcs around" | the owner, 31 December (asks/2026-12-31-the-map-asks-the-world.md; DR-683)
    How: a figure from a key, a pose and a time, its clothes a few plain values. Acceptance: feet that are down do not slide, in
      any direction; twenty people from twenty keys stand apart at the size they are on screen; five are in the hall with
      something to do, give way, and look round at whoever comes near; still where less motion is asked for, but for walking
    Status: open (31 Dec)
    When: M22-gamma, Game, after OR-14145

  @OR-14121 @P2 @requirement
  Scenario: A shelf, a crate and a tomb say what they hold, by the name each has
    How: Contents.of (src/world/contents.ts) takes the thing's name, kind, room, use, age and theme as plain values, and
      answers from Deem's tables (data/generation/scenes/contents.json) by that name, with no world and nothing kept
    Spec: test/contents.test.ts
    In: what a thing holds that the map drew for itself
    Test: is the same for the same thing whenever it is asked, and another for the shelf beside it
    Test: is fitted to its age: two libraries of different ages hold different books
    Test: is whole sentences with every name set in, no title twice on a shelf, and no find promised
    Test: has words of its own on every tomb of a floor, the same whatever order the tombs are named in
    Test: is nothing for a kind that the world has no answer for yet
    Status: closed (31 Dec, shelf-1231 and shelf-stones-1231): whoever asks of a tomb names the tombs of its floor with it
      (Asked.tombs), and no two have the same words while there are words left

  @OR-14116 @P2 @requirement
  Scenario: A dozen great arenas, each playing unlike the others
    Wanted: "prep for survivor: make us a bunch of huge arena levels of different kinds" | the owner, 31 December
      (asks/2026-12-31-a-metropolis-and-arenas.md; DR-685)
    How: written as the great places are, for the survival game (OR-13983): a hundred squares across or more, with where one
      can stand and what stops a bolt as plain values. Acceptance: each says in a line what it asks of whoever fights there;
      none has a corner that cannot be reached or a place where nothing can reach one; laid out in under a second; a sheet of
      the twelve can be told apart at the size of a thumb
    Next: the great hall in three squares side by side, with a huge tree in the middle one, its branching grown and not
      repeated, and a crown that thins to be seen through when somebody is beneath it (the owner, 31 December;
      asks/2026-12-31-the-map-asks-the-world.md)
    Status: open (31 Dec)
    When: M22-gamma, World

  @OR-14148 @P2 @requirement
  Scenario: Whoever walks in the hall is lit by its fires, throws a shadow from them, and goes through its mist
    Wanted: "think about shadows and fog; and really anything that could add verisimilitude" | the owner, 31 December
      (asks/2026-12-31-shadows-and-fog.md; DR-690)
    How: in this order, each shown to the owner: the figure tinted by the light where it stands, its sun's shadow and the one each
      near fire throws; the hall's pillars cutting the fires' light, by outlines that sight can use after; mist low in the court with
      the tree, that parts about whoever walks; then dust, coloured light, footprints and leaves. Acceptance: a step behind a pillar
      darkens the figure; its shadow turns about it as it passes a fire; it is found at a glance everywhere in the hall; the whole
      keeps sixty frames a second on this machine with sixteen fires; at less motion all is still
    Status: open (31 Dec)
    When: M22-gamma, Game and World, with OR-14142

  @OR-14149 @P2 @requirement
  Scenario: A crystal stands at each point of the great hall's star, and touching one chooses a class
    Wanted: "a colored crystal at each point of the star in the throne room and it lets you choose a class" | the owner, 31 December
      (asks/2026-12-31-a-crystal-for-each-class.md; DR-691)
    How: with E (OR-14145) and the fires' light (OR-14148): the crystals stand and glow, dark ones too; one that is faced says whose
      it is and its slots; E dresses and arms the figure. Acceptance: every class of the rules has its point; only a class that can be
      played is lit; the figure is told for its class at the furthest zoom that is played at; the mage's opens the wizard of OR-13983
    Status: open (31 Dec)
    When: M22-gamma, Game and World, after OR-14145

  @OR-14180 @P1
  Scenario: The fires, the shadows and whoever walks are drawn by the arena's page and by nothing else
    Spec: test/small/arena-painters.test.ts
    In: whoever draws an arena
    Test: is the plain painter until the other is asked for, and again when it is put off
    Sources: OR-14180 (the owner, 31 December: "all this should just be the one engine if we can"; asks/2026-12-31-one-engine-and-a-pool.md;
      DR-692): one canvas, one camera and one walker; the hall burns and lights whoever walks at /arenas/, once X is pressed; and with no
      WebGL, or the card lost, the hall is still walked
    Status: closed (31 Dec): web/effects/hall-painter.ts, chosen by web/arenas/arena-painters.ts. An arena begins on the plain
      canvas, until the hand feels no slower with all of it on

  @OR-14150 @P2
  Scenario: Whoever is walked is drawn in the round in the hall, and a hundred cost what one did
    Spec: test/small/arena-shown.test.ts
    In: what stands loose in an arena
    Test: is somebody by the card where it has their body, and else by their own hand
    Sources: OR-14150 (the owner, 31 December: "what it's like with 100 characters onscreen"; DR-697): with X pressed, the figure of
      /arenas/figure/ stands, runs, strikes and falls in the hall, in its firelight and its water, dressed as its calling is
    Status: closed (31 Dec): web/arenas/figure/figure-played.ts, on the sheet of web/effects/figure-sheet.ts. On the owner's kind of
      card a frame with a hundred of them is 1.6 ms of script, where one drawn by hand was 1.4; a key is seen no later. The rats are
      bodies too (rat-mesh.ts), two hundred and forty at 2.6 ms. Whoever is seen with effects off is still drawn by hand

  @OR-14181 @P2 @requirement
  Scenario: The moon court's floor is a still pool that holds what stands about it
    Wanted: "Now maybe just a reflecting pool" | the owner, 31 December (asks/2026-12-31-one-engine-and-a-pool.md; DR-692)
    How: a round basin with a rim from the plan; water as a substance of the effects' language, that draws the pillars, fires and
      whoever is near again, turned over, darker and wavering a little; a step in it sends out rings, slowly. Acceptance: the
      walker's own reflection meets their feet at the rim; a fire's wavers with it; the hall keeps sixty frames a second; at less
      motion the water is still
    Status: open (31 Dec)
    When: M22-gamma, Game and World, after OR-14180

  @OR-14183 @P2 @requirement
  Scenario: A gatehouse of two storeys has a court, a walk along its wall and a cellar, and every stair meets
    Wanted: "a single two-storey fortress with a courtyard, an elevated walkway and a small cellar" | the owner, 31 December
      (asks/2026-12-31-the-westernesse-explorer.md; DR-693)
    How: a floor says its storey, and a way says both its ends and the height of each; the gatehouse is the castle's own, where the
      messenger comes out (OR-14146): two towers and a bridge between them over the road, "a bridge over the main gate" (the owner),
      walked over and walked under. Acceptance: each of a hundred drawn has every stair at the same spot above and below; nobody
      steps from the court to the walk over it; the storey overhead fades over whoever goes under it, and its shadow stays; the
      court is seen from the walk, paler
    Status: open (31 Dec)
    When: M22-gamma, Game and World

  @OR-14184 @P2 @requirement
  Scenario: A life is opened in the explorer as it stands, and a door gone through there is gone through in the life
    Wanted: "opening an existing campaign in the explorer and rendering the world as it actually stands" | the owner, 31 December
      (asks/2026-12-31-the-westernesse-explorer.md; DR-693)
    How: first to look at only: the place a saved life stands in, drawn from its own plan, with its people and things; then a door, a
      word and a thing taken, each by the row's own id. Acceptance: the same acts by the page and by the explorer leave the same
      receipts; walking about a room makes none; the explorer holds no count of its own, of coin, hurt or goods
    Status: open (31 Dec)
    When: M22-gamma, Game and World

  @OR-14185 @P3 @requirement
  Scenario: The painting stands as a card beside the map while one walks, and fills the page when somebody speaks
    Wanted: "The illustrated scene becomes a movable instrument" | the owner, 31 December (asks/2026-12-31-the-westernesse-explorer.md; DR-693)
    How: the place's painting, its name and a line or two, small, in a corner that covers nothing walked on; in a talk the portrait and
      the words take the page as they do now. Acceptance: at 1280 and 390 by pictures; the card is put away with one key
    Status: open (31 Dec)
    When: M22-gamma, Game and World

  @OR-14186 @P2 @requirement
  Scenario: A warrior, a ranger and a monk each have a stroke, a sweep, a guard and a great blow, and play unlike each other
    Wanted: "a potentially general combat grammar, not something exclusively applicable to wizards" | the owner, 31 December
      (asks/2026-12-31-the-westernesse-explorer.md; DR-693)
    How: the wizard's four slots (OR-13983) told by range, time and whom they choose, in plain values over the rules' own acts; the warrior's
      second. Acceptance: in a thousand runs resolved with no page, no calling lives longest in every arena; each crystal that is lit
      (OR-14149) is one of these
    Status: open (31 Dec)
    When: M22-gamma, Game and World

  @OR-14187 @P3 @requirement
  Scenario: A pillar covers, a door holds many back and a height tells, by the rules that the fights already have
    Wanted: "a reason to care about the exact architectural structure generated by Deem" | the owner, 31 December (asks/2026-12-31-the-westernesse-explorer.md; DR-693)
    How: cover and sight by the outlines that cut the fires' light (OR-14148); a doorway by who can stand in it; then high ground. Each only
      as the rules' book has it. Acceptance: one fight is fought better behind the pillars than in the open, and the page says why
    Status: open (31 Dec)
    When: M22-gamma, Game and World

  @OR-14188 @P2 @requirement
  Scenario: A church is dark and lit by its glass, which reads as glass, and its light falls on whoever walks there
    Wanted: "the stained glass is still much too bright somehow (or maybe the rest of the area needs to be darker etc?)"; the moon, the
      sun and the star "still don't quite read as stained glass" | the owner, 31 December
      (asks/2026-12-31-the-church-and-its-glass.md; DR-694)
    How: the room first, then the light, then the glass, then the stone about it; each shown beside the last. The window's light as a
      layer of the arena's page (OR-14180). Acceptance, by measure: the bare floor at no more than 0.25 of white; a pool two to
      four times the stone beside it; blue and ruby over half of a window, white and gold under a tenth; no two windows of a wall
      the same. By eye: a window cut out of its wall and shown alone is taken for stained glass by somebody not told what it is; the
      nave is walked in the one engine, and the colours pass over a shoulder
    Status: open (31 Dec)
    When: M22-gamma, World, as map-props-1231 comes in

  @OR-14189 @P2 @requirement
  Scenario: Leaves lie under the great tree, and are stirred by whoever runs through them, by one wind that all light things read
    Wanted: "brush the leaves and cause them to flutter around as you run" | the owner, 31 December
      (asks/2026-12-31-shadows-and-fog.md; DR-695)
    How: a wind field of one cell to a square, with sources that add to it; some two hundred leaves that sleep till it wakes them, and
      one now and then let go by the crown; then the mist, the smoke and the flames read it in place of their own. Acceptance: a run
      through the court leaves a wake, and a walk stirs few; a blow throws them the way it was struck; no leaf lies within a pillar;
      the same walk stirs the same leaves; half a millisecond a frame at the most; at less motion all lie still
    Status: open (31 Dec)
    When: M22-gamma, Game and World, after OR-14181

  Scenario: A mill, a press and an observatory can be told apart by their fittings
    Spec: test/structures-drawn.test.ts
    In: the fittings of a great place
    Test: tells the work of each room by the tools drawn in it

  Scenario: The window belongs to the room as it turns and as it becomes known
    Spec: test/church-light.test.ts
    In: windows in working rooms
    Test: keeps a particular glazing with each room through a turn and out of an unknown room

  Scenario: The light on the floor takes its colour from the panes
    Spec: test/church-light.test.ts
    In: windows in working rooms
    Test: casts amber, leaf and moonlight through the same opening onto the same floor

  Scenario: The wood of a shutter or screen cuts the sunlight
    Spec: test/church-light.test.ts
    In: windows in working rooms
    Test: lets light between the slats and through the stars of the pierced screen

  Scenario: A rock and the plants in its lee have their own shapes
    Spec: packages/kyr-cartographer/test/stand.test.ts
    In: drawing open ground
    Test: gives each outcrop and plant a distinct silhouette at map scale

  Scenario: A brook divides the ground until the boards are laid
    Spec: packages/kyr-cartographer/test/stand.test.ts
    In: planting open ground
    Test: leaves a passage between the outcrops of each land and keeps the crossing open when turned

  Scenario: A thicket and a high outcrop give different cover
    Spec: packages/kyr-cartographer/test/stand.test.ts
    In: planting open ground
    Test: stops a shot at the high rock and leaves a way through flowering ground cover

  Scenario: A procession has a clear way to the dais whichever way the hall stands
    Spec: packages/kyr-cartographer/test/stand.test.ts
    In: forms within a room
    Test: sets out the same hall from its head in either direction and keeps its approach open

  Scenario: A court has a clear walk around its columns and its wind rose is discovered with it
    Spec: packages/kyr-cartographer/test/stand.test.ts
    In: forms within a room
    Test: composes the forms once, with a walk around the court and no marks in an unknown room

  Scenario: An undercroft has a stone path and the moot hall a runner to the high seat
    Spec: test/structures-drawn.test.ts
    In: the patterns of a great place
    Test: gives six rooms their own approaches, walks and centres

  Scenario: The market, machinery, seats and baths can be picked by cycle and turned with the room
    Spec: test/structures-drawn.test.ts
    In: furnishing a room
    Test: chooses a solid fitting from every cycle at its own size and draws it from each side

  Scenario: The court has room to stand at a market counter
    Spec: test/structures-drawn.test.ts
    In: furnishing a room
    Test: leaves a strip of floor for customers even after the court is furnished

  Scenario: A builder can choose a fitting by its use, subject and room
    Spec: test/structures-drawn.test.ts
    In: a builder choosing a map prop
    Test: gives each selection a subject, a source and a usable recipe

  Scenario: The inventory distinguishes repeated fittings from different kinds in a place
    Spec: test/structures-drawn.test.ts
    In: a builder choosing a map prop
    Test: counts one kind for repeated placements and keeps the variants off the floor tally

  Scenario: Books stand inside the shelves of long and short cases
    Spec: test/structures-drawn.test.ts
    In: the fittings of a great place
    Test: files the books in three rows below the cap of each case

  Scenario: The open case keeps its shadow as it turns
    Spec: test/floors-loose.test.ts
    In: what is loose on a floor
    Test: keeps the shelf open between its boards and turns the whole case with its shadow

  Scenario: A shove moves the candles together and a blow scatters them
    Spec: test/floors-loose.test.ts
    In: the parts of a loose thing
    Test: clips to four separate candles before and after a shove and scatters four lengths of wax on a hit

  Scenario: The books can fall while the case stands
    Spec: test/floors-loose.test.ts
    In: the parts of a loose thing
    Test: throws books from their own shelves once even when the wood withstands the blow

  Scenario: A broken case gives up its books and its boards
    Spec: test/floors-loose.test.ts
    In: the parts of a loose thing
    Test: releases the bindings and the frame together on a single heavy strike

  Scenario: The kitchen dresser holds no books
    Spec: test/floors-loose.test.ts
    In: the parts of a loose thing
    Test: keeps books out of the kitchen even when the dresser breaks

  Scenario: A billiard table keeps its felt and all six pockets in either bay
    Spec: test/structures-drawn.test.ts
    In: furnishing a room
    Test: keeps the green bed inside six pockets and above the feet as the billiard table turns

  Scenario: The carrying poles extend past the pall on a bier
    Spec: test/structures-drawn.test.ts
    In: furnishing a room
    Test: carries the pall on two poles and sets the stone lid on a solid tomb

  Scenario: The chairs face the reading table and the armour stands by the walls
    Spec: test/structures-drawn.test.ts
    In: furnishing a room
    Test: keeps a reading table among the shelves with the chairs facing its edges

  Scenario: A two-square street runs through the town courts
    Spec: test/city-ward.test.ts
    In: the five town courts
    Test: keeps a two-square street through each court and all its ground in reach through every turn

  Scenario: A civic hall has the chair and the open portal of its region
    Spec: test/city-ward.test.ts
    In: regional traditions
    Test: pairs a movable chair with a doorway that stops a shot only at its posts

  Scenario: A wall recess opens to the room and the shop counter leaves a way to the stock
    Spec: test/city-ward.test.ts
    In: a builder choosing a group of fittings
    Test: keeps the recesses open to the hall and a separate way past the cloth counter

  Scenario: Street frontages keep their paving and a clear approach on any side of the street
    Spec: test/city-ward.test.ts
    In: a builder choosing a group of fittings
    Test: turns the five frontages with their paving and leaves a clear strip in front

  Scenario: A designer can move a whole row of fittings
    Spec: test/city-ward.test.ts
    In: the five town courts
    Test: fits the same group to another room, keeping the pitch of every turned object

  Scenario: The fish auction stands above a landing stage and two berths
    Spec: test/city-ward.test.ts
    In: two wards side by side
    Test: berths the barges in water and keeps the winding gear and pier on dry footing

  Scenario: A barge needs a post at its bow to be tied up
    Spec: packages/kyr-cartographer/test/plan-stops.test.ts
    In: mooring and hanging on the quay
    Test: ties the bow to a nearby post through a turn and leaves the rope off without it

  Scenario: Hanging a sign leaves the paving clear
    Spec: packages/kyr-cartographer/test/plan-stops.test.ts
    In: mooring and hanging on the quay
    Test: admits a step below the shop signs and between the feet of a drying line

  Scenario: A loaded cart has a way between the awnings of the market
    Spec: test/city-ward.test.ts
    In: two wards side by side
    Test: keeps a clear lane between the awnings and a seat at each side of the fountain

  Scenario: A market, a household, a sanctuary and a court are known by their furnishings
    Spec: test/stately-home.test.ts
    In: fittings in their rooms
    Test: keeps the wares, guest beds, sacrament and audience in their own rooms

  Scenario: A screen gives cover where a cot lets a shot pass
    Spec: test/stately-home.test.ts
    In: fittings in their rooms
    Test: turns the counter, cot, shrine and audience furniture with their feet and cover

  Scenario: A pilgrim can sleep clear of the water
    Spec: test/stately-home.test.ts
    In: fittings in their rooms
    Test: keeps the pilgrim and the washstand out of the rising tide

  Scenario: Each land lends its own objects to a garden
    Spec: test/structures-drawn.test.ts
    In: furnishing a room
    Test: draws a different pair of objects from each land

  Scenario: Class and ancestry devices can be told apart on the wall
    Spec: test/structures-drawn.test.ts
    In: furnishing a room
    Test: weaves a distinct device for each class and ancestry

  Scenario: A hanging follows the wall when the plan turns
    Spec: test/structures-drawn.test.ts
    In: furnishing a room
    Test: hangs cloth clear of glass and openings and only on a known wall

  Scenario: Chairs and tables keep their form as they turn
    Spec: test/floors-loose.test.ts
    In: what is loose on a floor
    Test: leaves daylight under the board and turns every chair and table with its own foot

  Scenario: A worktable for each profession and a carving for each ancestry
    Spec: test/structures-drawn.test.ts
    In: the patterns of a great place
    Test: gives every profession a different pair of tools and every ancestry a different carving

  Scenario: The willow stands on the bank and the trees have open space under their branches
    Spec: test/structures-drawn.test.ts
    In: the patterns of a great place
    Test: roots the willow on the bank and keeps the ground open under each crown

  Scenario: The seven fittings of a shrine are distinct in outline
    Spec: test/structures-drawn.test.ts
    In: the patterns of a great place
    Test: gives each shrine fitting a distinct silhouette in the sanctuary

  Scenario: The parts of the great instrument turn with the floor
    Spec: test/structures-drawn.test.ts
    In: the patterns of a great place
    Test: fits a great instrument into the commons and keeps its parts together when the map turns

  Scenario: Coin, books and jewels have a witness in the room
    Spec: test/floor-sheet.test.ts
    In: a floor as the company knows it
    Test: shows a visible find only while it lies here, and keeps its place clear of doors

  Scenario: The king's first letter lies on his altar, and says on its cover whom it is for
    Spec: test/kings-letter.test.ts
    In: the king's letter
    Test: lies on the altar, says on its cover whom it is for, and is taken by a press that does nothing else

  Scenario: The great gate opens to whoever has had the king's letter, and to nobody else
    Spec: test/kings-letter.test.ts
    In: the king's letter
    Test: opens the great gate to whoever has had it, and to nobody else

  Scenario: The king's first letter is left at the riders' stone beyond the gate
    Spec: test/kings-letter.test.ts
    In: the king's letter
    Test: is left at the riders' stone, which says then that it is on its way, and the gate is open still

  Scenario: The gatehouse down the hill is a bridge over its road, gone up into and down under by its own stairs
    Spec: test/gatehouse.test.ts
    In: the gatehouse
    Test: has its road gone along under the bridge, and the bridge gone over, round all the court and back
    Test: is three places come to past the first letter, and everywhere in them can be stood and gone to

  Scenario: The king's second letter lies under his hall, opens the road down the hill, and is for the captain over the lower gate
    Spec: test/kings-letter.test.ts
    In: the king's letter
    Test: is followed by one that was never sent, which opens the road down the hill and is left on the captain's table

  Scenario: A bookseller brings the bindery to the street and either can lead to the garden
    Spec: test/kings-library.test.ts
    In: the bookseller and the binder
    Test: takes the garden through the shop or the bindery without moving the street
    Test: can use a free door on the added rooms once and leaves the original pattern reusable

  Scenario: The length of a board includes the part the upright hides
    Spec: packages/kyr-cartographer/test/structure-plan.test.ts
    In: sockets from the scale of a shelf to the scale of a street
    Test: takes the clear width from the uprights and houses a shelf three units into each
    Test: seats both ends of a span and lands the second opening on it from every side

  Scenario: The library is the first wing behind the hall, and every shelf of it is walked to and holds books
    Spec: test/kings-library.test.ts
    In: the library behind the hall
    Test: is walked to from the throne, every shelf of it, with no page between
    Test: has books on every shelf, told by their spines
    Test: is gone through by naming a far place alone, round its bookcases and tables
    Test: moves nothing of the hall that it is built on to

  Scenario: The lamp in the king's chapel is lit by hand, with a light carried to it from the candle by the door
    Spec: test/kings-chapel.test.ts
    In: the lamp in the king's chapel
    Test: is lit with a light from the candle by the door, and wakes the cleric's crystal
    Test: is not lit by whoever walks off with the light: it goes out, and the candle is there to take it from again
    Test: is nothing to the letter on the altar, which is taken with the lamp out and leaves a light as it was

  Scenario: Birds asleep in the forecourt shift for one who walks by, and go up over the arches before one who runs
    Spec: test/arena-birds.test.ts
    In: the birds of an arena
    Test: only shift for one who walks through them, and go up before one who runs, or strikes
    Test: go over the arches, are some twenty seconds in the air, and sleep again together at another place

  Scenario: The telescope stands on three legs, with daylight between them
    Spec: test/structures-drawn.test.ts
    In: the fittings of a great place
    Test: leaves the space between the tripod legs open even in a bay wider than the telescope

  @OR-14190 @P3 @requirement
  Scenario: The moon's floor walked backward through its phases wakes the mathematician's stone
    Wanted: "you unlock Mathematician prestige class by walking the circle of moon phases in counter-clockwise order" | the owner, 31
      December (asks/2026-12-31-secrets-of-the-throne-room.md; DR-696)
    How: the phases are things with a place and an order in the arena's data, laid clockwise as a month goes; a secret is a few plain
      values: what is trodden, in which order, what answers. A lit phase is a light of the hall's own field. Acceptance: twelve in
      their order back from the full moon raise the stone, from any way in to the ring; a wrong one puts out all, and may be the first of
      the next; clockwise does nothing; the page says no word of it; it is told once, on a shelf or a tomb of the castle; then a
      second secret, the mystic's (to stand still in the moon's pool or at its rim, till its stars are out), is added with no new code
      but its values
    Status: open (31 Dec)
    When: M22-gamma, Game and World, after OR-14149

  @OR-14191 @P2 @requirement
  Scenario: One figure is looked at closely on a page of its own, in whatever it wears and however it moves
    Wanted: "a full-page MWE for reviewing a single character model, ie be able to swap their gear at least and see their movements" | the
      owner, 31 December (asks/2026-12-31-one-figure-looked-at-closely.md; DR-697)
    How: a view of the arenas at `/arenas/figure`, drawn by the hall's own figure. Keys and a short list choose the calling, the thing in
      each place of the sheet, and the movement; the figure turns, goes near and far, and goes slowly or stands at any moment of a step.
      Acceptance: all ten callings; a thing put on is seen on the page and in the hall from the one drawing; eight ways of facing side by
      side; the outline alone; the size it is played at beside the large one; it works with no WebGL

  @OR-14192 @P2 @requirement
  Scenario: A body of a few joints wears each calling's clothes and is known by its outline
    Wanted: "find a simple anatomy that's workable and start a deeper stage of design. But mostly the thing would be clothing and gear and
      working out presentations for each of the classes" | the owner, 31 December (asks/2026-12-31-one-figure-looked-at-closely.md; DR-697)
    How: joints in space put on the floor's own slant; movements as angles over time: to stand, walk, run, strike, cast, be hurt, fall and
      take up; clothing as layers hung on the joints, told by values and no code to a garment. Acceptance: the mage, the warrior and the
      mystic first; of the ten outlines in black at the size played, somebody who was not told names eight; an arm never goes through the
      chest in any of the eight facings; a hall with twenty of them keeps its frames

  @OR-14196 @P2 @requirement
  Scenario: A crate is taken hold of, pushed, pulled and swung, and stays where it is let go
    Wanted: "some command to 'latch' an object so you're pulling it or pushing it" | the owner, 31 December
      (asks/2026-12-31-taking-hold.md; DR-700)
    How: what is loose on a floor is already told and pictured apart from it; each such thing has a weight and a footprint, and the ground
      that can be walked is cut by where it is now. Acceptance: taken hold of and let go by one key, pressed or held; pushed, pulled and
      swung with the face turned to it, slower by its weight; it goes through no wall, pillar or person, and its holder through none;
      too heavy, it rocks; it stops a bolt and throws a shadow where it stands; a doorway shut by it is shut; whoever is in a corner can
      always pull it away

  @OR-14197 @P2 @requirement
  Scenario: A hundred people are on the screen at once and the hall keeps its frames
    Wanted: "let's say <500 triangles? We should benchmark I guess what it's like with 100 characters onscreen" | the owner, 31 December
      (asks/2026-12-31-one-figure-looked-at-closely.md; DR-697)
    How: the figure page has a crowd of 1, 20, 100 and 300, each at another moment of a step and facing another way, and says the
      triangles, the middle and the late frames. Acceptance: at 2560 by 1440 on the owner's kind of card, a hundred dressed people in the
      hall with its fires, no more than one frame in a hundred late at the screen's own rate; the numbers are written here for that card,
      for a phone, and for a machine with no card; a spec holds the count of triangles of each body and each thing worn

  @OR-14198 @P2 @requirement
  Scenario: Somebody wades into the pool, is seen to the knee through the water, and rings go out from them
    Wanted: "objects need to interact with water (at least appear partially submerged and cause ripples when moving?)" | the owner,
      31 December (asks/2026-12-31-things-in-water.md; DR-701)
    How: on the one surface, where a figure and a crate have a depth: what is under the water's height is tinted by how far under it is.
      One coarse sheet of heights is pushed by whatever moves and is read by the reflection and the light. Acceptance: a leg, a crate and
      a pillar are each cut at the water's line; rings go out from a walker, cross, turn back from the rim and go round a pillar; a still
      pool is not worked out at all; a light crate floats and a heavy one sinks; the stars of the moon's pool go out when anybody moves
      in it; half a millisecond a frame on the owner's kind of card, and measured with a hundred people wading

  @OR-14199 @P2 @requirement
  Scenario: A crystal touched lets its calling be tried on three harmless shades, and then asks
    Wanted: "a small group of enemies is summoned; all they do is kind of wander … you can try out your signature (it should insta-kill a
      group of three low level enemies easily) and then it asks 'Be a [profession]?'" | the owner, 31 December
      (asks/2026-12-31-a-crystal-for-each-class.md; DR-691)
    How: after the crystals stand (OR-14149) and the hall has its blow (OR-14145): a ring that holds, three shades that wander by the
      hall's own walking, and the signature of the survival game's fourth slot (DR-683), resolved by the rules on the least of foes.
      Acceptance: the mage's first; the signature makes an end of all three from where the shades are; a shade never harms; missed, it
      is full again at once; yes, not yet, Esc and the crystal touched again each end it, and not yet leaves nothing behind; from touch
      to question in under thirty seconds by a player who was told nothing but the key

  @OR-14200 @P2 @requirement
  Scenario: The mage's crystal is lit from the first, and breaking anything in the hall lights the warrior's
    Wanted: "mage crystal is always lit, but lighting up warrior crystal is _really_ easy (just destroy any of the objects in the room)" |
      the owner, 31 December (asks/2026-12-31-a-crystal-for-each-class.md; DR-696)
    How: a deed is a few plain values, as the secrets' are (OR-14190): what is done, to what, how often. Acceptance: the first crate broken
      by a commoner's own blow wakes the warrior's, which answers at once by its light over the floor; it is lit on the next visit; a
      socket is bare where the calling cannot be played; of five players who are told nothing, four wake the warrior's in two minutes;
      the thief's, the cleric's and the noble's are then added with no new code

  @OR-14201 @P2 @requirement
  Scenario: A long arcade leads south from the great hall to the main gate, under the sky
    Wanted: "a long arcade leading south from the arena towards the main gate out into the fortress/city/world? The existing doors can lead
      into parts of the castle" | the owner, 31 December (asks/2026-12-31-a-long-arcade-south.md; DR-702)
    How: the hall's floor goes on through its south apse: a road of carpet and then of stone, two rows of arches, a court on either hand, a
      round forecourt with the old star, and the gatehouse of OR-14183 across the end. Acceptance: walked from the throne to the gate with
      no page between and no late frame as the floor is fetched; the tree is seen from the gate at the widest zoom; every arch told from
      the next by one thing in it; arches hide and shelter as the hall's pillars do; the gate shut, and what is beyond it seen; the hall's
      other doors each name the part of the castle behind them

  @OR-14204 @P2 @requirement
  Scenario: Behind the throne is a small chapel, and whoever goes up to its altar wakes the priest's crystal
    Wanted: "a chapel off the main throne area (or behind it, a private space) and you have to visit to become priest" | the owner, 31
      December (asks/2026-12-31-a-crystal-for-each-class.md; DR-696)
    How: a room joined to the hall by a low door behind the throne (the first of OR-14143), drawn as the church is, by the light of its one
      window; a deed told as a place come to (OR-14200). Acceptance: the door is seen by whoever goes round the throne and by nobody from
      the star; the altar reached lights its lamp and wakes the crystal; no foe follows through the door; the light of the window falls
      on whoever kneels; the hall's fires are heard and seen no further than the threshold

  @OR-14206 @P1 @requirement
  Scenario: The hall is played from end to end with the mouse alone
    Wanted: "driveable mouse-only ... primary click = interact with an object; secondary click = move; tertiary click = signature" | the
      owner, 31 December (asks/2026-12-31-by-the-mouse-alone.md; DR-703)
    How: the hands say what is meant, use, go or signature, and never which button or key it was. Acceptance: in a browser, with no key, a door
      is opened from across the room, a rat struck, a crate pulled and let go, a pillar walked round, and the signature thrown where the
      pointer is; the same again with no mouse; a press on bare floor does nothing; the browser's menu and its scrolling by the third
      button never come; and a way pressed is begun in the next frame (OR-14205)
    Status: open (31 Dec)
    When: M22-gamma, Game, in the first cut of the survival game

  Scenario: A drawn substance keeps its fixed values across frames and other substances
    Spec: test/small/effects.test.ts
    In: The values a substance tells the card
    Test: keeps its uniforms across frames and other substances, with the same colours and body

  Scenario: Monumental rendering fixtures repeat a whole great tree and contain their geometry
    Spec: test/solid-blocks.test.ts
    Test: stress places include their geometry in their bounds and repeat the whole tree

  Scenario: Hidden frame diagnostics keep only a recent history and do not draw their table
    Spec: test/small/arena-spared.test.ts
    In: what an arena does without
    Test: keeps a bounded recent frame history while its diagnostics are hidden, without drawing their table

  Scenario: Solid programs keep uniform values without losing mutations or program-local state
    Spec: test/small/arena-painters.test.ts
    In: solid programs and their warm-up
    Test: keeps uniform values across fresh arrays and program switches, but uploads mutations and signed zero

  Scenario: Cached solid sampler units still rebind their textures and follow changes of order
    Spec: test/small/arena-painters.test.ts
    In: solid programs and their warm-up
    Test: rebinds textures despite cached samplers and reassigns units when their order changes

  Scenario: Solid warm-up leaves no temporary vertex arrays or buffers behind
    Spec: test/small/arena-painters.test.ts
    In: solid programs and their warm-up
    Test: releases the temporary vertex array and buffer after every warm draw

  Scenario: The strongest solid lights are selected without changing their attenuation or colour
    Spec: test/small/effects.test.ts
    In: the strongest lights on solids
    Test: matches full stable selection for mixed lights, attenuation, heights and daylight

  Scenario: Cached solid readiness still reports a lost context
    Spec: test/small/arena-painters.test.ts
    In: solid programs and their warm-up
    Test: reports context loss even after a program was successfully made

  Scenario: A failed solid warm draw releases its temporaries and restores drawing
    Spec: test/small/arena-painters.test.ts
    In: solid programs and their warm-up
    Test: releases all warm-up temporaries and restores drawing after a failed warm draw

  Scenario: Prepared own-eyes culling keeps reflection and boundary decisions
    Spec: test/solid-blocks.test.ts
    Test: prepared own-eyes culling preserves reflected and boundary clip decisions

  Scenario: Own-eyes culling prepares the camera basis once
    Spec: test/solid-blocks.test.ts
    Test: own-eyes culling prepares trigonometry once rather than once per block corner

  Scenario: Stationary loose solids retain their rows and signature across floors
    Spec: test/solid-blocks.test.ts
    Test: stationary loose rows and their signature are kept while all floors remain drawn

  Scenario: Loose-solid breakage at the same pose invalidates its shadow signature
    Spec: test/solid-blocks.test.ts
    Test: a loose shape change at the same pose invalidates its shadow signature and retains the new shape

  @OR-14214 @P1 @requirement
  Scenario: The whole hall with every effect is drawn in less than half of a frame, so that there is room for more
    Wanted: "I can definitely feel a perceptual difference in responsiveness/framerate with fx on ... make sure we have headroom for
      interesting effects" | the owner, 31 December (asks/2026-12-31-the-path-to-the-survival-game.md; OR-14205)
    How: what each layer costs the page's own thread and the card, told apart and by the same walk; the dearest mended first; then a cost
      said beside every effect, in a ledger that a new one is added to. Acceptance: at 1622 by 1138 and at 2560 by 1440, by turns with
      main's page, everything on takes under half of a frame at the screen's own rate, thread and card each, the middle and the
      95th of a hundred; no frame in a hundred is late on a walk from end to end; with a hundred people and thirty bolts it is still
      under the whole; nothing is made or thrown away in a frame that a pause would come of; and the pictures are the same, or are
      shown side by side and chosen
    Note: a hundred people who walk and thirty bolts, measured at both sizes on 1 January, on a quiet machine (load 1 to 2) and its own
      browser and card, not the owner's: unmet. One frame to each refresh, the thread's middle is 2.5 to 3.0 ms and its 95th 3.5 to
      13.5, over the 6.94 of a 144 Hz frame in most runs; the card's 95th is under .7. Painted four in a row, so that the processor
      is never idle, the middle is 2.3 to 2.8 and the 95th 3.6 to 4.3, and later 2.4 to 3.7. Every part slows alike in the slow
      frames, so it is likely the machine idling between them; that is not proved
    Note: a walk with effects off and then X stood the page for .5 to 1.7 s, by what the browser had kept of each step's shapes. Up to
      four figures are now drawn in the page's own memory (ArenaByHand), and it is some 25 ms. With five or more all are drawn as
      before, and the stop is .1 to .3 s. So the way of drawing changes between four and five: at once to the crowd's, and back after
      sixty frames with few, lest somebody at the edge of the view change it every frame. Shown in this machine's browser alone,
      where the wait is in the channel by which Linux asks Windows for the card; the owner's may not have it
    Status: open (31 Dec)
    When: M22-gamma, Instruments, now; before a new effect is added

  @OR-14215 @P2 @requirement
  Scenario: A net of light moves on the pool's bed and on the pillars beside it, and is made once
    Wanted: "use procedural voronoi to add caustics to the water", "maybe we could bake it" | the owner, 31 December
      (asks/2026-12-31-light-through-water.md; DR-705)
    How: one tile of a voronoi's edges, joining at its sides and in time, made by the build, read twice a frame. Acceptance: no seam and no
      pulse is found in a minute's looking at full size; the moon's pool and a pool by a fire are told apart by its colour; a wader breaks
      it and it comes together again; it is seen faint on the pillars near the water; the same tile is the light under the tree; less
      than a fifth of a millisecond a frame on the card, and under 200 KB; at less motion it stands still
    Status: open (31 Dec)
    When: M22-gamma, Instruments, after the table of OR-14214; the water's own sheet is OR-14198's

  @OR-14349 @P1 @requirement
  Scenario: One enters the great hall, tries a calling at the circle, takes it, and goes down to the cellars for the run
    Wanted: "we enter into the main hall, try a profession in the circle, confirm it; we can go to the basement for survivor" | the owner, 1 January (asks/2027-01-01-more-frantic-and-joined-up.md; DR-730)
    How: the crystal lends the calling, then asks. Acceptance: from the title to the first rat of the cellars by walking and one question, in under a
      minute; the calling taken is the one played below; who comes up again is in the hall, as the same person
    Status: open (1 Jan)
    When: M22-beta, Game

  @OR-14351 @P1 @requirement
  Scenario: South of the hall one walks through the palace quarter and the wards to the harbour, and out to the country
    Wanted: "down south to explore the palace quarter, then the surrounding wards and harbors; and then the countryside" | the owner, 1 January (asks/2027-01-01-more-frantic-and-joined-up.md; DR-730)
    How: each place joined as soon as it can be walked, and bettered where it stands. Acceptance: walked there and back with no menu and no wait over a
      second, each place known at a glance, the country the one that the rest of the game is played in
    Status: open (1 Jan)
    When: M22-beta, Game

  @OR-14352 @P1 @requirement
  Scenario: A life begun in Dun Rierdan is walked, and whoever is met there is spoken with at a press
    Wanted: "starting a conversation … should just overlay the portrait and launch and only once the user presses interact" | the owner, 1 January (asks/2027-01-01-the-explorer-joined-to-kyrie.md; DR-731)
    How: the explorer asks a life what is here and presses its rows. Acceptance: at the Salt Quay one walks up to one of its people, nothing
      happens until interact, the portrait and the talk's own rows lie over the quay, and what was said is kept by the life; the page and the
      explorer offer the same rows there
    Status: open (1 Jan). Built: the three calls (src/frame/explored.ts), a life put ashore at the quay
      (data/campaigns/gosses-company.campaign.json, by its standing) and a herring-wife there, met by the page and the explorer alike
      (test/gosses-company-leads.test.ts); and the quay walked (web/reader/walked-reader.tsx, web/arenas/arena-life.ts,
      test/arena-people.test.ts, test/walked-browser.test.ts): she stands there, her portrait and rows lie over it at a press (a way out, which
      is walked there, is no row of them), and a door to it is behind the sword (L, "Dun Rierdan"); and in the Spectrum's dress the words lie over
      a still of the floor (web/reader/spectrum/zx-floor.tsx; test/small/zx-floor.test.ts). To come: more places that are drawn, and the owner's own walk
    When: M22-beta, Game

  @OR-14353 @P1 @requirement
  Scenario: A fight met while walking in a life is fought there, by the same rules, and what is left is the life's
    Wanted: "Combat can be resolved using the survivor/siege engine but ofc should be compatible (ideally identical/same engine evaluation)" | the owner, 1 January (asks/2027-01-01-the-explorer-joined-to-kyrie.md; DR-731)
    How: the life's creatures go into the hall's fight and come out of it. Acceptance: hit points, spells spent, things worn, the fallen and what
      they leave are the life's own afterward; a blow with the same draw does the same in both
    Status: open (1 Jan)
    When: M22-beta, Game

  @OR-14354 @P2 @requirement
  Scenario: A life begins anywhere in the explorer, which is what opens, and the storybook is a mode without the map
    Wanted: "using the explorer as the primary instrument and flip things around" | the owner, 1 January (asks/2027-01-01-the-explorer-joined-to-kyrie.md; DR-731)
    How: after the city can be wandered. Acceptance: every place of a life can be stood in or is passed through by its page; the default is
      turned over in one setting, and the storybook loses nothing
    Status: open (1 Jan)
    When: M22-beta, Game

  @OR-14361 @P1 @requirement
  Scenario: Dun Rierdan hangs together as a city: its loops, its single ways and the way of its goods are counted
    Wanted: "think a little more structurally/topologically about urbanism and the city form" | the owner, 1 January (asks/2027-01-01-the-form-of-the-city-asked-for.md; DR-734)
    How: the market, the makers' yards, the king's stores and the gardens are places of the city with their streets. Acceptance: read from the
      passages alone, no ward hangs by one way but the two meant to, goods reach the stores without the gardens, and with any one street shut
      every ward can still be come to
    Status: open (1 Jan)
    When: M22-beta, World

  @OR-14362 @P1 @requirement
  Scenario: Before the house of the king lie his gardens and a grand fountain, seen whole from the Law Steps
    Wanted: "gardens and a grand fountain immediately before the house of the king" | the owner, 1 January (asks/2027-01-01-the-form-of-the-city-asked-for.md; DR-734)
    How: one long view uphill, terraces to each side, the fountain in the middle and the house at the end. Acceptance: the owner walks it from the
      steps to the door; the water moves and is heard; the frames hold
    Status: open (1 Jan)
    When: M22-beta, World

  @OR-14364 @P1 @requirement
  Scenario: In the king's grove the light comes down through the leaves, mist stands over the falls, and all of it answers one wind
    Wanted: "atmospheric fog/steam/clouds from the waterfalls and fountains; leaves dancing and rustling in the outdoor breeze, enormous trees and light filtering through leaves" | the owner, 1 January (asks/2027-01-01-radiant-gardens-and-wards-of-glass.md; DR-736)
    How: one corner first, judged as film. Acceptance: a gust is seen to cross it from leaf to grass to mist; whoever walks there is lit and shaded in turn;
      99 frames in 100 under 16.7 ms with thirty people
    Status: open (1 Jan)
    When: M22-beta, World

  @OR-14365 @P1 @requirement
  Scenario: The king's five gardens lie in a ring about his fountain, and the maze has the city's water at its heart
    Wanted: "flower gardens and hedge mazes; statuary gardens. Let's try to build a palace properly here" | the owner, 1 January (asks/2027-01-01-radiant-gardens-and-wards-of-glass.md; DR-736)
    How: flowers, maze, statues, grove and court, each a room with its own weather. Acceptance: walked round with no turning back; each known from a picture;
      the wheel in the maze gives the Concourse its water, and the world keeps it
    Status: open (1 Jan)
    When: M22-beta, World

  @OR-14372 @P1 @requirement
  Scenario: Each storey of a place that is walked is a place of its own, and five things of it are counted from the plan
    Spec: test/storeys-counted.test.ts
    In: the storeys of a place
    Test: are each a place of its own, joined in a loop, in every place but those that are named
    Status: closed (1 Jan, palace-corner-0101): `bun scripts/storeys-counted.ts` counts five things of every place with
      more than one storey; 44 faults of seven places are named (scripts/storeys-named.json), and that list only falls
    When: M22-beta, World

  @OR-14373 @P1 @requirement
  Scenario: The Salt Quay is four layers, and one walks round through all of them
    Wanted: "Deepen architectural composition and verticality" | the owner, 1 January (asks/2027-01-01-two-goals-and-thirty-levels.md; DR-738)
    How: water stair and salt cellars, quay, gallery, and Playhouse Row above, in a life.
      Acceptance: somebody is met on each; the draper's is come to from the gallery; the way up and the way down differ; seen as film
    Status: open (1 Jan). Written, and had on the pages: a raker in the salt cellars, the Wives at their tally, a page of the Rotunda at the rope (test/gosses-company-leads).
      Left: the storeys drawn and walked, and the draper's door moved on to the gallery
    When: M22-beta, World

  @OR-14374 @P2 @requirement
  Scenario: The great hall has a gallery at the height of its tree's crown
    Wanted: "Deepen architectural composition and verticality" | the owner, 1 January (asks/2027-01-01-two-goals-and-thirty-levels.md; DR-738)
    How: a narrow stair in the wall, and a walk round the hall that looks down into it through the leaves.
      Acceptance: it is seen from the floor before it is come to; the floor is seen from it; the frames hold
    Status: open (1 Jan)
    When: M22-beta, World

  @OR-14382 @P1 @requirement
  Scenario: Water in a place of solids is one surface, and nothing under it is seen through by turns
    Spec: test/solids-level.test.ts
    In: the surfaces of a place made of solids
    Test: lie far enough apart to be told from one another
    Status: closed (1 Jan, grove-sharper-0101): the top of the rock under the middle terrace lay as high, to the last
      hair, as its water. No two level surfaces of any such place are nearer than a fiftieth of a square, and the bed is
      clear under the water; over thirty frames, the view moved by parts of a point, no patch of it changes its stuff
    When: M22-beta, World

  @OR-14383 @P1 @requirement
  Scenario: The grove is sharper, and has more to find in it
    Wanted: "could be a bit sharper"; "the cave around stairwells seems to protrude a bit too far"; "a little richer and more engaging" | the owner, 1 January (asks/2027-01-01-the-grove-sharper-and-richer.md; DR-736, DR-738)
    How: turf, rock, bark and steps have a grain of one or two points at the nearest view; less haze; the rock beside a stair keeps to the wall's line; falls that break; a few things that answer whoever walks, and somebody on each terrace.
      Acceptance: the same walk filmed before and after at 1622 by 1138, and looked at; five things answer one; the frames are as they were
      Built (1 Jan, grove-sharper-0101): grain, falls that part, the net of light on the bed, carp that flee, a stone that
      gives a note, birds that go up, petals that ride all three falls. Wanted: somebody on each terrace
    Status: open (1 Jan)
    When: M22-beta, World

  @OR-14384 @P2 @requirement
  Scenario: The palace has a vast theatre with a very small stage
    Wanted: "a vast amphitheater you can go to in the palace, with a little proscenium stage and curtains" | the owner, 1 January (asks/2027-01-01-a-theatre-in-the-palace.md; DR-742)
    How: made from its section in seven layers, from the rim under the pines to the trap beneath the stage.
      Acceptance: walked from the gardens by the rim and by the covered ring; the count of storeys finds no fault in it; frames as elsewhere; filmed and looked at
    Status: open (1 Jan)
    When: M22-beta, World

  @OR-14385 @P2 @requirement
  Scenario: Whoever has come to the theatre has woken the bard
    Wanted: "just visiting is enough to unlock bard" | the owner, 1 January (asks/2027-01-01-a-theatre-in-the-palace.md; DR-742)
    How: the curtain goes up as one comes in sight of it, four notes are played, and the bard's crystal wakes in the hall.
      Acceptance: nothing is pressed for it; the crystal is awake when one comes back, and after a page is loaded again
    Status: open (1 Jan)
    When: M22-beta, World

  @OR-14386 @P2 @requirement
  Scenario: The players on the stage change how one looks
    Wanted: "several actors on the stage and they can change your costume, gender, maybe other cosmetic things" | the owner, 1 January (asks/2027-01-01-a-theatre-in-the-palace.md; DR-742)
    How: five players: costume; man, woman or neither; face and hair; a mask; how one stands.
      Acceptance: each change is acted and can be taken back at no cost; it lasts in the city, in a run and in the story; people use the right word for one; no rule reads it; the calling's sign is still seen
    Status: open (1 Jan)
    When: M22-beta, World

  @OR-14397 @P1 @requirement
  Scenario: The city is furnished from whole plans, each district in its own tradition
    Wanted: "make the cityscape plausible but should hopefully also improve feel broadly if we integrate carefully" | the owner, 1 January (asks/2027-01-01-the-spear-and-the-breath-between-waves.md; DR-746)
    How: frontages, recesses, courts and civic halls of rooms-city-0101, turned whole; the Salt Quay first.
      Acceptance: a district is told from its neighbour by a doorway alone; no plan's free space is stood in; one walks the quay, the basin and the library at the frames that they had
    Status: open (1 Jan)
    When: M22-beta, World

  @OR-14398 @P2 @requirement
  Scenario: The king's menagerie is a walk through small countries whose beasts live in them
    Given the palace garden, and a path that leads off it beside the stream
    When someone walks it, and then stands still by the water
    Then each terrain is met by itself, with its own ground, plants, light and beasts, and no bars
    And a beast is where its wants have brought it at that hour, and comes nearer to whoever stands still

  @OR-14415 @P1 @requirement
  Scenario: A stair has volume: one that goes down is a cut in the floor with sides and a dark, and one that goes up stands on the floor
    Given the stairs of the hall, the castle, the grove and the quay
    When one comes up to them from any side
    Then each step has a tread and a riser with its own light, the sides of the cut are seen to go down, and one's own shadow bends on it
    And whoever goes down is hidden by its edge, step by step
    Spec: packages/kyr-cartographer/test/stairs.test.ts
    In: a stair is a body
    Test: whoever goes on it is so far under the floor or over it as the step that they stand on
    Test: of one that goes down the far wall is seen, and the steps go in under the near edge
    Test: one that goes up stands on the floor, and casts a shadow as high as it is
    Spec: test/arena-treads.test.ts
    In: the stairs of a plain floor
    Test: whoever goes down one is seen lower step by step, and is hidden from its near edge on
    Status: closed (1 Jan, stairs-with-volume-0101): one shape tells a stair to whoever draws it and whoever goes on it.
      Down, it is a true cut, which darkens and is warm at its foot where something burns there; up, it is a body in the round
    When: M22-beta, World

  @OR-14417 @P1 @requirement
  Scenario: Nothing of the ground is seen through a stair that stands on it
    Given the stone stairs and the timber stairs of the grove, the quay and the castle
    When each is seen from every side, at each height that one can stand at
    Then no strip of grass, floor or water shows between its steps, but where it is built open, and then the dark under it is seen
    And no edge of the rock or the turf lies over a step
    Spec: test/stairs-closed.test.ts
    In: every stair of a place of solids
    Test: is closed: no ground, rock or water is seen between its steps, and none of it lies over them
    Status: closed (1 Jan, stairs-with-volume-0101): the timber stair has boards with risers between logs, over dark rock.
      Each stair of solids is looked at through its steps from four slopes, and a stair left open over the turf fails it
    When: M22-beta, World

  @OR-14418 @P1 @requirement
  Scenario: The king's gardens are one walk, through grove, statues, terrace, labyrinth and menagerie, and back by the fountain
    Given the whole of the gardens, rough, at its true size and height
    When it is walked from the falls to the top of the aviary and home
    Then each place is come to from one that is narrower or darker, and shows the next with no sign and no word
    And the labyrinth's figure is seen whole from the terrace, and the sound of its sluice leads to its heart

  @OR-14420 @P1 @requirement
  Scenario: Wending Cross is walked: its green, its brook and bridge, its three houses gone into, and the road west
    Wanted: "starts in a village, you wander the map" | the owner, 1 January (asks/2027-01-01-a-village-walked-with-companions.md; DR-752)
    How: the village's own places, drawn as one great place of solids, houses opened as one goes in. Acceptance: a life begins on the green; each of
      its people is found, and talks at a press; the inn, the chapel and the shop are gone into with no load; the west road is walked out of the
      village; by day and by dark it is plainly the same village
    Status: open (1 Jan)
    When: M22-beta, World

  @OR-14421 @P1 @requirement
  Scenario: Whoever joins one in the village walks with one, and is played by a press on their portrait
    Wanted: "you can control them/switch to them by their portraits along the right-hand side" | the owner, 1 January (asks/2027-01-01-a-village-walked-with-companions.md; DR-752)
    How: the life's own company, a portrait each down the right side. Acceptance: two can be won in the village by what one does there; a press or a
      number goes over to one of them within a tenth of a second; what is asked then is asked by them, with their skills and things; the rest
      follow without standing in the way, or stay where they were told; after a load each is where they were
    Status: open (1 Jan). Built, on the pages: Bettrys Isgar the wright, won by word of her father, and Lem Coyle of the players, won by walking
      in beside him; the bell and the mill's wheel want her, the slab wants him and the bear, and the cross wants them both (data/adventures/gosses-company/road/met.kyr,
      data/goings-on/players, test/gosses-company-leads.test.ts). Whoever joins is
      seen to walk with one from where they stood, and lets one by (test/arena-people.test.ts). A portrait each stands down the
      right side of the floor, and a press on one, or its number, and it is that one who is walked, and whoever was is left there and follows (on the page: 50 thousandths
      of a second). To come: what is asked is asked by whoever is played, and not by who is along; to tell one to stay; and where each is, kept after a load
    When: M22-beta, Game

  @OR-14422 @P1 @requirement
  Scenario: Who one was decides where one begins: the highborn in the city, others in the village, and a road joins the two
    Wanted: "Aristocrats and princes can still start in the big city so we can always get to it" | the owner, 1 January (asks/2027-01-01-a-village-walked-with-companions.md; DR-752)
    How: by the background chosen when a life is made. Acceptance: a noble begins in Dun Rierdan and a ploughman at Wending Cross, in the same world;
      each can go to the other's beginning by the road
    Status: open (1 Jan). Built: the campaign says where a standing begins (CampaignManifest.begins, src/campaign/begun-where.ts): an aristocrat or a
      prince at the Salt Quay, anybody else on the green, in one world that the road joins (test/gosses-company-leads.test.ts); the door behind the sword (L) opens the city.
      To come: a life's making that asks it there, for the door is now the only thing that says a standing
    When: M22-beta, Game

  @OR-14423 @P1 @requirement
  Scenario: The castle is five or six great places, and no small room stands alone behind a load
    Wanted: "we need more areas as large as the main ones, not these little tiny side rooms" | the owner, 1 January (asks/2027-01-01-a-village-walked-with-companions.md; DR-753)
    How: planned anew on one sheet, with every place now drawn put somewhere in it or let go; rough and whole before any is finished. Acceptance: each
      place has 4,000 squares to walk on or more; the chapel, kitchens and the like are parts of them; the city proper is come to from the
      castle on foot and has one great ward that is walked
    Status: open (1 Jan)
    When: M22-beta, World

  @OR-14424 @P1 @requirement
  Scenario: Every walked place has a budget that is printed and held
    Wanted: "overall budgets for spaces and how to bake things about the scene in" | the owner, 1 January (asks/2027-01-01-a-village-walked-with-companions.md; DR-753)
    How: one tool walks each place by a fixed path and prints its weight, its draws and triangles, what is alive in sight, the page's and the card's
      time, and how long until it stands. Acceptance: a floor for each number, held by a ratchet; the largest place now drawn is inside it, and
      what was baked to get there is told with before and after
    Status: open (1 Jan)
    When: M22-beta, Instruments

  @OR-14425 @P1 @requirement
  Scenario: A place that one has left sleeps, half clear, and wakes at its threshold
    Wanted: "swap active/realtime areas in and out as you enter/exit them for certain important thresholds" | the owner, 1 January (asks/2027-01-01-a-village-walked-with-companions.md; DR-753)
    How: Acceptance: over a threshold the place behind is drawn from a picture at half strength, with nothing in it reckoned; the one ahead is awake
      before the foot is down, with no frame over 33 ms; whoever was there is found, on coming back, where their day would have put them
    Status: open (1 Jan)
    When: M22-beta, Instruments

  @OR-14426 @P1 @requirement
  Scenario: The hall of the tree is three rooms, of which one is awake
    Wanted: "breaking apart the hall of the tree" | the owner, 1 January (asks/2027-01-01-gardens-on-both-sides-and-the-hall-in-three.md; DR-755)
    How: great arches where the squares meet; the next room is drawn from its picture until one is under the arch. Acceptance: with the machine to
      itself each room is under 8 ms of the page in the middle and 12 at nine in ten, before and after told; no frame over 33 ms at an arch; the
      crystals, the tree, the wings and the stairs are all still come to
    Status: open (1 Jan)
    When: M22-beta, Instruments

  @OR-14427 @P3 @requirement
  Scenario: Gardens on the east, a cathedral, the archives and a city of kitchens stand on the castle's sheet
    Wanted: "worth at least sketching some large structures beyond the hall" | the owner, 1 January (asks/2027-01-01-gardens-on-both-sides-and-the-hall-in-three.md; DR-755)
    How: on the one sheet, at its scale, with their doors, heights and one thing that each has and no other. Acceptance: sketched, and the owner has
      seen it; each is then a row of its own
    Status: open (1 Jan)
    When: M22-beta, World

  @OR-14428 @P1 @requirement
  Scenario: A thing of a place of solids stands in one's way, is lit when pointed at and can be used, as in any other place
    Wanted: "I could clip through pots and other objects; and I couldn't highlight objects" | the owner, 1 January (asks/2027-01-01-one-engine-and-the-village-walked.md; DR-756)
    How: things are laid in the record, and the solids are made from that; ArenaSheets lets none go. Acceptance: over every place of solids, by
      one spec: no solid higher than a knee stands on ground that can be walked; each thing of the record can be pointed at, and what can be
      moved or broken in the hall can be there; the grove, the King's Court, the quay and the village pass it
    Status: open (1 Jan)
    When: M22-beta, World

  @OR-14429 @P1 @requirement
  Scenario: The road between Wending Cross and Dun Rierdan is walked from end to end, through a great forest
    Wanted: "travel on a road between the city and the town, maybe through a big forest ... roots and some terrain height/biome changes" | the owner, 1 January (asks/2027-01-01-a-road-through-the-forest.md; DR-757)
    How: one long place of solids, in five countries, over a ground whose height is asked for at any place. Acceptance: walked from the
      village's east road to the King's Road without leaving the page; the ground rises and falls by at least six squares and nobody floats
      over it or sinks; no frame over 25 ms after the first seconds at 1622x1138; the five are told apart in stills with no words; the
      light is later at each of them than at the last
    Status: open (1 Jan); walked from end to end by address, 99 frames in 100 within 16.8 ms and three of 100 to 167. It begins at the village's
      east road, and one goes from either to the other (2 Jan). Wanting: leaves, the link to the city, people
    When: M22-beta, World

  @OR-14436 @P1 @requirement
  Scenario: Whoever is met on the green is the one in the painting, and to speak with them is a passage from one to the other
    Wanted: "models for specific sittings/portraits so they could be easily linked to conversation/portrait and hopefully feel continuous"
      | the owner, 1 January (asks/2027-01-01-sitters-who-speak.md; DR-771)
    How: one painting's id for a person, read by the floor, the page that speaks and the row of the company. Acceptance: in stills of the
      village beside their paintings with no names, each of those who are modelled is matched to their own; begun and left, a talk has no
      frame that is neither the figure nor the painting, and none over 25 ms; whoever is won is the same in the row of the company
    Status: open (1 Jan)
    When: M22-beta, World

  @OR-14440 @P3 @requirement
  Scenario: A house is designed by hand, its walls, floors and furniture laid from a palette
    Wanted: "before too long it would be nice to have a `~` menu for special commands ... `/build` could open a doodad palette and let you start drawing walls/floors/furniture" | the owner, 1 January
      (asks/2027-01-01-fights-anywhere-and-a-scene-designer.md; DR-772)
    How: a menu of commands, and in it a designer that writes the record a place is made from; what is laid is walked in at once. "More just something
      for the register" for now. Acceptance: somebody who has not seen it draws a house of three rooms in ten minutes, and walks in it
    Status: open (1 Jan)
    When: M22-beta, World

  @OR-14443 @P2 @requirement
  Scenario: One waterside street of Iscoed says by its shape how it was built and who works there
    Wanted: "making the geometry express how the place was built and used, rather than simply adding detail" | a reviewer, passed on by the
      owner, 1 January (asks/2027-01-01-how-a-place-was-built.md; DR-774)
    How: one place of solids: ground that drains, three buildings, a yard, a few things and one person; and the same houses on the board, with
      gables. Acceptance: with no words, from the board and from the eyes, three are told apart by use; every door has a way to it, every
      chimney a hearth and every floor a footing, by spec; a person passes each door and stair at their own size
    Status: open (1 Jan)
    When: M22-beta, World

  @OR-14448 @P1 @requirement
  Scenario: The mill's wheel is one wheel, in the explorer, in the storybook and after a load
    Wanted: "Make the mill wheel the first complete demonstration of world integration" | the review the owner sent, 2 January
      (asks/2027-01-02-one-world-lived-in.md; DR-778)
    How: the floor is told of the things of a place as it is of its people, each with the rows that the page has; a step into the mill is a step
      into it in the life. Acceptance: with Bettrys along, whoever walks stands at the wheel and is offered what the page offers, and no more;
      it is pressed once and turns; it turns when seen from the bridge, after the village is left and come back to, after a load, and
      in the storybook's words
    Status: open (2 Jan). In, and played on the page: all but that it is seen from the bridge, which trees stand before (test/gosses-company-leads.test.ts)
    When: M22-beta, Game and World

  @OR-14449 @P2 @requirement
  Scenario: The pure pieces of the walked places are in two packages, and every place is made from them
    Wanted: "all the pure pieces this ultimately belongs somewhere between `kyr-world` ... and `kyr-cartographer`" | the owner, 2 January
      (asks/2027-01-02-single-file.md; DR-779)
    How: what has a grid goes to kyr-cartographer, how a place is made to kyr-world, and each piece when a second place uses it.
      Acceptance: one walk, one set of hands and one page for the hall and every other floor; no place has its own.

  @OR-14450 @P2 @requirement
  Scenario: A kind of place is made by a recipe drawn out of those made by hand
    Wanted: "hand-crafting several locations and then abstracting/refactoring them into a _recipe_ for building similar locations with variations" | the owner,
      2 January (asks/2027-01-02-single-file.md; DR-779)
    How: roads first. Acceptance: the recipe makes the forest road again, and then another road that nobody drew, which is walked from end to end.

  @OR-14457 @P0 @requirement
  Scenario: Every floor of the castle is made in solids, by one maker that any floor's plan is laid by
    Wanted: "make sure the hall is actually using the same scenery engine" | the owner, 2 January
      (asks/2027-01-02-one-experience.md; DR-783)
    How: the plan's walls, pillars, floors and marks first, then its things, each kind modelled once. Acceptance: none of the nine floors is a
      flat picture, no jar is drawn by the hall itself, and the hall late in a run is no slower than it was.

  @OR-14458 @P0 @requirement
  Scenario: A fight begins where whoever plays stands, and leaves them there
    Wanted: "one engine that can go from castle to city to wilderness to town, with combat in any location" | the owner, 2 January
      (asks/2027-01-02-one-experience.md; DR-783)
    How: the hall's fight on the floor that is walked, with the same page and hands. Acceptance: a life walks from the castle to the village,
      fights in each country of the way, and goes on walking from where each fight ended. Blocked in part by OR-14353.

  @OR-14459 @P1 @requirement
  Scenario: Some places of the world are gauntlets that do not end, the hall the first of them
    Wanted: "several infinite arena gauntlet locations starting with the hall" | the owner, 2 January
      (asks/2027-01-02-one-experience.md; DR-783)
    How: the hall, then the harbour and the village's green, each with its own foes. Acceptance: three are walked into from the world, and walked
      out of.

  @OR-14216 @P2 @requirement
  Scenario: A hall shows by its stones where people have gone, what has burned and what is wet
    Wanted: "try to think about other ways to give character/verisimilitude" | the owner, 31 December
      (asks/2026-12-31-light-through-water.md; DR-705)
    How: laid into the floor as it is painted, by what stands there and by the ways between doors: wear, soot, wax, moss and damp; and in the
      frame, prints that are wet or in dust, one small kept list of them. Acceptance: of ten people shown two halls, one a throne room and one
      a kitchen, with their furniture taken out, eight tell them apart; the floor costs no more to draw; the prints of a hundred people
      under a tenth of a millisecond
    Status: open (31 Dec)
    When: M22-gamma, World and Instruments, after OR-14215

  @OR-14207 @P2 @requirement
  Scenario: A stair is walked down with no press, and the floors over and under are always in the picture
    Wanted: "you should just autowalk to the next level ... you should always see the other z-layers anyway" | the owner, 31 December
      (asks/2026-12-31-by-the-mouse-alone.md; DR-703)
    How: a way knows where it leads already (OR-14140); the floors next to this one are laid out as it is come on to, and drawn flat and dim in
      the stair, the gaps and past the edge, so much of them as has been seen. Acceptance: of a hundred stairs each is gone down and up
      by one way held, and comes out at the same spot, a pace clear, with no frame over twice the usual; turned back half way, it comes
      up; nobody is sent down who only walks by; and the frames of OR-14205 hold with both floors drawn
    Status: open (31 Dec)
    When: M22-gamma, Game and World, after OR-14206; with the gatehouse (OR-14183)

  @OR-14205 @P1 @requirement
  Scenario: A key pressed moves the figure as soon in the full hall as it does in the bare room
    Wanted: "the bare client without effects and the simpler room is _so_ much more perceptually responsive" | the owner, 31 December
      (asks/2026-12-31-the-path-to-the-survival-game.md; DR-692)
    The measure: the arena as it is on main at 5d41243b40, one great hall on a plain canvas, in Chrome on Windows, a window of 1622 by
      1138 at one point to a pixel: the page and the window that the owner said it of
    How: the time from a key to the first picture with the figure moved, and the evenness of the next sixty, measured in four: the plain room
      and the great hall, each bare and with its effects; then the cause in each step between. Acceptance: with everything on, the middle
      and the worst of twenty presses are within one frame of the measure's; a key puts every effect off and on, to compare by hand, and
      the page opens with them off until the owner cannot tell the two apart with their eyes on the figure

  Scenario: The kitchens lie under the hall's south wall, and a crate shoved up to the rats' hole there stops it
    Spec: test/kings-kitchens.test.ts
    In: the kitchens under the hall
    Test: are walked to from the throne, and everything in them, by two ways round
    Test: have an oven that is lit by hand from the fire that never goes out, and the light lives nowhere else
    Test: have a hole that the rats come by, which is stopped by a crate shoved up to it, and says so
    Test: keep food and no books
