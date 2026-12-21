# II. World › Exploration and adventure sites.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Exploration finding places, resources, ways, dangers, dwellers and old evidence

  @OR-8126 @P2 @requirement
  Scenario: Explore, a table rolled at every outdoor region
    Wanted: "Explore…" at every outdoor region of the hex, an hour's act rolling a Deem table keyed by the region, the day and
      the company: a point of interest not yet known, a person, a hook (OR-8127), tracks, a forage, an encounter or
      nothing said plainly; weights by the region's kind and what is left to find; every find written to the world | the
      owner, 9 December (asks/2026-12-09-living-hex.md (archived: docs-decisions-2026-12-28);
      doc/design/proposal-2026-12-09-living-hex.md (archived: docs-prune-2026-12-28))
      Refined by the owner, 19 December (asks/2026-12-19-opening-variation-economy.md (archived: docs-decisions-2026-12-28)): "certain areas, eg large Jungles
      or Woods, but maybe Deserts etc might have an action 'Explore...' -- this could come up for large structures too.
      But it would just roll on a scenario table to see what you find, whether just a new POI in the hex, or roll an
      encounter table, or a treasure cache, or nothing. It should cost a fatigue point to perform." So: offered in the
      large areas (wood, jungle, desert, a great structure), not every room; the roll lands on a new point of interest
      in the hex, an encounter table rolled, a treasure cache (Deem's treasure tables), or nothing; its cost a fatigue
      point (no fatigue points in the rules yet: only weary; with the economy's slice, OR-8737). OR-8736 its duplicate
    Status: open (9 Dec)

  Scenario: is found by searching where it starts, without hearing of the trouble
    Spec: test/way-in.test.ts
    In: a hidden way in
    Test: is found by searching where it starts, without hearing of the trouble
