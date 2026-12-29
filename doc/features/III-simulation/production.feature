# III. Simulation › Work, production and logistics.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Production by labour, skill, tools, time, place and inputs

  @OR-9258 @P3 @requirement
  Scenario: One village, one route, one workshop, three trades that need each other
    Wanted: A fishing village: the fishers need nets, the netmaker needs flax from the inland farm, and the salt to
      keep the catch comes up the coast road. The stocks are counted: barrels of salt fish in the store, flax in the
      loft, coin in the reeve's box. When the company buys the last of the salt for its expedition, the catch spoils
      the next week, the netmaker has no buyer and the price of fish in the first town rises. The simulation becomes
      interesting before it becomes an encyclopedia | the owner's archaeology, 21 December
      (asks/2026-12-16-archaeology.md, E08 (and the owner's first practical step))
    How: goods as quantities with stocks and flows through processes and households (III quantities,
      processing-stages, supply-breaks); one village, one trade route, one workshop and three interdependent
      occupations first, a gamma creative commission (the fishing cooperative)
    Status: open (29 Dec): activated by DR-580, the shop and one band of the first village first, the rest gamma's
