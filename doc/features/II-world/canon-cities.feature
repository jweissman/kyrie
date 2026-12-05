# II. World › Settlements.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Cities of the canon, seated by rule

  @OR-451 @P2 @direction @deferred
  Scenario: Canonical cities as stable anchors (gamma G2)
    Wanted: Canonical cities as stable anchors (gamma G2): Aline, Marith, Dun Rìerdan, Garzab, Ydgn, the Lizardfolk
      name, rendered Andayeen by Northerners (the owner, 24 Nov: one identity, its name by who speaks), Miyan, St.
      Thera's Reach, each with identity, geography, institutions, material culture and visual assets, seated by rule
      (seats.ts, as Dun Rìerdan is), never by coordinate; the same under the same seed and compatible content; one
      that cannot be placed reported with its reason | the owner's direction, 24 Nov
      (doc/design/direction-2026-11-24-civilization.md)
    Status: deferred (24 Nov)
    How: M22-gamma (doc/architecture/mission-22/gamma/COMMISSION.md); beta prepares only its proving cases
    When: M22-gamma, World
