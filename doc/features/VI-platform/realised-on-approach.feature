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

  @OR-6680 @P1 @requirement
  Scenario: A placement held back is taken up between frames, while the player reads, at a step the game records
    Wanted: The way that first brings the company within a hex of placements held back is not the act that installs
      them: a1's first way to the tower took up three (seven modules: installed, settled, caught up through the
      watches they waited, every creature's facts projected again), 300–400 ms of the act's 460–610 ms of engine
      headless (doc/architecture/perf/maturity-night-1201.md), the FEEL line's p95. What a command finds within reach
      (PendingPlacements.within, ahead) is taken up after the frame is drawn, between commands, as Frontier.prepare
      parses it ahead now; a command that comes first waits for it, as a crossing waits for a country drawn ahead.
    Status: open (1 Dec, maturity2-1201: design written, not built)
    How: the take-up becomes a step of the game's own, not an effect of the next command. (1) After a command's frame,
      the host asks the session for what is due (`PendingPlacements.due(campaign)`: those `near`, and those revealed),
      and runs `PlaySession.takeUp(ids)` in the background slot (EngineHost's idle work, as DangerAhead's), which
      installs each as `nearing` does now and records a transcript step `take-up:<ids>` with its digest (as
      `follow:` and `focus:` are steps of the session's own); its words, what the placements said in their watch,
      are kept on that step and told with the next frame (RuleWords: the record's perceptions, as `heard` does now).
      (2) Replay plays the step where it stands (`replay` meets `take-up:` and takes them up), so a transcript
      reaches the same digests whether or not the host had idled; a transcript without the step (an old one, a
      runner without idle) takes them up where the step would have been, after the command that neared them, as now.
      (3) The command that neared them no longer takes anything up (Frontier.expand skips `nearing` when the session
      takes up between frames); one issued before the background step ends waits for it (the host's preparing
      promise), so the world it acts on is the one with them. (4) A game kept between holds them as held, with
      `neared` as now. Nothing else of the world moves: the watch is the command's (`neared.at` the elapsed after
      it), the catch-up the same.
    Acceptance: (a) test/lazy-placements' walk with the step: each placement taken up by the step after the command
      that nears it, the world, rows and words at every step what the world installed whole has, and its transcript
      replayed (with and without the step) to the same digests; (b) ReadsOracle over a1's first ways holding every rule
      passed over; (c) first-ways: a1's way to the tower's engine time within 30 ms of a way into a place come to
      before (from 460–610 ms), the take-up timed in the background slot; (d) FEEL's settled p95 read again, the
      tower's way no longer its p95.
    Sources: maturity-1201's night (the lead, 1 Dec: "write up the design for taking held-back placements up between
      frames with a recorded step for replays")
    Note: crosses OR-127 (the act settled in the page), OR-5000 (the country beyond drawn ahead); the country beyond's
      crossing is the same shape (a road's march-stone neared), and once this is built the crossing can take it
    When: M22-beta, Instruments
