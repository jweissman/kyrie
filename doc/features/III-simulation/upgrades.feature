# III. Simulation › Skills, tools, craft and mechanisms.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Things improved, changed, enchanted, grafted or combined, keeping who they are

  Scenario: Specialised objects under ordinary rules: the masters' fine wares are the fine make laid over their kind
    Spec: test/small/item-overlays.test.ts
    In: items as a base and overlays
    Test: makes the masters' fine wares the fine make laid over their kind: +1 to hit, the SRD's masterwork
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Platform › Objects, Claims, and
      Custody Across Systems: "Mutating or specialized objects"
    Note: crosses III enchantment

  @OR-4002 @P3 @direction
  Scenario: Lesser and greater
    Wanted: Lesser and greater (superb) versions of spells, items and creatures, the SRD's tradition, as one structure:
      a version of a thing, not a separate thing, keeping each version's own effects where they differ
    Status: open (29 Nov)
    Sources: the owner (as cited); re-heard by the asks audit of 29 Nov from the bankrupt batch, where it was OR-157
      (doc/architecture/register-archive.md)
    When: re-heard, 29 Nov
