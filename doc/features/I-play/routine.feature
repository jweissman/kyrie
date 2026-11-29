# I. Play › The company.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Routine in one act

  Scenario: gathers up a pile of finds in one act, which leads the place and says who carries it
    Spec: test/features/interface/routine-in-one-act.pin.test.ts
    In: Interface › Routine in one act
    Test: gathers up a pile of finds in one act, which leads the place and says who carries it

  Scenario: haggles with a trader once, over everything they sell, their trade no longer than their wares
    Spec: test/features/interface/routine-in-one-act.pin.test.ts
    In: Interface › Routine in one act
    Test: haggles with a trader once, over everything they sell, their trade no longer than their wares

  @OR-1871 @P2 @requirement
  Scenario: A deep room's scattered coins are not gathered up with the rest of what lies there
    Wanted: A deep room's scattered coins are not gathered up with the rest of what lies there: they are a thing with
      a change ("Gather up the coins", data/generation/deep/rooms.kyrt), not an item, so a room of coins and one find
      has no pile, and a room of coins and finds is two acts | split from OR-1870, 28 November
    Status: open (28 Nov)
    How: acceptance: what a pile gathers up includes a room's loose coin (counted, as gathering them alone counts it),
      on a fragment spec
    When: M22-beta, Game

  @OR-1872 @P2 @requirement
  Scenario: Replenishing is one buy at a time
    Wanted: Replenishing is one buy at a time: the delver buys two torches, a ration and a firebomb in four acts
      before each expedition (s0, 9 of its 25 administrative moves over five), and a player restocking for the dark
      buys each torch alone | the cold-play review's Wave 2 ("replenish a chosen quantity in one store act where price
      and capacity are already known"); OR-1440's instrument
    Status: open (28 Nov)
    How: acceptance: a chosen quantity of a ware bought in one act of the trade, its price the sum of what is on the
      shelf, on a fragment spec, the trade's list no longer for it
    When: M22-beta, Game

  @OR-1874 @P2 @requirement
  Scenario: In the dark, a light is offered once for each kind each of the company carries ("Odile
    Wanted: In the dark, a light is offered once for each kind each of the company carries ("Odile: light a candle",
      "Odile: light a torch", "Reed: light a torch"), taking two or three of the four for one decision (cold round A1,
      T31, T36, T39, T73). The light is promoted only in the dark, so it is asked when it matters
      (ChoiceList.lighting); what is asked is the remainder | the cold-play review's Wave 2 ("promote light decisions
      when darkness or remaining duration makes them consequential"), read against main, 28 November
    Status: open (28 Nov)
    How: acceptance: one light offered among the four in the dark, the one that burns longest and who carries it
      named, the others in the pack; on a fragment spec
    When: M22-beta, Game
