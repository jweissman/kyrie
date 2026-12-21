# III. Simulation › Land, weather and the turning year.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Near things simulated closely, far things advanced in aggregate

  @OR-3180 @P2 @requirement
  Scenario: Catch-up that keeps the world's constraints
    Wanted: Deferred and catch-up simulation without cheating the world: when places, actors or processes advance
      offstage or are picked up later, catching up respects real constraints, time and friction rather than faking
      results or melting the clock
    Status: open (29 Nov)
    How: a deep site's dawns are caught up one by one (DeepTime); wanted is the same contract for every offstage
      process, each step under the rules, measured against stepping it live
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Platform › Incremental
      Computation, Causality, and World Time: "Deferred and catch-up simulation without cheating the world"
    Note: crosses III world-goes-on and V lazy-history
    When: M22-beta, feature map
