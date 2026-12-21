# VI. Platform › Saves and start-up.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: State that does not fit refused or mended cleanly: an old save, a stale act, a mismatched module set
  A save, snapshot, command or module set of another shape is diagnosed and refused or brought up to date, never let
    corrupt what follows.

  Scenario: A kept game that cannot be opened is refused on the title, said, and a new game offered
    Spec: test/begin-flow.test.ts
    Test: refuses a kept game it cannot open, says so on the title, and offers a new game
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Platform › Saves, Start-Up, and
      World Continuity: "Graceful handling of mismatched, partial, or legacy state"
    Note: crosses VI saves

  Scenario: Legacy state mended where it can be: a save that held a lit torch as needing care is brought up to date, any other difference refused
    Spec: test/small/care.test.ts
    In: who needs care
    Test: brings up to date a save that held a lit torch as needing care, and refuses any other difference
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Platform › Saves, Start-Up, and
      World Continuity: "Graceful handling of mismatched, partial, or legacy state"
    Note: crosses VI saves

  Scenario: Clean recovery: an absent or stale action is refused by the engine, in the page host and in the session alike
    Spec: test/action-identity.test.ts
    In: an absent or stale action
    Test: is refused by the engine, in the page host and in the session alike
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Platform › Operating (The Machine
      in Your Hands): "Clean recovery when something goes sideways"
    Note: crosses VI saves

  Scenario: A saved game or a campaign save of another shape or version refused whole, by every way in, said by what differs
    Spec: test/small/kept-refused.test.ts
    In: a saved game of another shape or version
    Test: is refused whole by every way in, said by what differs, and nothing of it made
    Sources: BRIEF §5C, "Integrity — one command, one history": clear incompatible-version diagnostics; never half
      loaded (OR-5030)
    Note: crosses VI saves

  Scenario: A game's record of another shape or version refused before any world is begun to replay it
    Spec: test/small/kept-refused.test.ts
    In: a game's record of another shape or version
    Test: is refused before any world is begun to replay it, said by what differs
    Sources: BRIEF §5C, "Integrity — one command, one history": a record replays only where its version is this
      build's (OR-5030)
    Note: crosses VI saves
