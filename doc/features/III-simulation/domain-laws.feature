# III. Simulation › Religion, magic and transformation.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Installed domains with their own laws, sources and limits of the uncanny

  Scenario: Every inner plane has its law and its element
    Spec: test/small/planar-laws.test.ts
    In: the planes' laws and Plane Shift
    Test: gives every inner plane a law, every harmful one an element, and says which elements an ability wards

  @OR-3163 @P2 @direction
  Scenario: Supernatural rules with teeth in ordinary scenes
    Wanted: Supernatural rules that have teeth in ordinary scenes: magic, spirits, bloodlines and omens bend what is
      possible in a town or on a road, with strange costs or side effects, and clash with local norms and laws
    Status: open (29 Nov)
    How: the planes' laws already bite (planar-laws); wanted is the same in Imbar's ordinary places: a law against
      casting, an omen read by the town, a bloodline that opens or shuts a door
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Experience › Myth & World
      Structure Colliding With Ground Truth: "Supernatural rules that have teeth in ordinary scenes"
    Note: crosses III custom-and-office and spell-anatomy
    When: M22-beta, feature map
