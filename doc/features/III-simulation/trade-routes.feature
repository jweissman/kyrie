# III. Simulation › Commerce, property and livelihoods.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Markets, caravans and routes joining the work of different towns

  @OR-9259 @P3 @requirement
  Scenario: The ford silts up and the salt does not come
    Wanted: A spring flood silts the ford on the coast road and the salt carts stop. Within a fortnight the fishers
      cannot keep their catch, the tannery lays off its hands, and salt in the first town costs three times what it
      did. The company that clears the ford, or guards the long way round, restores what the route carried, and
      everyone along it knows | the owner's archaeology, 21 December (asks/2026-12-21-archaeology.md, E10)
    How: a route a carrier of capacities between places, a break felt by every process downstream (III supply-breaks,
      transport), its repair an act with consequences told by people
    Status: open (21 Dec): recorded, not activated; in no slice or queue

  Scenario: makes the inns at either end of a tolled road dearer, stops the company there, and remembers one that runs it
    Spec: test/generated-economy.test.ts
    In: generated campaigns
    Test: makes the inns at either end of a tolled road dearer, stops the company there, and remembers one that runs it
