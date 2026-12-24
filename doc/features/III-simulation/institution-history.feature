# III. Simulation › Households, companies and institutions.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: What a body achieved or failed kept in its history

  @OR-9264 @P3 @requirement
  Scenario: The Office still remembers the lamplighter's fall
    Wanted: Abel Tunstall has been dead forty years, but Gosse's Office still keeps his plate on the wall and the
      clerks still will not sit at his bench. The Office remembers the lamplighter's fall, the quarrel with the
      theatre and the year it nearly lost its charter, and it treats a company that brings up any of these
      accordingly. When its present master dies it does not revert to how it began | the owner's archaeology, 21
      December (asks/2026-12-16-archaeology.md, F13)
    How: an institution's history a list of events, rulers, agreements and disputes kept by the world and read by its
      people's talk and decisions (III group-identity OR-3160)
    Status: open (21 Dec): recorded, not activated; in no slice or queue
