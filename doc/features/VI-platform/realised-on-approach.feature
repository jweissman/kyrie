# VI. Platform › World scale.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Detail realised on approach, never contradicting what was settled from afar
  Rough or distant facts sharpen into local detail when approached, and each scale carries only what it needs.

  @OR-3181 @P2 @requirement
  Scenario: Each scale carrying only what it needs: skirmish, leg, settlement, world
    Wanted: Scale-appropriate representation: what matters at a skirmish, a journey leg, a settlement or a whole world
      does not force every layer to carry every irrelevant detail at once
    Status: open (29 Nov)
    How: each scale's own representation (a fight's positions, a leg's receipts, a settlement's aggregates) and the
      contract for moving between them, measured by the working set
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Platform › Architecture, Rules,
      and Emergent Friction: "Scale-appropriate representation"
    Note: crosses III distance-fidelity
    When: M22-beta, feature map

  Scenario: Detail as you close in: a placement held back is, when first neared, what the world installed whole holds there
    Spec: test/lazy-placements.test.ts
    In: a placement held back until it is neared
    Test: is, when first neared, what the world installed whole holds there, and nothing else differs
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Platform › World Scale, Sprawl,
      and Unvisited Edges: "Incremental detail as you close in"
    Note: crosses V lazy-history and order-free-identity

  Scenario: A placement held back is taken up between frames, at a step the game records, the world as installed whole
    Spec: test/lazy-placements.test.ts
    In: a placement held back until it is neared
    Test: taken up between frames by a step of its own, is what the world whole holds, and replays so
    Status: closed (2 Dec, maturity3-1202, OR-6680): the session's step take-up:<ids> (PlaySession.takeUp), taken by
      the page's host while the player reads (EngineTakeUp: a moment's grace after the game is kept, given up for a
      command pressed meanwhile and the world put back), of what lies within two hexes or a hex of where one act goes
      (PendingPlacements.due); replayed where it stands, and a transcript without it taking them up after the command
      that nears them, as before. a1's way to the tower, headless with the player's moment: engine 449–764 → 81–116 ms
      (doc/architecture/perf/maturity-night-1201.md). Also: test/lazy-placements "is put back whole where its taking up
      between frames is given up for a command"
    Sources: maturity-1201's night (the lead, 1 Dec); built on the lead's word of 2 Dec
    Note: crosses OR-127

  @OR-6681 @P2 @requirement
  Scenario: The way after a placement taken up as cheap as any journey of its length, and a hand pressing at once spared
    Wanted: OR-6680's remainder. With the placements taken up between frames, a1's way to the tower is a journey's
      cost (81–116 ms of engine headless, like the way to w6, 77–102) against a way into a place come to before
      (27–51): the legs, not the taking up. And a hand pressing on at once (the FEEL line) is answered as before, the
      taking up given up for it (its p95 532/446 ms against 491–533/552–563), so the tower's way there still settles
      in 664–813 ms: what the world holds back cannot be taken up in the moments a rapid hand leaves.
    Status: open (2 Dec) · **2 Dec (maturity4-1202):** the catch-up's planner no longer makes the operators whole for
      each placement's module (OperatorTables carried across a join: 43.7–45.0 → 8.0–8.6 ms; the rapid tower way's
      engine 421–426 → 383–415 ms, life 1, interleaved). What remains of a rapid hand's taking up is diffuse, each module
      joined some 25–30 ms (its bundle loaded 13–15: composing 4–5, its namespace 3, its symbols 2; the join prepared
      3.5, declared 2.5, populated 2; settled 7 a placement), no part a factor (maturity-night-1201.md)
    How: a journey's legs read as one (a leg's watches and frame where nothing is told); and the taking up made
      cheaper where it cannot be moved (the creature facts, the catch-up's planner), measured by first-ways and FEEL
    Sources: maturity3-1202
    When: M22-beta, Instruments
