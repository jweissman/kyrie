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
