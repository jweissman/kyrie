# VI. Platform › World scale.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Cost kept to what is needed as a world grows, ages and fills
  Start-up, saving and transitions stay proportional to what is needed, not to the world's whole size or history.

  @OR-3179 @P2 @requirement
  Scenario: Cost that does not grow with a world's history
    Wanted: Cost scaling with world history, not just current screen: as worlds grow older, wider and more populated,
      start-up, saving and transitions do not bloat into heavy passes over irrelevant history
    Status: open (29 Nov)
    How: a measure of a turn, a save and a start on a long-played world against a fresh one (scripts/quality's
      walk-timings, a long walk), held by a ratchet
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Platform › Saves, Start-Up, and
      World Continuity: "Cost scaling with world history, not just current screen"
    Note: crosses VI incremental
    When: M22-beta, feature map

  Scenario: Bounded work: the working set starts near the world it holds, and acts in a room at a cost near the room
    Spec: test/working-set.test.ts
    In: the working set
    Test: starts in time near the world it holds, and looks and acts in a room at a cost near the room
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Platform › World Scale, Sprawl,
      and Unvisited Edges: "Bounded work when worlds get big"
    Note: crosses VI incremental

  @OR-7971 @P2 @requirement
  Scenario: Every memo kept under one budget, weighed and reported
    Wanted: The cache registry of the spike (cache-1212: Caches and Cache in kyr-lang) adopted as the one way to keep a
      memo, by layer, with its scope (process, world, life) and its weight; the host sets the budget (small for a spec
      worker, larger for the page); hits, misses and bytes reported per cache, and a memo that saves no time deleted,
      not tuned; a ratchet counts the caches not yet registered (327 made at module load). The three largest dead
      memos were deleted first (r3-1213: 131 MB, the heap after a walk's start 192.9 to 156.2 MB) | the lead's spike
      (cache-spike.md), the r3 brief, 7 December
    Spec: packages/kyr-lang/test/caches.test.ts
    In: caches under one budget
    Test: drops the least lately used entry of any cache when the budget is passed
    Status: closed (24 Dec, triage-1224): the registry is on main (kyr-lang's Caches and Cache: layer, scope, weight,
      one budget the host sets, 24 MB for the player and 6 MB for a spec worker), its hits, misses and bytes counted
      per cache and one scope let go alone (packages/kyr-lang/test/caches.test.ts); ParseCache's and ModuleBundle's
      parses, rules joined and situations drawn moved onto it (none saves no time: deleted none); the memos outside it
      counted by layer and held from rising (scripts/memo-census.ts, test/small/memo-census, "gain none"); weighed
      after the gate's walk by scripts/performance/memo-weights.ts (cache-spike.md, the first slice). The remainder is
      OR-8058, filed in the buglist on 8 December: the weak caches keyed by a world onto the registry with a world's
      scope, weighed; CompiledModules onto it; the census brought down, each memo earning its place · before: open
      (14 Dec), the remainder said as still to file
    When: M22-beta, Instruments

  @OR-8146 @P3 @requirement
  Scenario: A latency overlay in dev mode
    Wanted: On the page in a dev mode each press shows its settle time and its split across engine, frame and page, so the
      browser p95's cost is seen locally, not only on CI | the lead's proposal, taken by the owner, 9 December (asks/2026-12-09-low-hanging.md (archived: docs-decisions-2026-12-28))
    Status: open (9 Dec)

  @OR-8635 @P1 @direction
  Scenario: An act in microseconds
    Wanted: The engine as a tree of decisions, the company at one node: a routine act settled in microseconds, so that
      experiment is smooth (a walk of thousands of acts a few seconds); measured by layer as the beta's targets are,
      and the embarrassing costs found first (the 5.5 s attack on the oubliette's rats of the owner's talirawe life) |
      the owner, 15 December (asks/2026-12-15-tethys-company-rail.md (archived: docs-decisions-2026-12-28))
    Status: open (15 Dec)
    When: M22-beta, Instruments

  @OR-8058 @P2 @requirement
  Scenario: A world's weak caches are made through the registry, weighed and bounded
    Wanted: (OR-7971's remainder, 8 December) The heap a life keeps lies in weak caches keyed by a world, which the cache registry neither weighs nor bounds: after a warm walk the strong memos hold about 3 MB, and 125 MB stays once every named cache is let go (world-memory). Wanted: the world-scoped weak caches made through the registry with a world's scope and weighed; CompiledModules' own count limit onto the registry; the browser's ParseKeep measured (it holds every parse besides ParseCache); the memo census (235) brought down, each memo earning its place | the cache builder (caches-1214)
    Status: open (8 Dec)
    When: M22-beta, Instruments
