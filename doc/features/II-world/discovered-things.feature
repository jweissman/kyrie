# II. World › Exploration and adventure sites.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Exploration finding places, resources, ways, dangers, dwellers and old evidence

  @OR-8126 @P2 @requirement
  Scenario: Explore, a table rolled at every outdoor region
    Wanted: "Explore…" at every outdoor region of the hex, an hour's act rolling a Deem table keyed by the region, the day and
      the company: a point of interest not yet known, a person, a hook (OR-8127), tracks, a forage, an encounter or
      nothing said plainly; weights by the region's kind and what is left to find; every find written to the world | the owner, 9 December (asks/2026-12-09-living-hex.md; doc/design/proposal-2026-12-09-living-hex.md)
    Status: open (9 Dec)
