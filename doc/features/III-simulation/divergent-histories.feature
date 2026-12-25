# III. Simulation › Situations, occasions and stories.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Different ends leaving different histories, bonds, conditions and chances

  @OR-9241 @P3 @requirement
  Scenario: Morrow's sister keeps another account of the oubliette
    Wanted: In the town below the oubliette the company's escape is told as a liberation. In the toll-house above it
      Morrow's sister tells the same night as the murder of a man who kept the road safe for twenty years and fed her
      children. The facts are one (who struck, who fled, what burned); the histories differ by who tells them, and the
      company can meet both, hear the second when it expected the first, and answer it | the owner's archaeology, 21
      December (asks/2026-12-16-archaeology.md, A11)
    How: a history entry as facts plus a teller's perspective (claims of the same events with their teller's stake,
      V-language shared-concepts OR-8158); the facts never altered by the telling
    Status: open (21 Dec): recorded, not activated; in no slice or queue
