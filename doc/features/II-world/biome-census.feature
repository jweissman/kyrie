# II. World › Creatures and peoples.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: A terrain's peoples, beasts, gems and materials

  Scenario: Every living kind placed where its record says it lives
    Spec: test/natural-history.test.ts
    In: natural history
    Test: places every kind whose record says where it lives and how common it is, in a den or in the open

  @OR-453 @P2 @direction @deferred
  Scenario: The biome census (gamma G4)
    Wanted: The biome census (gamma G4): the owner's terrain correspondences (adapted people, gem, demonym, animal,
      materials) as default data, measured as distinct kinds of fact (demographic with the majority-adapted default
      and its justified exceptions; ecological; geological, grounded in deposits, production or exchange; cultural),
      reported as distributions, absences and exceptions over seeds; orcs as peoples of admixture a creative direction
      of its own | the owner's direction, 24 Nov (doc/design/direction-2026-11-24-civilization.md)
    Status: deferred (24 Nov)
    How: M22-gamma (doc/architecture/mission-22/gamma/COMMISSION.md); beta prepares only its proving cases
    Note: 23 December, the owner (asks/2026-12-17-design-threads.md): "Demonyms describe belonging to places, not
      exclusively ancestry. A Sea Dwarf or a Sand Elf should have a coherent geographic, cultural and potentially
      historical basis. The terrain correspondence tables must participate in actual generation, population, ecology,
      geology, production, trade, knowledge, naming, institutions and available activities": each correspondence read by
      a generator, never a table only a census reads
    When: M22-gamma, World
