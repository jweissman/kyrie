# VI. Platform › The engine.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: The machine's limits declared and held: budgets, capacities and modes
  Limits that are intentional and legible, so that they spark craft rather than mysterious stalls.

  Scenario: Honest limits: the foreground is four, and room is made for what stands beside the acts
    Spec: test/small/foreground.test.ts
    In: the foreground of four
    Test: is four where nothing stands beside the acts, and room is made for what does
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md), Platform › Operating (The Machine
      in Your Hands): "Crisp machine boundaries and honest limits"
    Note: crosses IV rows
