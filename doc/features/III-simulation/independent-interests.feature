# III. Simulation › Law, crime and politics.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Officials, rivals, criminals and ordinary folk each with their own ends

  @OR-7520 @P3 @requirement
  Scenario: A bounty hunter hunts an elf wanted dead or alive, and strikes only by night
    Wanted: The owner's first encounter (4 December): a bounty hunter comes to the region's city for an elf of its
      ruling council, wanted dead or alive, who keeps a large retinue; the hunter attacks only at night. A smaller
      one (a hunter after anyone wanted) suits any inhabited place, uncovered by asking, rare. The settled-encounter
      table draws it (hunter, councillor: data/generation/tables/encounters.json) and writes nothing until it is built
    Status: open (5 Dec)
    How: waits on a pursuer with an aim of its own that moves by night toward a named person through a town (an
      errand of its own exists: guide "Someone on an errand of their own"; a target guarded by a retinue that fights
      for them does not), a bounty as a world fact (wanted, its price, who pays), and the region's city having a
      council; then an afoot.kyrt group `hunter` and `councillor`, with a fragment spec
    When: M22-beta, World

  @OR-7742 @P3 @requirement
  Scenario: A guard bitten by a werewolf, two days before the full moon
    Wanted: A guard swears a werewolf bit him; the full moon is in two days; he is a known liar (the owner's third
      encounter for a city) | the owner, 4 December (the six city encounters; the others are OR-7520 to OR-7524)
    Status: open (7 Dec, register-1207)
    How: a situation drawn in a town
    When: M23, World
