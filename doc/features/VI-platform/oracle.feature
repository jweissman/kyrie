# VI. Platform › The engine.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: The oracle: what is seen, for a developer

  Scenario: is the engine's report: the seed, the commit, the place and the last act's command and timings
    Spec: test/features/interface/oracle.pin.test.ts
    In: Interface › The oracle
    Test: is the engine's report: the seed, the commit, the place and the last act's command and timings

  Scenario: is offered by the page only in a dev build, on this machine, or under ?oracle
    Spec: test/features/interface/oracle.pin.test.ts
    In: Interface › The oracle
    Test: is offered by the page only in a dev build, on this machine, or under ?oracle
