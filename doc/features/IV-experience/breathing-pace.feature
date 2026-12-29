# IV. Experience › Pace and pressure.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Pacing that breathes: quiet, preparation and watching that set up tension and payoff
  Ordinary travel, trade and preparation as the ground that makes a turn sharp and a breakthrough earned.

  Scenario: Quiet, tension and payoff: the reference loop trades, finds the way down, descends, retreats, recovers, sells and descends again
    Spec: test/features/world/the-reference-loop.pin.test.ts
    In: World › The reference loop
    Test: trades with both traders, finds the way down in the old woods, descends, retreats, recovers, sells and
      descends again
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Platform › Playing (Emergence You
      Can Actually Read): "Moments of quiet, tension, and payoff"
    Note: crosses II expedition-economy

  Scenario: A trader with no fresh answer or useful bargain lets the conversation end
    Spec: test/small/trade-drawn.test.ts
    In: the counters here, drawn by a talk
    Test: leads with the way on from the talk when a trader has only old answers and nothing useful to trade
    Sources: OR-10370

  @OR-3187 @P3 @direction
  Scenario: Pace that breathes, measured: quiet stretches setting up sharp turns
    Wanted: Moments of quiet, tension and payoff measured as a rhythm: ordinary travel, preparation and observation
      setting up sharp turns, tight corners and earned breakthroughs, not a flat run
    Status: open (29 Nov)
    How: the composition by contrast (doc/design/direction-2026-11-26-composition.md) read off a walk: tension's rise
      and fall turn by turn (VI ruts-seen)
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Platform › Playing (Emergence You
      Can Actually Read): "Moments of quiet, tension, and payoff"
    Note: the loop is met; the rhythm measured is this row
    When: M22-beta, feature map

  Scenario: holds every count at or under its ratchet
    Spec: test/repetition-census.test.ts
    In: the repetition census
    Test: holds every count at or under its ratchet

  Scenario: A trader has finished speaking and the company can take its leave
    Spec: test/small/trade-drawn.test.ts
    In: the counters here, drawn by a talk
    Test: leads with the way on from the talk when a trader has only old answers and nothing useful to trade
    Sources: OR-10370

  @OR-5445 @P2 @direction
  Scenario: Fewer turns with nothing new
    Wanted: Fewer turns with nothing new: in 280 of the repetition census's 441 turns the company learns no fact, gains
      no thing and stands nowhere new; the wanderer on s0 in 98 of 120 (scripts/repetition-census.ts,
      doc/design/economy-1201.md (archived: docs-prune-2026-12-28)) | the boredom-1201 builder, 1 December
    Status: open (1 Dec)
    How: read the census's empty turns by kind (a way back through rooms been, a wait, a talk said again) and fold the
      largest at its layer; the census's `empty` ratchet falls
    Progress (1 Dec, boredom2-1201): read by kind over the census, the empty turns are ways to places been (80 of 207),
      talk (53), waits (24). A talk with nothing new left to say now leads with the leave (TalkQuestion.rested): the
      gold-follower's ten turns asking Carlin again at Redkeep's gate are gone, empty 57 -> 56 per hundred. Tried and
      not kept: a way to an idle place (CompanyRecall.idle) passed over as one led too long; unchosen past the eighth
      10 -> 3 and the longest run 16 -> 10, but the wanderer then lived 71 turns, not 38, and its wandering raised
      empty to 58 and told again to 22 per hundred. The ways class wants a
      measure that does not move with one walker's survival
    When: M22-beta, Game

  @OR-5951 @P2 @requirement
  Scenario: The repetition census walks a life that comes back
    Wanted: The repetition census walks a life that comes back: its s0 gold-follower makes one return in 120 turns and
      its wanderer none, so what changes between visits (the Room That Grows, OR-5950: a new thing at each of five
      returns of the quantity gate's careful life) moves its empty turns only 65 to 63 a hundred | the variety-1201
      builder, 1 December
    Status: open (1 Dec)
    How: a third s0 walk in the census, the careful player's five expeditions (scripts/quantity/expeditions.ts) read
      turn by turn as the others are, so that a return's news is counted where it is met
    When: M22-beta, Instruments

  @OR-7424 @P3 @direction
  Scenario: A wait the engine knows will be long is filled, not blank
    Wanted: Where the engine knows a preparation will take time (a long journey worked out, a world drawn at an
      entryway), the page shows the wait as the book would, with an epigraph from
      data/generation/tables/epigraphs.json, never a spinner over nothing | the owner, 4 December ("a busy-wait screen
      if we know something will take time to prepare … but I'd rather have the engine fast enough to not need them")
    Status: open (4 Dec), held: the engine made fast enough to need none comes first (BRIEF's targets: a first frame
      under 1 s, a turn under 30 ms); this is only for what is left long after that
    How: a direction; the engine's question says the wait is coming and how long it expects, and the page draws it
      in the one frame; the epigraphs are the sheet's (OR-7423)
    When: held, behind the speed targets
