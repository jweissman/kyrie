# III. Simulation › Work, production and logistics.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Work scheduled and delegated, not watched every moment

  @OR-9263 @P3 @requirement
  Scenario: Aled sent to Merrow with the mule and standing orders
    Wanted: The company cannot leave the barrow, so Aled is sent to Merrow with the mule, twenty coin and an order:
      buy rope and lamp-oil, ask after the Hesk reeves, be back in six days. He travels, buys, hears that the reeves'
      last son is dying and stays a day to see him, and comes back on the seventh with the rope, the news and less oil
      than asked. He might have been robbed, or refused to go; he improvised, and he reports what happened | the
      owner's archaeology, 21 December (asks/2026-12-16-archaeology.md, F09)
    How: delegation as a standing commitment of a companion (OR-8648) with orders, provisions and a report, its
      outcome advanced on the world's clock (VI incremental's advance, OR-8473)
    Status: open (21 Dec): recorded, not activated; in no slice or queue
