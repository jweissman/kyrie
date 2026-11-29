# III. Simulation › Religion, magic and transformation.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Installed domains with their own laws, sources and limits of the uncanny

  Scenario: Every inner plane has its law and its element
    Spec: test/small/planar-laws.test.ts
    In: the planes' laws and Plane Shift
    Test: gives every inner plane a law, every harmful one an element, and says which elements an ability wards
