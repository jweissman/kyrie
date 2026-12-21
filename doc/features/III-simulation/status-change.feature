# III. Simulation › Law, crime and politics.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Status won or lost by birth, service, appointment, purchase, recognition or strife

  @OR-3173 @P3 @direction
  Scenario: The burdens of a station: duties and eyes on whoever holds it
    Wanted: Inherited burdens of a station or title: holding a rank, favour or standing brings duties, eyes on you and
      awkward obligations alongside its perks
    Status: open (29 Nov)
    How: a station's duties as obligations the world asks of its holder (III word-given), beside what it opens (I
      deeds)
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Experience › Institution, Guild,
      and Household Friction: "Inherited burdens of a station or title"
    Note: crosses I deeds
    When: M22-beta, feature map
