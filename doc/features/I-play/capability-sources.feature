# I. Play › Character development, charms and the Book.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Every power given traced to its source and its terms

  @OR-3177 @P3 @direction
  Scenario: Bargains that cost a piece of oneself: a debt, a mark, a lasting change
    Wanted: Bargains and costs that are not purely material: strange help, dark favours or uncanny power that ask for
      something heavy (a piece of yourself, a debt, a mark, a lasting change)
    Status: open (29 Nov)
    How: a power's terms (this capability) that take a quality, a memory, a bond or a mark the world reads, kept on
      the sheet
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Experience › The World's Weirdness
      & Uncanny Edges: "Bargains and costs that aren't purely material"
    Note: crosses III magic-sources and I charms
    When: M22-beta, feature map
