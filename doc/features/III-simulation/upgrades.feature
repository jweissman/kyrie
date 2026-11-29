# III. Simulation › Skills, tools, craft and mechanisms.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Things improved, changed, enchanted, grafted or combined, keeping who they are

  Scenario: Specialised objects under ordinary rules: the masters' fine wares are the fine make laid over their kind
    Spec: test/small/item-overlays.test.ts
    In: items as a base and overlays
    Test: makes the masters' fine wares the fine make laid over their kind: +1 to hit, the SRD's masterwork
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md), Platform › Objects, Claims, and
      Custody Across Systems: "Mutating or specialized objects"
    Note: crosses III enchantment
