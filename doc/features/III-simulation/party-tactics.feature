# III. Simulation › Households, companies and institutions.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: A party that plans manoeuvres and preparations together

  @OR-9244 @P3 @requirement
  Scenario: The healer keeps one spell for the retreat
    Wanted: Before the company goes down to the captain's camp it agrees a plan: the healer keeps one cure for the way
      out whatever happens, the archer marks the captain first, and if the captain's brother joins, they leave. In the
      fight the healer refuses to spend that last spell on a scratch, and when the brother comes down the ladder the
      company goes as it agreed. The plan made at the fire is what decides the fight | the owner's archaeology, 21
      December (asks/2026-12-21-archaeology.md, B05 (the owner's encounters))
    How: a party plan as a set of policies and a retreat threshold set before an engagement and read by every member's
      automation (OR-8489, OR-1203)
    Status: open (21 Dec): recorded, not activated; in no slice or queue
