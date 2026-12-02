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

  Scenario: A hex of the world is sketched from the seed and where it lies alone, the same from whichever side
    Spec: test/small/world-lattice.test.ts
    In: the world lattice
    Test: sketches a hex the same whoever comes there first, from whichever side
    Sources: the owner, 1 December ("an infinite universe you can hexcrawl through ... no hard barriers (other than
      oceans and mountains)"); the worldbeyond-1201 builder's prototype, wired into nothing
      (doc/architecture/world-beyond-1201.md: 1.8 to 2 µs a hex, a country's 280 hexes 0.4 ms, nothing kept)

  @OR-6292 @P1 @requirement
  Scenario: A leg into unvisited land installs nothing; the region is drawn ahead, and a place's rooms when it is entered
    Wanted: The world beyond realised by level, never a whole country at once: a leg into land not yet seen realises
      only its hexes' sketches (Lattice.at, inside the 5 ms journey-leg median: a leg's 49 hexes 0.1 to 0.2 ms); the
      realm's region (Deem's draw, its land, towns, roads, history: 30 to 45 ms) drawn ahead as the company nears it,
      between frames; and a settlement's or site's modules written and installed only as the company enters it, its
      scenarios held back as the first country's are (PendingPlacements). Today the whole country is written and its 8
      to 15 modules installed at the march-stone: kite's southern crossing 2.8 s unasked (drawn 0.78, installed 1.33),
      1.2 to 1.3 s asked (crossing-profile, local, 1 December) | the worldbeyond-1201 builder, 1 December
      (doc/architecture/world-beyond-1201.md)
    How: WorldAssembler.beyond split into the region (drawn ahead, kept as its digest) and its places (written per
      place); Frontier.prepare keyed by realm, not march-stone; held by an oracle that a place entered is what the
      country installed whole holds there, as test/lazy-placements does for the first country
    Status: open (1 Dec)
    When: M22-beta, World

  @OR-6293 @P2 @requirement
  Scenario: A place walked away from is folded to what the company changed there
    Wanted: Past a horizon (a realm away, or a day's travel), a place's installed modules are dropped and only what the
      company changed is kept (facts its acts wrote, people met and their fates, items taken, standings); entering it
      again regenerates it from its identity and replays that. Today nothing is ever unloaded (no uninstall exists),
      and a crossed country's modules hold the heap for the rest of the life (about 6 MB a module, memory-heap-1201) |
      the worldbeyond-1201 builder, 1 December (doc/architecture/world-beyond-1201.md)
    How: an uninstall in the runtime, its inverse held by a spec (install, act, fold, re-enter: the same world fact for
      fact); the region digests an LRU of about 30 KB a realm
    Status: open (1 Dec)
    When: M22-beta, Instruments

  @OR-6296 @P3 @requirement
  Scenario: The session owns the world's realisation, not each client
    Wanted: Whether the world goes on and how it is realised is the engine's: today each client builds its own
      Frontier by its own test that the campaign is generated (web/engine/engine-host.ts, src/cli/terminal-play.ts,
      src/cli/play-tool.ts, src/autoplay/run.ts, scripts/sim-bench.ts), and an authored campaign's world ends at its
      edge | the worldbeyond-1201 builder, 1 December (doc/architecture/world-beyond-1201.md)
    Status: open (1 Dec)
    When: M22-beta, Instruments
