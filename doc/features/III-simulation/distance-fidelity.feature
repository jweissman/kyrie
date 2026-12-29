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
    Status: open (29 Nov; measured 29 Dec, nothing mended): what is held comes to the state the eager life has, but
      eight of its consequences bear the arrival's watch and not their own, and an arrival after a long wait takes six
      seconds. Open until each bears its own, every offstage process is so held, and no one press pays for the wait
    Evidence: s0's far stories held till they are come to, beside the same world installed whole: 18 arrivals, each
      with the act after it, in seconds, median / p95, on the owner's machine under load
      | | arrival, held | eager | next act, held | eager | arrival once taken up between frames (the taking up) |
      | at once | 1.90 / 4.04 | 0.47 / 1.52 | 0.22 / 2.32 | 0.27 / 1.16 | 0.61 / 1.48 (1.52 / 2.77) |
      | after 200 quiet hours | 6.09 / 9.41 | 0.52 / 1.19 | 0.19 / 5.81 | 0.30 / 1.11 | 0.66 / 1.72 (5.51 / 8.40) |
      | one act between | 5.23 / 8.38 | 0.47 / 1.41 | 0.21 / 6.33 | 0.21 / 1.43 | 0.79 / 1.40 (4.94 / 7.43) |
      | three far deaths between | 4.56 / 6.54 | 0.45 / 1.05 | 0.22 / 6.97 | 0.22 / 0.93 | 0.64 / 1.37 (4.30 / 5.55) |
      What costs is the catching up (0.08 s at once, 3.55 after 200 hours; installing, the next, 0.73): it grows with
      the watches waited times the stories taken up together, six to eleven near a town. For nine stories over 1,200
      watches, 3.05 s: the rules' two passes 0.95, the people's choosing 0.89, bodies 0.60, facts projected again 0.48.
      Holding back saves nothing over a long wait: it gathers the work into one press. 200 hours take 7.4 s held and
      11.9 whole, and the 4.4 between them is what taking the nine up then costs.
      What each story owns, on arrival and after the next act, and what the company sees are the same in all 72; of
      1,923 consequences each story's come in the same order, 1,915 at the same watch. The other eight are doors opened
      and plates allowed as a story is settled in
    How: a deep site's dawns are caught up one by one (DeepTime); wanted is the same contract for every offstage
      process, each step under the rules, measured against stepping it live
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Platform › Incremental
      Computation, Causality, and World Time: "Deferred and catch-up simulation without cheating the world"
    Note: crosses III world-goes-on and V lazy-history
    When: M22-beta, feature map
