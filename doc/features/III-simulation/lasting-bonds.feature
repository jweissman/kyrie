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

  @OR-10580 @P3 @requirement
  Scenario: An adventure keeps a person's regard where the world does
    Wanted: Some forty measures in the adventures and goings-on mean how one person thinks of the company (the circus's
      and Gosses' regard, Hessel's goodwill, Skeel's kerensaTrust, the Lull's hesterTrust), each its own module's.
      Nothing can tell one from any other count, so no toast says it moved (OR-9681), the character's page does not show
      it, and its author writes the report by hand ("The Lamprey writes you down as a friend."). Acceptance: each that
      means one person's regard is standingWith (data/rules/bonds.kyr), its thresholds kept; those of a ward, an office
      or a mask are ruled on, a standing or the story's own; the lines that then only report it are gone | split from
      OR-9681 (toasts-1228, 28 December)
    How: one adventure at a time, as each is dissolved into tables; its specs hold its thresholds
    Status: open (28 Dec)
    When: gamma, World
