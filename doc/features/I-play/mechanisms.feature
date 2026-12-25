# I. Play › Scenes and their acts.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Puzzles and mechanisms

  Scenario: opens a way with a clue and a key found in another place: the key and its door, at the hour the slate tells
    Spec: test/features/world/exploration.pin.test.ts
    In: World › Environmental interaction and puzzles
    Test: opens a way with a clue and a key found in another place: the key and its door, at the hour the slate tells

  Scenario: a puzzle of reasoning other than a riddle, its solution read from the world
    Wanted: a puzzle of reasoning other than a riddle, its solution read from the world
    Toward: test/features/world/exploration.pin.test.ts (World › Environmental interaction and puzzles: it.todo)

  Scenario: lets the king's men up to the door at the first dawn the company is off the level
    Spec: test/features/world/kings-door.pin.test.ts
    In: World › A seal broken, read later
    Test: lets the king's men up to the door at the first dawn the company is off the level

  Scenario: keeps them where they were when it is set back first, or while the company stays
    Spec: test/features/world/kings-door.pin.test.ts
    In: World › A seal broken, read later
    Test: keeps them where they were when it is set back first, or while the company stays

  Scenario: is offered once every room on the way has been walked, and takes as long as they would
    Spec: test/features/world/known-way.pin.test.ts
    In: World › Known ground crossed in one act
    Test: is offered once every room on the way has been walked, and takes as long as they would

  Scenario: is shut, and says so, once a band that does not let the company be has come onto the way
    Spec: test/features/world/known-way.pin.test.ts
    In: World › Known ground crossed in one act
    Test: is shut, and says so, once a band that does not let the company be has come onto the way

  Scenario: sees newcomers at the way onto the level, and finds them dug in a dawn later
    Spec: test/features/world/delay-costs.pin.test.ts
    In: World › What goes on below, seen and costly
    Test: sees newcomers at the way onto the level, and finds them dug in a dawn later

  Scenario: lets the king's men a room further up each dawn the door stands broken, seen at the way in
    Spec: test/features/world/delay-costs.pin.test.ts
    In: World › What goes on below, seen and costly
    Test: lets the king's men a room further up each dawn the door stands broken, seen at the way in

  @OR-1222 @P2 @requirement
  Scenario: Open and seal a way by art, the remainder of OR-1103
    Wanted: Open and seal a way by art, the remainder of OR-1103: `Try sealing on it.` and `warded(w)` in `barred` (a
      ward set on the stair holding the bone hounds below while the company rests), and a way's own lock opened by
      `Try opening on it.` as a thing's is | the abilities builder, slice 5, 26 November
    Status: open (26 Nov)
    How: data and kernel rules; acceptance: a ward on the reference dungeon's stair holds the level's dwellers below
      through a rest
    When: M22-beta, Instruments

  @OR-340 @P2 @requirement
  Scenario: Puzzles and mechanisms
    Wanted: Puzzles and mechanisms: the capability as its pins hold it (opens a way with a clue and a key found in
      another place: the key and its door, at the hour the slate tells; a puzzle of reasoning other than a riddle, its
      solution read from the world) | the feature map, 24 Nov (doc/architecture/feature-map.md: a capability pinned
      that no request asked for)
    Status: open (24 Nov)
    How: 1 of 2 pins met; open: a puzzle of reasoning other than a riddle, its solution read from the world
    When: M22-beta, feature map

  @OR-1139 @P3 @direction
  Scenario: Each wonder a singular instrument (the owner, 26 November)
    Wanted: Each wonder a singular instrument (the owner, 26 November): an interactive rendering in three-space of
      something the wonder is, musical or visual, more than a generic puzzle or trap, as the birth sign's firmament is
      and as the lock that moves under a long press would be; kept as an idea until the world holds more wonders and
      meaningful things to do with them | the owner, 26 November
    Status: open (26 Nov)
    How: a direction, kept whole, not commissioned; the core pages' contact run leaves wonder out until a wonder has
      its instrument
    When: M22-beta, Game

  Scenario: is open to a company that leads somebody along it
    Spec: test/features/world/known-way.pin.test.ts
    In: World › Known ground crossed in one act
    Test: is open to a company that leads somebody along it
