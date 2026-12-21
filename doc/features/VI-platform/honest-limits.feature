# VI. Platform › The engine.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: The machine's limits declared and held: budgets, capacities and modes
  Limits that are intentional and legible, so that they spark craft rather than mysterious stalls.

  Scenario: Honest limits: the foreground is four, and room is made for what stands beside the acts
    Spec: test/small/foreground.test.ts
    In: the foreground of four
    Test: is four where nothing stands beside the acts, and room is made for what does
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Platform › Operating (The Machine
      in Your Hands): "Crisp machine boundaries and honest limits"
    Note: crosses IV rows

  @OR-8602 @P2 @requirement
  Scenario: Kyrie balks at more than a million words
    Wanted: "1 million words overall does seem like a reasonable upper limit, for a ratchet but also maybe for Kyrie
      itself? We could balk on anything larger now that we've demonstrated we _can_ run it". Held now as the world
      gate's `words` ratchet (1,165,193, only falling, its goal a million). Once the corpus is under a million: the
      world gate and `bin/kyrie lint` refuse a corpus, or one campaign's installed modules, over a million words, said
      plainly (what is over, by how much) | the owner, 14 December (asks/2026-12-14-prose-volume.md (archived: docs-decisions-2026-12-28))
    Status: open (14 Dec)
    When: M22-beta, Instruments
