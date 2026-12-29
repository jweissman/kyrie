# I. Play › Conflict.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Engagements and warnings

  Scenario: in a1's corn-store runs, the rats warning: only the answers to them, and the map put away
    Spec: test/features/conflict/engaged.pin.test.ts
    In: Conflict › An engagement answered
    Test: in a1's corn-store runs, the rats warning: only the answers to them, and the map put away

  Scenario: at the drove's gate well, the conger warning: the same
    Spec: test/features/conflict/engaged.pin.test.ts
    In: Conflict › An engagement answered
    Test: at the drove's gate well, the conger warning: the same

  Scenario: before a fight the company is told what is at risk, as it reckons it, in words
    Wanted: before a fight the company is told what is at risk, as it reckons it, in words
    Toward: test/features/conflict/combat-and-stakes.pin.test.ts (Conflict › Transparent stakes: it.todo)

  Scenario: hides the way she dug until she tells of it, or the ossuary is searched
    Spec: test/features/conflict/parley.pin.test.ts
    In: Conflict › A band answered more ways than one
    Test: hides the way she dug until she tells of it, or the ossuary is searched

  Scenario: talked round (seed p1), lets the company be, and tells of the tunnel when asked
    Spec: test/features/conflict/parley.pin.test.ts
    In: Conflict › A band answered more ways than one
    Test: talked round (seed p1), lets the company be, and tells of the tunnel when asked

  Scenario: lied to (seed p3), lets the tunnel slip, and after a night falls on the company when it comes back
    Spec: test/features/conflict/parley.pin.test.ts
    In: Conflict › A band answered more ways than one
    Test: lied to (seed p3), lets the tunnel slip, and after a night falls on the company when it comes back

  Scenario: lied to badly (seed p0), falls on the company at once
    Spec: test/features/conflict/parley.pin.test.ts
    In: Conflict › A band answered more ways than one
    Test: lied to badly (seed p0), falls on the company at once

  Scenario: warned off (seed p4), quits the den once the company has gone, and the den is found empty
    Spec: test/features/conflict/parley.pin.test.ts
    In: Conflict › A band answered more ways than one
    Test: warned off (seed p4), quits the den once the company has gone, and the den is found empty

  @CB-28 @P2 @requirement
  Scenario: Two forecast cases unmeasured
    Wanted: Two forecast cases unmeasured: hobs reckoned "hard" that never hit want a placed-band measurement (hobs
      are not a catalogued kind, so the gauntlet cannot fight them); a lone level-one mage against one beetle is
      called "grave" and won 85 times in 100, the forecast's one cautious over-call (split from CB-02, 20 November)
    Status: open (20 Nov)
    When: M22, rules

  @OA-05 @P2 @requirement
  Scenario: Review T1, a departure reckoning
    Wanted: Review T1, a departure reckoning: before setting out, route and terrain, duration and arrival light,
      rations and certain costs, known danger, what the company knows, route alternatives; preview, journey and
      arrival agree
    Status: open · progress (19 Nov, audit)
    How: the map's card says the time and the arrival ("About 6½ hours, arrive 2:20 p.m."). Open: rations, light, what
      the company knows and route alternatives before setting out
    When: M22 (a new contract beyond M21's lines), playability

  @OP-04 @P2 @requirement
  Scenario: The owner asks whether foes should fall on a company that walks out of their ground
    Wanted: The owner asks whether foes should fall on a company that walks out of their ground. As the rules stand: a
      band that has warned the company lets it go when it leaves (obeying the warning; temper_let_go), a savage one
      falls on whoever comes (BP-04), and a fight already begun is left only by its own flee (a chance, a failed try
      costs the turn). Not yet: walking on past a band that warned the company off, into its ground, provoking it
      (BP-04's general case); a parting blow on leaving a fight's place outside the fight. A rules decision for the
      owner
    Status: open (19 Nov, audit)
    How: a rules decision for the owner, unchanged: walking on past a band that warned the company off, into its
      ground; a parting blow on leaving a fight's place outside the fight
    When: M21, rules (owner's decision)

  @OR-1447 @P2 @requirement
  Scenario: OR-1392 asks a territorial hazard of the first level, a maintained mechanism of the second and…
    Wanted: OR-1392 asks a territorial hazard of the first level, a maintained mechanism of the second and thinking
      inhabitants of the third; the king-barrow's own material puts them the other way about (the robbers' captain in
      the passage-grave, the halls' territorial hounds, ghouls, mourners and corpse-lights, the king's door between
      the halls and the grave), and the grammars were built where the barrow has them. The halls' hazard is answered
      by what was there (warnings, listening at ways, the shrine-keeper's counsel of what lies past a level, a grave
      way gone round, a band killed and its room taken by newcomers), with no pin of its own that a choice made there
      is read later | the World builder's five expeditions, 27 November
    Status: open (27 Nov)
    How: a requirement; acceptance: a pin in which observing or preparing for the halls' hazard (listening, the
      counsel, a light or a firebomb bought for it) changes what the company meets there, read on a later trip
    When: M22-beta, World

  @OR-2335 @P2 @direction
  Scenario: Fights end only in death or flight
    Wanted: Fights end only in death or flight: surrender as an agreement and a situation transition (terms,
      restraint, custody after), morale derived from wounds, odds, leadership, loyalty, escape and stakes, capture and
      its prisoner situation | an external review shared by the owner, 28 November, night
      (doc/architecture/mission-22/beta/review-2026-11-28-middle.md (archived: docs-prune-2026-12-28))
      Archaeology (21 Dec, B02): a confrontation known to be near lets the company stand, withdraw, bargain,
      surrender, hide or prepare an intervention, each possible only as the foe's disposition and awareness allow |
      the owner's archaeology, 21 December (asks/2026-12-16-archaeology.md, B02).
    Status: open (29 Nov)
    How: a direction, the first extension of combat after "fights that cost"
    When: M22-gamma, Game

  @OR-343 @P2 @requirement
  Scenario: Engagements and warnings
    Wanted: Engagements and warnings: the capability as its pins hold it (before a fight the company is told what is
      at risk, as it reckons it, in words; in a1's corn-store runs, the rats warning: only the answers to them, and
      the map put away; at the drove's gate well, the conger warning: the same) | the feature map, 24 Nov
      (doc/architecture/feature-map.md: a capability pinned that no request asked for)
    Status: open (24 Nov)
    How: 2 of 3 pins met; open: before a fight the company is told what is at risk, as it reckons it, in words
    When: M22-beta, feature map

  Scenario: reckons the fight on the way down to it and says it is met going in, the way still a way
    Spec: test/features/conflict/heard-below.pin.test.ts
    In: Conflict › A band heard below, reckoned on the way down
    Test: reckons the fight on the way down to it and says it is met going in, the way still a way

  Scenario: A situation escalating in stages: words offered to a band that would hear them, each at a turn it gives
    Spec: test/features/conflict/words-before-blows.pin.test.ts
    In: Conflict › Words before blows
    Test: offers words to the bands that would hear them, each at a turn it gives, and none to a band that comes at
      once
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Experience › Escalation, Leverage,
      and Non-Binary Outcomes: "A situation escalating in stages"
    Note: crosses III other-endings

  Scenario: is played from the four, every row doing something, and left where the way out says (OR-6160)
    Spec: test/features/pleasure/fog-in-the-first-town.pin.test.ts
    In: Pleasure › Fog in the first town
    Test: is played from the four, every row doing something, and left where the way out says (OR-6160)

  Scenario: reads the question an occasion leaves: its moves the four, no row idle (OR-6160)
    Spec: test/small/act-scan.test.ts
    In: the hard scan
    Test: reads the question an occasion leaves: its moves the four, no row idle (OR-6160)

  Scenario: gives way to a page opened from the table, and comes back under it (OR-6160)
    Spec: test/features/interface/spectrum-cards.pin.test.ts
    In: Interface › The cards in the Spectrum
    Test: gives way to a page opened from the table, and comes back under it (OR-6160)

  @OR-13490 @P2 @defect
  Scenario: The occasions the continuity census walks are engaged in, and break nothing on the way
    Wanted: the card table's walk begins by a village with no inn since DR-510 and never sits down, so the table's
      invariants are read of nobody at a table; and on the way it reads sixteen breaches in eight turns: the
      wagoner's horse led teaches in no blue what it does, and what the company sets out to do is unclassified | the
      occasions of the continuity census, 29 Dec
    Spec: test/continuity-occasions.test.ts
    In: the occasions the continuity census walks
    Test: are each engaged in, and break nothing on the way (OR-13490)
    Status: closed (29 Dec, table-1): the walk comes to a1's first inn; the horse led is the company's own record, as
      every other answer on the road is (PL-03), nothing learned; what it has set out to do is told by its aim
    When: M22-beta, Game

  Scenario: leads a threat's gentle way past only by an act that bears on it, never a talk that does not (OR-6902)
    Spec: test/small/threat-bearing.test.ts
    In: a threat's gentle way past
    Test: is never a question whose answer changes nothing of him, nor the talk that only begins

  @OR-7340 @P1 @requirement
  Scenario: A flight that is a scene of its own, and costs what it costs
    Wanted: Fleeing made much better: a flight is played, not rolled once: who runs first, what is dropped, who
      covers the rest, the way back the company knows; it can fail by degrees (a companion left behind, a wound, a
      pack lost) rather than all or nothing. Combat is the only honest killer; flight is how the fiction lets a
      company live | the owner, 3 December
    Status: open (3 Dec)
    How: acceptance: a fight beyond the company fled from on the golden walk by two routes, one leaving a
      companion behind alive and one losing a pack; each consequence a world fact read later
    When: M22-beta, Game

  Scenario: bargains, outmatched, and lets the company by; a match for the company, warns as before
    Spec: test/features/conflict/parley.pin.test.ts
    In: Conflict › A band answered more ways than one
    Test: bargains, outmatched, and lets the company by; a match for the company, warns as before

  Scenario: draws no one out down a drop the company stands under and could not go up by (OR-10951)
    Spec: test/features/conflict/heard-below.pin.test.ts
    In: Conflict › A band heard below, reckoned on the way down
    Test: draws no one out down a drop the company stands under and could not go up by (OR-10951)

  @OR-11609 @P2 @requirement
  Scenario: The same two meet at practice, in a duel and in earnest, and each ends by its own terms
    Wanted: A fight says who is in it and on which side, what each side wants, on what terms, what may be done, how it is won, lost, left or yielded, and what follows. Beaten is not dead, and a death that is real stays so: nothing speculative or authored after it takes it back. Acceptance: the same people at a practice without killing, a formal duel and a fight for their lives, each brought to its fitting end by one lifecycle | the owner, 25 December (asks/2026-12-25-rehearsal-and-ensemble.md, §6)
    How: Terms has part of it (yields, breaks, morale, skittish: src/model.ts): a duel's rules, each side's object and what follows are to be terms too, beside OR-2335 (surrender as an agreement) and OR-7753 (a yield kept)
    Status: open (25 Dec)
    When: M22-gamma, Game

  @HP-05 @P2 @requirement
  Scenario: A fight pressed on to its end states its time, its harm and the risk of pursuit first
    Wanted: Full combat should earn the interruption: after calling Edda, `auto` played routine blows with the whole table printed. Wants: a foregone encounter concluded or bypassed with one deliberate input that states its time, harm, expenditure and pursuit risk; the exchange kept in a log; one authoritative account of each blow (roll and applied damage never competing). Joins BP-01 and OP-03 (a foregone fight told over the place) · Partly (15 Nov): a foregone fight was already one act (BP-01). A fight of some danger can now be pressed on to its end with one input once the player judges it settled (`end` headless, `e` in the picker): the company's tactics play it through and ask again only if it turns, someone below a third (TerminalFight's onward, Terminal.act; test/small/fight-to-the-end, four rats and a third-level warrior, mutation-checked). Open: stating time, harm and pursuit risk before it is pressed; one account of each blow
    Status: open · progress (19 Nov, audit): a foregone fight is one act (BP-01); a fight pressed on to its end with one input (test/small/fight-to-the-end); one account of each blow (test/small/fight-said-once, BP-02); a fight the company could lose says its odds and the help (CL-52). Open: its time, harm and pursuit risk stated before it is pressed on
    When: M21, the terminal

  Scenario: marks the way down to it for a company that would beat it too, as heard, and does not ask them twice
    Spec: test/features/conflict/heard-below.pin.test.ts
    In: Conflict › A band heard below, reckoned on the way down
    Test: marks the way down to it for a company that would beat it too, as heard, and does not ask them twice
