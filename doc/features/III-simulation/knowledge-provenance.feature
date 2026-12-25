# III. Simulation › Perception, evidence and knowledge.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Knowing how a thing is known: seen, taught, remembered, told, inferred, read

  Scenario: What was read is known as read, in the notice that said it
    Spec: test/small/where-it-came-from.test.ts
    In: where what is known came from
    Test: is the notice, where a notice was read
