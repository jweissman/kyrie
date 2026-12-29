# III. Simulation › People's motives, memory and bonds.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: People pursuing ordinary and extraordinary aims while the company is elsewhere

  Scenario: Agents acting on their own leads: rivals for a deep site's prize set out on the second morning and leave their mark on each level
    Spec: test/deep-rivals.test.ts
    In: rivals for a deep site's prize
    Test: set out on the second morning, as the talk has it, and leave their mark on each level they pass
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Experience › Offstage Causality &
      Delayed Consequences: "Agents and actors acting on their own leads"
    Note: crosses III participants-act

  @OR-13581 @P1 @requirement
  Scenario: The village has lived a season before anybody comes to it
    Wanted: A past that was played and not told: the village's people deal, owe, quarrel and go down by the rules they
      will go on by, for a season before the life begins, each act kept as an event with who, whom, what and when. What
      they say of the past is said from that record, whoever saw a thing knows it, and an old acquaintance (OldTies) is
      one the record holds. "Alarion sold you a map" is a line with no sale behind it | the owner, 29 December (asks/2026-12-29-what-beta-was-for.md; DR-580)
    How: the kept event first, and the first town's acquaintances made of it; then its dealings and debts; drawn with
      the world, keyed, and never again on a visit
    Status: open (29 Dec)
    When: M22-beta, Game
