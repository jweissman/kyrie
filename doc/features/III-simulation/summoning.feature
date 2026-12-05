# III. Simulation › Religion, magic and transformation.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Summoned and planar comers who keep who and whence they are

  Scenario: Summoned vermin fight for their summoner
    Spec: test/summoning.test.ts
    In: summoning
    Test: calls vermin that fight for their summoner, as many as the dice say

  @OR-7757 @P2 @requirement
  Scenario: Vermin as a batch from the terrain
    Wanted: Summon Vermin draws from a fixed list (rat, spider, centipede); wanted, a vermin batch (rats, spiders,
      beetles) drawn by terrain and family, and abilities centred on it | the owner's addendum, 6 December; the
      oubliette's gap analysis
    Status: open (7 Dec, register-1207)
    How: a Deem table by terrain
    When: M22-beta, World
