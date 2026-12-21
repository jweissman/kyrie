# III. Simulation › Religion, magic and transformation.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: A changed form that keeps who it is

  @OR-9269 @P3 @requirement
  Scenario: Wenna a hare, and still Wenna
    Wanted: Turned into a hare by the hedge-witch's spite, Wenna is still Wenna: she knows the company, she remembers
      the way out, she cannot speak, she can outrun the dogs and squeeze under the gate, and the dogs want her. Her
      pack and her bow lie where she stood. When the spell breaks she is herself, with the scratch the bramble gave
      the hare. A transformation keeps the identity and the consequences of what it transforms | the owner's
      archaeology, 21 December (asks/2026-12-21-archaeology.md, G10)
    How: a changed form as a body swapped under a kept identity (VI stable-identity, III bodies), its capabilities,
      belongings and bonds each read rightly
    Status: open (21 Dec): recorded, not activated; in no slice or queue

  Scenario: authors a changed form and its acts without changing the live creature body
    Spec: test/small/gamma-expressive-capability.test.ts
    In: Gamma expressive capability probes
    Test: authors a changed form and its acts without changing the live creature body
