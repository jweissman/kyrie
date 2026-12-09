# III. Simulation › Bodies, health and death.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Bound, stunned, senseless, yielding and dying as different states

  Scenario: One of the company brought to nothing saves against death
    Spec: test/small/death-save.test.ts
    In: a creature brought to nothing
    Test: saves against death, one of the company

  @OR-7753 @P2 @requirement
  Scenario: After a yield the company may attack at once the one it yielded to…
    Wanted: After a yield the company may attack at once the one it yielded to, and a first act beaten by the rider
      tells "Aud is beaten, and yields" without the company's own yield line | the oubliette's gap analysis (pit-1206)
    Status: open (7 Dec, register-1207) · reclassified (9 Dec, defects-1222): a requirement. Yielded, the company is
      still offered "Attack the rider" at once (a fragment: a rider who yields in a bout, the company at 1 HP); no
      contract says it may not be, and how long a yield holds the company back (until it rests, until the next day,
      until something has changed) is a design call. The told half was not reproduced: on the same fragment, the rider
      coming at the company as it waits, the act tells "Ama is beaten, and yields." and then "You are beaten, and
      yield."; the oubliette's yard now throws the company out after a lost bout (OR-7771)
    How: a rule of the shared rules: a company that yielded to a band is not offered to attack it until it has
      rested, its row shut with the reason ("You yielded to the rider"); a fragment of the yield and the rest
    When: M22-beta, register-1207

