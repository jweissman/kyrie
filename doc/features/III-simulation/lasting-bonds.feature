# III. Simulation › People's motives, memory and bonds.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Relationships that outlive the situations that made them

  @OR-9242 @P3 @requirement
  Scenario: Wenna's joke about the rope, a year on
    Wanted: A year after the oubliette, Wenna still says 'mind the rope' whenever Aled offers to climb anything, and
      Aled has stopped minding. The company has a shared history: a joke that only they understand, a loyalty earned
      at the pit, a custom of eating the first night home at the Stone Horn, a worry Wenna keeps about her brother.
      Coming home means something because of them, not because hit points refill | the owner's archaeology, 21
      December (asks/2026-12-21-archaeology.md, A08)
    How: shared episodes kept as bond facts with their occasion, read by talk, rest and homecoming lines (OR-8143's
      typed consequences, OR-7452's companion stories); a census of the bonds a life's companions hold
    Status: open (21 Dec): recorded, not activated; in no slice or queue
