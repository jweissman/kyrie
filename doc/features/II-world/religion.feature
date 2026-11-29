# II. World › Institutions.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Religion and devotion

  Scenario: Every god of the pantheon has its own epithet
    Spec: test/small/shrine-named.test.ts
    In: a god's title
    Test: is its own epithet, for every god of the pantheon

  @WB-04 @P3 @direction
  Scenario: The ten-year present history
    Wanted: The ten-year present history: countries affecting one another (rivalry, migration, trade, war, belief)
      before more local lore
    Status: open (18 Nov)
    When: M22, lead
