# VI. Platform › The engine.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Switching between a run, an inspection and a rendering, keeping one's place
  Moving between a live run, a snapshot, an inspection or a different rendering is immediate and keeps the place in
    the world.

  Scenario: Switching views keeps the place: one question carries every way from here whatever the focus
    Spec: test/small/one-question.test.ts
    In: one question on the frame
    Test: carries every way from here whatever the focus, the menu's own, and the page's Go… reads them there
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Platform › Operating (The Machine
      in Your Hands): "Frictionless switching between views, states, and modes"
    Note: crosses IV rows

  @OR-3185 @P3 @requirement
  Scenario: From a live run to a snapshot or an inspection and back, the place kept
    Wanted: Frictionless switching between a live run, a saved snapshot and an inspection state: each opened from play
      and closed back into it at once, keeping the place in the world
    Status: open (29 Nov)
    How: the oracle and the journey reader opened over a live run and closed into it, a snapshot opened beside it (VI
      oracle, moment-replayed)
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Platform › Operating (The Machine
      in Your Hands): "Frictionless switching between views, states, and modes"
    Note: focus and rendering are met; snapshots and inspection are this row
    When: M22-beta, feature map

  @OR-8597 @P2 @requirement
  Scenario: No hidden switch to an adventure, a world or a mode: each has a way in the player
    Wanted: "We really should avoid hidden flags and switches unless there's also some means _in the player_ to switch
      between adventures." Met for worlds the same evening: a campaign that is a world of its own is a row of New Game,
      page and terminal alike (FirstChoice's worlds; test/terminal-begin). Remaining, the address's switches, each
      given a way in the player or retired: ?world, ?campaign, ?dev (the campaigns page), ?origin, ?terrain, ?earned,
      ?opening, ?oracle, ?safe, ?stock, ?ident, ?look, ?face, ?sound | the owner, 14 December
      (asks/2026-12-14-cqs-switches.md (archived: docs-decisions-2026-12-28))
    Status: open (14 Dec)
    When: M22-beta, Game

  @OR-8598 @P2 @requirement
  Scenario: The world chosen before its console boots, each by a square-cut scene of it
    Wanted: "since the adventure decision makes the player choice, it has to come 'before' the boot of the fantasy
      console -- I just imagine a page with nice square-cut images of an actual scene rendered in both (rocketships or
      swords?)". An engine page before any world's title: its rows the worlds (FirstChoice's worlds), each a square-cut
      painting of a scene in it and its name (Tethys's the moon harbor's rocket); then that world's title, then New
      Game. New Game's "Another world" row then retired, one way in to each world. Acceptance: the chooser's contact
      sheet at 1280 and 390, page and terminal alike | the owner, 14 December (asks/2026-12-14-cqs-switches.md (archived: docs-decisions-2026-12-28))
    Status: open (14 Dec)
    When: M22-beta, Game

  @OR-8599 @P3 @direction
  Scenario: The untheme: the player's own look before any world's, and Cosmopolite's
    Wanted: "It's kind of an interesting question what the 'themeless theme' of the pre-fantasy console is; and maybe
      we could explore that 'untheme' as the player for Cosmopolite (intentionally already very stark/text-oriented)".
      The platform's own look, no setting's: one neutral type and ink, plain rules, no colour, no embers, no painting
      but the chooser's squares; the theme a world that declares none is given, as a global engine hint. Cosmopolite
      played on it with no theme work, as the proof that the player stands without Westernesse's look | the owner, 14
      December (asks/2026-12-14-cqs-switches.md (archived: docs-decisions-2026-12-28))
    Status: open (14 Dec)
    When: M23, Instruments
