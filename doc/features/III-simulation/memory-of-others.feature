# III. Simulation › People's motives, memory and bonds.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: People who remember what was done to them and with them

  Scenario: raises the keeper by a gift as her role esteems it: a provider by two, a teacher by one
    Spec: test/small/town-standing.test.ts
    In: the path to companionship with the first town
    Test: raises the keeper by a gift as her role esteems it: a provider by two, a teacher by one

  Scenario: rises for one who esteems an honest answer and not for one who does not
    Spec: test/small/town-standing.test.ts
    In: the path to companionship with the first town
    Test: rises for one who esteems an honest answer and not for one who does not

  Scenario: falls by two when the bell is sold instead of given back, and she says so
    Spec: test/small/town-standing.test.ts
    In: the path to companionship with the first town
    Test: falls by two when the bell is sold instead of given back, and she says so

  Scenario: Retaliation with a memory: a band lied to falls on the company a night later, when it comes back
    Spec: test/features/conflict/parley.pin.test.ts
    In: Conflict › A band answered more ways than one
    Test: lied to (seed p3), lets the tunnel slip, and after a night falls on the company when it comes back
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Experience › Escalation, Leverage,
      and Non-Binary Outcomes: "Retaliation with a memory"
    Note: crosses III choices (delayed fallout)
