# III. Simulation › Households, companies and institutions.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Companions given bounded orders, who refuse the unreasonable

  @OR-9243 @P3 @requirement
  Scenario: A wounded companion keeps the door without being told every turn
    Wanted: Aled, his arm bound, is told to hold the door of the barrow's stair-foot while the others search the hall.
      He keeps it: he braces it when the dead push, calls out when it starts to give, and falls back to the company
      when it breaks, all without being asked each round. Told to hold it to the death, he refuses; that is not an
      order he takes from someone he met a month ago | the owner's archaeology, 21 December
      (asks/2026-12-16-archaeology.md, B (the owner's encounters))
    How: a bounded standing order as a companion's policy read by the fight's clock (OR-8489's automations), with a
      refusal grounded in the bond and the order's cost
    Status: open (21 Dec): recorded, not activated; in no slice or queue
