# III. Simulation › Perception, evidence and knowledge.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: What is true apart from what anyone knows of it

  Scenario: Fact apart from what is known: two worlds the company cannot tell apart, an unknown fact a topic would reveal
    Spec: test/small/knowledge-noninterference.test.ts
    In: two worlds the company cannot tell apart
    Test: an unknown fact a topic would reveal: what Ned would say of the key
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Platform › Incremental
      Computation, Causality, and World Time: "Separating fact, belief, claim, and presentation"
    Note: crosses III belief and VI knowing-trails

  @OR-13583 @P1 @requirement
  Scenario: Every sentence that says something of somebody is counted by whether the world holds it
    Wanted: Thirty-two of the 62 faults the judges named in two days are the page or a person saying what the world does
      not hold. A census of the first village's templates: each sentence that says something of a named person, place
      or thing, by whether its condition holds a fact behind it; told things framed as told apart (DR-045). A ratchet
      that only falls | the owner, 29 December (asks/2026-12-29-what-beta-was-for.md; DR-580)
    How: read from the templates' own conditions and effects, beside the consequence census, which counts acts alone
    Spec: test/said-held.test.ts
    In: what is said and not held
    Test: gains nothing, of the company, of anybody there, or of whoever says it
    Status: closed (29 Dec, held-words-1229): scripts/census/said-held.ts reads 6,182 sentences. 803 say something the
      world could hold: 455 are held, 198 are in the Book alone, and nothing holds 150 (156 before the five a player
      meets first were mended): 42 said of the company, 65 of others there, 43 of the speaker's own life. Each of the
      three is a ratchet (said-held.you, .here, .self); the village's own are held in the small lane
      (test/small/said-held). It is a floor, and what it can be believed for is in its header (DR-584)
    When: M22-beta, Instruments
