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
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md), Platform › Saves, Start-Up, and
      World Continuity: "Cost scaling with world history, not just current screen"
    Note: crosses VI incremental
    When: M22-beta, feature map

  Scenario: Bounded work: the working set starts near the world it holds, and acts in a room at a cost near the room
    Spec: test/working-set.test.ts
    In: the working set
    Test: starts in time near the world it holds, and looks and acts in a room at a cost near the room
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md), Platform › World Scale, Sprawl,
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
    Status: open (7 Dec)
    When: M22-beta, Instruments
