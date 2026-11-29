# III. Simulation › Perception, evidence and knowledge.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Senses with their reach, keenness and limits

  Scenario: A danger is perceived a step off along a way by the Atlas's reach for woodcraft, and no farther
    Spec: test/small/atlas-perception.test.ts
    In: the atlas, perceived
    Test: perceives a danger a step off by a ranger's woodcraft, and no farther, nor by a warrior
