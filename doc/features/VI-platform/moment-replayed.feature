# VI. Platform › Verifying emergent play.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: A moment replayed and inspected: a seed, a turn, a failure
  A specific moment, seed or failure can be stepped into again and what the world thought then seen.

  Scenario: A moment replayed and inspected: the journey reader keeps each step as it was shown
    Spec: test/small/journey-reader.test.ts
    In: the journey reader
    Test: keeps each step as it was shown: the choice, where it stood, the scene, and the transcript to it
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Platform › Testing, Inspection,
      and Verification of Emergent Behavior: "Replaying and inspecting weird world states"
    Note: crosses VI oracle

  @OR-8145 @P2 @requirement
  Scenario: The owner's routes as one command
    Wanted: `bin/kyrie replay owner` plays the owner-style lives (a fresh life, the gold followed, through the oubliette and the
      first town) and prints a transcript judged by the cold-play judge's caps: gold loops, untold consequences, pages over
      four rows, silent stops | the lead's proposal, taken by the owner, 9 December (asks/2026-12-09-low-hanging.md (archived: docs-decisions-2026-12-28))
    Status: open (9 Dec)
