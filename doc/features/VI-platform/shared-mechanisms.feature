# VI. Platform › Rules that compose.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Shared rules and mechanisms over one-off scripts
  Capabilities and constraints come from rules and structures that reach across scales and contexts, not bespoke
    branches.

  Scenario: Composable rules: each package installs and plays with only what it declares
    Spec: test/small/rule-packages.test.ts
    In: the shared rules, as packages
    Test: installs and plays each package with only what it declares
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Platform › Architecture, Rules,
      and Emergent Friction: "Composable rules and interactions with real side effects"
    Note: crosses VI layers

  Scenario: General mechanisms over one-off scripts: a Route compiles Sallowfield's riders to the pursuits once written by hand
    Spec: test/small/clock-routes.test.ts
    In: a Route
    Test: compiles Sallowfield's riders to the four pursuits written for them by hand, key for key
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Platform › Rule Generalization vs.
      Special-Case Exceptions: "General mechanisms over one-off scripts"
    Note: crosses V forms

  @OR-8704 @P2 @requirement
  Scenario: kyr-rules: a ruleset judged over Kyr alone, its cases verified in milliseconds
    Wanted: "a completely upstream kyr-rules module that just only imports kyr and judges consequences, can import a
      settings ruleset and run quick verifications over it extremely cheaply". A rule's case (a state, an act, the
      consequences it must have) run against a setting's ruleset with no runtime, campaign, catalog of the world or
      player; the corpus of rule cases counted and held to milliseconds a case. With OR-407's remainder (the tiny-world
      specs still on the whole of the shared rules and the canon) | the owner, 18 December
      (asks/2026-12-18-packages-and-inner-loop.md (archived: docs-decisions-2026-12-28))
      Archaeology (21 Dec, P13): beyond combat, an independent ecological ruleset as the second proof: production,
      material interaction, growth or social interaction simulated from a minimal installed ruleset without
      instantiating Westernesse (the allotment society of test/small/boundary-allotment the nearest today) | the
      owner's archaeology, 21 December (asks/2026-12-21-archaeology.md, P13).
    Status: open (18 Dec)
    When: M22-beta, Instruments

  @OR-9693 @P2 @direction
  Scenario: Archetypes extracted from working examples: lances, walls, fields, motes, wards; then loot, creatures and enchantments
    Wanted: "Then extract archetypes from working examples: lances, walls, fields, motes, wards and other recurring
      structures. Parameterize their authentic commonalities through typed values, defaults and constrained variations.
      Preserve distinctive authored behavior. Apply the same method to loot, treasure, equipment, creatures and
      enchantments. The long-term implication is player-facing composition through enchanting and other crafts, but do
      not make a universal generator or spell-design interface a condition of initial Gamma content expansion. Measure
      the architectural dividend: new authored material should become easier to express, integrate, vary and verify
      without equivalent growth in native implementation." Acceptance: one archetype (the lance, say) written once with
      typed parameters and three spells of different media made from it, each keeping what is distinctive; the creative
      dividend's reading (OR-9516) rising for the kinds the archetypes cover | the owner, 23 December
      (asks/2026-12-23-design-threads.md)
    Status: open (23 Dec)
    How: Kyr's templates and Deem's typed values (OR-9515); the catalogue of authorable types (OR-9514) names each
      archetype's parameters
    When: M22-gamma, Instruments
