# IV. Experience › The page.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Free-form input

  Scenario: an act typed in the player's own words, outside the four, is understood or refused
    Wanted: an act typed in the player's own words, outside the four, is understood or refused
    Toward: test/features/choice/consequence.pin.test.ts (Choice & Consequence › Free-form input: it.todo)

  @OR-361 @P2 @requirement
  Scenario: Free-form input
    Wanted: Free-form input: the capability as its pins hold it (an act typed in the player's own words, outside the
      four, is understood or refused) | the feature map, 24 Nov (doc/architecture/feature-map.md: a capability pinned
      that no request asked for)
    Status: open (24 Nov)
    How: 0 of 1 pins met; open: an act typed in the player's own words, outside the four, is understood or refused
    When: M22-beta, feature map
