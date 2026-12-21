# III. Simulation › Speech and social action.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Asking, telling, persuading, bargaining, deceiving, threatening, inspiring, apologising and promising

  Scenario: Bargaining when both sides have something to lose: the manifest read against the tally out-bargains the Captain
    Spec: data/adventures/quittance/specs/barge.kyr
    Test: the manifest against the tally: four hundred jars entered, three hundred and eleven chalked, the tariff
      board read as a clerk would, Dree out-bargained and the Margaret called as agreed
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Experience › Escalation, Leverage,
      and Non-Binary Outcomes: "Bargaining when both sides have something to lose"
    Note: crosses III contracts and price-knowledge

  @OR-4008 @P3 @direction
  Scenario: Persuading a crowd as a contested roll against the crowd; a disputatio
    Wanted: Persuading a crowd as a contested roll against the crowd; a disputation narrated as mass persuasion resolves
      as one (doc/design/ten-star-ideas.md (archived: docs-prune-2026-12-28); authoring friction)
    Status: open (29 Nov)
    Sources: the owner (as cited); re-heard by the asks audit of 29 Nov from the bankrupt batch, where it was TS-02
      (doc/architecture/register-archive.md)
    When: re-heard, 29 Nov
