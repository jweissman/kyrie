# III. Simulation › Land, weather and the turning year.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Fire, smoke, water, light and sound reaching what is near them

  @OR-9265 @P3 @requirement
  Scenario: A lamp knocked over in the corn-store
    Wanted: In the corn-store the rats knock over the company's lamp. The oil catches; the fire lights the loft so the
      hole in the wall is seen, warms the frozen hinge so the door gives, sets the sacks burning so the rats flee, and
      threatens the loft above where the miller's daughter sleeps. What fire does depends on what it reaches, and a
      spell, a tool or a creature that makes fire works on the same properties of the same things | the owner's
      archaeology, 21 December (asks/2026-12-16-archaeology.md, G01)
    How: materials with properties (burning, heat, light) that elements spread to by adjacency (III materials,
      elements-spread), one rule for fire whatever its source
    Status: open (21 Dec): recorded, not activated; in no slice or queue
