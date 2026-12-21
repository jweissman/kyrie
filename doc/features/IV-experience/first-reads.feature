# IV. Experience › Reading what is met.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: A person and a room read before acting: tone, threat and intent, a first glance that can mislead
  What a glance gives and what closer attention corrects; the cues that a situation is about to turn.

  Scenario: Misreading the room: a quick look gives a clean story that is wrong, and the full reading corrects it
    Spec: test/ombra-chapel.test.ts
    In: Chapel Island: the lamp-room
    Test: a quick look gives a clean story that is wrong, and the full reading corrects it
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Experience › Deep State Meets
      Partial Perception: "Misreading the room"
    Note: crosses III belief and evidence

  @OR-3165 @P2 @requirement
  Scenario: Misreading a person: a desperate one taken for a threat, a quiet corner for safe ground
    Wanted: Misreading the room, of people and places: getting the tone, threat or motive wrong at first glance (a
      desperate person taken for a threat, a quiet corner for safe ground) until closer attention or an act reveals
      otherwise, in the generated world and not only an authored lamp-room
    Status: open (29 Nov)
    How: a glance's reading of a person's mood and a place's danger drawn from what is seen, which can differ from the
      truth (III mood, threat-perception) and is revised by a look or an act
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Experience › Deep State Meets
      Partial Perception: "Misreading the room"
    Note: the lamp-room is met; people and places in general are this row
    When: M22-beta, feature map

  Scenario: Reading intent before steel is drawn: a trouble warns before it fights, and the company may say it was mistaken and go
    Spec: test/troubles.test.ts
    In: the first town’s troubles
    Test: warns before it fights: the company is given the length of a breath, and may say it was mistaken and go
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Experience › Encounter Dynamics,
      Stances, and Shifting Momentum: "Reading intent before steel is drawn"
    Note: crosses III threat-perception and I engagements
