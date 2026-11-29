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
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md), Platform › Architecture, Rules,
      and Emergent Friction: "Scale-appropriate representation"
    Note: crosses III distance-fidelity
    When: M22-beta, feature map

  Scenario: Detail as you close in: a placement held back is, when first neared, what the world installed whole holds there
    Spec: test/lazy-placements.test.ts
    In: a placement held back until it is neared
    Test: is, when first neared, what the world installed whole holds there, and nothing else differs
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md), Platform › World Scale, Sprawl,
      and Unvisited Edges: "Incremental detail as you close in"
    Note: crosses V lazy-history and order-free-identity
