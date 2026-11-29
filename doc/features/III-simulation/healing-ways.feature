# III. Simulation › Bodies, health and death.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Rest, medicine, surgery and magic that heal by different means and limits

  Scenario: A healing spell cast on another spends the caster's slot
    Spec: test/small/heal-npc.test.ts
    In: casting a healing spell on another person
    Test: heals the injured person and spends the caster’s spell slot
