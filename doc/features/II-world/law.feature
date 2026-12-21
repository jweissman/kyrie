# II. World › Institutions.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Law, lordship and tolls

  Scenario: A toll paid holds for the day
    Spec: test/small/toll-stops-once.test.ts
    In: the deserters' sergeant at his bar
    Test: waves a company through that has paid, the same day, with nothing said

  @AI-06 @P3 @requirement
  Scenario: R96 (rotating the altered-law provinces per world) and R97 (retiring `oldcoin` and `quarrel`,…
    Wanted: R96 (rotating the altered-law provinces per world) and R97 (retiring `oldcoin` and `quarrel`, which the
      wanderer origin's arrivals name)
    Status: open (19 Nov, re-checked)
    How: R96 (rotating the altered-law provinces per world) and R97 (retiring oldcoin and quarrel) not done; no commit
      names either since 11 Nov
    Sources: integration notes §5
    When: M21, lead

  @OR-1233 @P3 @requirement
  Scenario: Authored dungeons deepened
    Wanted: Authored dungeons deepened: the bound howe's lower level (the robbers' workings under the howe) holds one
      band, the drowned crew, before the Mouth in the well, and the authored situations' levels (the unquiet tower,
      the silent lord's keep) were not looked at for depth; each wants a band or a room more where it is shallow,
      without breaking its story's own specs (a dozen bound-howe walks pin it) | the lead's brief to the World combat
      builder, 26 November (generated and intrinsic places done: OR-1232)
    Status: open (26 Nov)
    How: a requirement; acceptance: each authored multi-level site read for its bands per level, the shallow ones
      given a band or a room with their walks still green
    When: M22-beta, World

  @OR-3172 @P3 @direction
  Scenario: Rules colliding with custom: the written law and what people do
    Wanted: Rules colliding with custom: what is written or declared clashes with what people actually do on the
      ground, a grey zone where bending a rule has a cost
    Status: open (29 Nov)
    How: a law and a custom held apart (II law, III custom-and-office), each with who enforces it and what crossing it
      costs
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Experience › Institution, Guild,
      and Household Friction: "Rules colliding with custom"
    Note: crosses III justice-degrees
    When: M22-beta, feature map
