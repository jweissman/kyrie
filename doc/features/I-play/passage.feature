# I. Play › Travel.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Passage arranged between cities

  Scenario: A hand aboard a short-handed vessel is paid at the far end
    Spec: test/features/world/short-handed-staged.pin.test.ts
    In: the Short-Handed Passage, staged
    Test: a hand aboard at the hour meets the trouble, and is paid at the far end

  @OR-452 @P2 @direction @deferred
  Scenario: Relational pins (gamma G3)
    Wanted: Relational pins (gamma G3): a required relationship between places declared and assembled, executable
      through the ordinary travel, economy and rules, with its costs, time, hazards and permissions; first, passage
      arranged in Aline toward Dun Rìerdan; teleportation only as the supported rules allow, never for a city merely
      known | the owner's direction, 24 Nov (doc/design/direction-2026-11-24-civilization.md)
    Status: deferred (24 Nov)
    How: M22-gamma (doc/architecture/mission-22-gamma/COMMISSION.md); beta prepares only its proving cases
    When: M22-gamma, World

  @OR-2634 @P2 @requirement
  Scenario: Obstacle ways, so that a leap, a swim and a crossing mean something
    Wanted: Obstacle ways, so that a leap, a swim and a crossing mean something (lizardfolk-1129's slice 4, not built):
      a way may ask for a leap (brawn), a swim (brawn, or the swimmer's own speed) or a crossing (tumbling), written in
      Kyr as the way's requirement with a check, a consequence on failure and a way round; the lizardfolk's +2 on all
      three (the SRD's +4 on Jump, Swim and Balance halved; Trait.checks, keyed by the obstacle as well as the skill),
      their Hold Breath taking a flooded passage others cannot (the breath capability, Grand Tour's, made the rules'),
      and water ways a swimmer crosses where others go round | lizardfolk-1129's brief, 29 November
    Status: open (29 Nov)
    How: acceptance: an obstacle relation on a passage in the rules (passages.kyr: asks(way, obstacle), its skill and
      difficulty, its hazard on failure), an act that crosses it by a check (Resolve check) and go refusing it, a
      check of a swim reading the swimmer's +2 and a swim speed's sure crossing (automaticChecks); a few placed in the
      reference game's deep and on its marsh ways once the world gate allows (the owner: no more world content until a
      fifth expedition is willingly made), each walk mended to prove what it proved
    When: M23, rules

  @OR-6295 @P3 @direction
  Scenario: A sea crossed by ship, so no land of the world lies beyond every way there
    Wanted: The great seas (data/imbar/shape.json) are the world's organic barriers, crossed by ship: today no
      passage over them exists ("the vessel and the sea passage, to come"), so the Southern Continent, beyond the
      Southern Sea's row, is reached by no means, and the Eastern Ocean's islands are only named | the worldbeyond-1201
      builder, 1 December, under the owner's ruling of that day (doc/architecture/world-beyond-1201.md)
    Status: open (1 Dec)
    When: M22-beta, World
