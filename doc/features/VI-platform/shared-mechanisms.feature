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
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md), Platform › Architecture, Rules,
      and Emergent Friction: "Composable rules and interactions with real side effects"
    Note: crosses VI layers

  Scenario: General mechanisms over one-off scripts: a Route compiles Sallowfield's riders to the pursuits once written by hand
    Spec: test/small/clock-routes.test.ts
    In: a Route
    Test: compiles Sallowfield's riders to the four pursuits written for them by hand, key for key
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md), Platform › Rule Generalization vs.
      Special-Case Exceptions: "General mechanisms over one-off scripts"
    Note: crosses V forms
