# III. Simulation › Combat, danger and survival.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Great foes that change the field and want an indirect approach

  @OR-9245 @P3 @requirement
  Scenario: The wyrm whose weakness is learned by watching it feed
    Wanted: No company of the fifth level can outfight the wyrm under the cold lake. But a fisher has seen it come up
      only at the turn of the tide, and only where the old outflow runs warm; a scholar in the town knows what such
      beasts are when the warmth fails. Watched for three days, its habits show the way: close the outflow, and it
      comes up slow and cold. The victory is found, not rolled | the owner's archaeology, 21 December
      (asks/2026-12-21-archaeology.md, B08)
    How: a great foe's advantage tied to conditions of the world (a source of power, terrain, an ally), each a fact
      the company can learn by watching, study or talk and change by an act (III knowledge-opens, signs-of-life)
    Status: open (21 Dec): recorded, not activated; in no slice or queue
