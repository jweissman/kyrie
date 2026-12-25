# II. World › Settlements.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Settlements by terrain and scale

  @OR-450 @P2 @direction @deferred
  Scenario: The eight principal terrains and the settlement matrix (gamma G0 + G1)
    Wanted: The eight principal terrains and the settlement matrix (gamma G0 + G1): terrains as an ontology over the
      generator's; settlements with scale, population, habitation, mobility and institutional complexity apart; each
      world a distinct settlement for each of six terrains × four scales (24, toward 32), none merely renamed; the
      nonstandard forms kept (the mobile Encampment, the Academy, the Necropolis, the ruined Arcology); the plains'
      and woodlands' columns the lead's (COMMISSION.md §3: the Stockade, Fairstead, Vallow, Iskarra; the Coaling,
      Bowerhold, Aelen, Thornwold); terrains beyond the eight wanted (tundra, jungle, marsh, archipelago first) | the
      owner's direction, 24 Nov (doc/design/direction-2026-11-24-civilization.md)
    Status: deferred (24 Nov)
    How: M22-gamma (doc/architecture/mission-22/gamma/COMMISSION.md); beta prepares only its proving cases
    Note: 23 December, the owner (asks/2026-12-17-design-threads.md): preserved, not replaced by a parallel plan;
      "Prefer a small set of intelligible scenario grammars realized through these material and cultural differences to
      dozens of cosmetically renamed fetchquests" (the grammars OR-9689); a character begins embedded in it (OR-9688)
    When: M22-gamma, World

  Scenario: Local character: two towns of different trades stock and price differently
    Spec: test/general-stores.test.ts
    In: a country's general stores and clothiers
    Test: stock by the trade of the place: two towns of different trades sell differently, each its own trade cheaper
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Platform › World Scale, Sprawl,
      and Unvisited Edges: "Crowding, sprawl, and local character"
    Note: crosses II country
