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
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md), Platform › Playing (Emergence You
      Can Actually Read): "Moments of quiet, tension, and payoff"
    Note: crosses II expedition-economy

  @OR-3187 @P3 @direction
  Scenario: Pace that breathes, measured: quiet stretches setting up sharp turns
    Wanted: Moments of quiet, tension and payoff measured as a rhythm: ordinary travel, preparation and observation
      setting up sharp turns, tight corners and earned breakthroughs, not a flat run
    Status: open (29 Nov)
    How: the composition by contrast (doc/design/direction-2026-11-26-composition.md) read off a walk: tension's rise
      and fall turn by turn (VI ruts-seen)
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md), Platform › Playing (Emergence You
      Can Actually Read): "Moments of quiet, tension, and payoff"
    Note: the loop is met; the rhythm measured is this row
    When: M22-beta, feature map

  Scenario: holds every count at or under its ratchet
    Spec: test/repetition-census.test.ts
    In: the repetition census
    Test: holds every count at or under its ratchet

  @OR-5445 @P2 @direction
  Scenario: Fewer turns with nothing new
    Wanted: Fewer turns with nothing new: in 280 of the repetition census's 441 turns the company learns no fact, gains
      no thing and stands nowhere new; the wanderer on s0 in 98 of 120 (scripts/repetition-census.ts,
      doc/design/economy-1201.md) | the boredom-1201 builder, 1 December
    Status: open (1 Dec)
    How: read the census's empty turns by kind (a way back through rooms been, a wait, a talk said again) and fold the
      largest at its layer; the census's `empty` ratchet falls
    When: M22-beta, Game
