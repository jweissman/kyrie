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
    How: M22-gamma (doc/architecture/mission-22-gamma/COMMISSION.md); beta prepares only its proving cases
    When: M22-gamma, World

  @OR-4043 @P2 @direction
  Scenario: Each anchor's second institution has places, people and a route a rumour can reach
    Wanted: Each canonical anchor needs a second working institution beyond its first defining office: an actual
      place, holder or clerk, procedure, ordinary material evidence, and a route from another part of the country;
      starting-story rumours may then name that institution without promising a place that the world has not seated
    Status: open (29 Nov)
    How: acceptance: a seated anchor exposes the second institution in its geography and one headless journey can use
      a token, credential or hearsay to reach an executable service there
    Sources: the owner's review of the 29 November starting-story links; OR-451
    When: M22-gamma, World
