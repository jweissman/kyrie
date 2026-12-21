# III. Simulation › Commerce, property and livelihoods.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Things with keepers, owners and rival claims

  Scenario: Custody apart from ownership: a thing lent is taken in front of its owner
    Spec: test/owners-and-agents.test.ts
    In: a thing on the floor
    Test: is taken where it lies, and one lent is taken in front of its owner
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Platform › Objects, Claims, and
      Custody Across Systems: "Custody vs. ownership vs. claim"
    Note: crosses III rights-change

  @OR-7521 @P3 @requirement
  Scenario: Gnome inventors hold an abandoned pier warehouse, and say it is theirs
    Wanted: The owner's second encounter (4 December): a troupe of gnome inventors took over an abandoned pier
      warehouse in the region's city months ago; noises and odours give them away; they insist it is legitimately
      theirs, claim damages for humiliation, and may or may not have war machines defending their "castle". The
      settled-encounter table draws it (gnomes) and writes nothing until it is built
    Status: open (5 Dec)
    How: waits on ownership disputed for a place, not an item (owned by is an item's; a deed, a squatter's tenure and
      a claimant's grievance as facts a check or a document can settle); a city with a waterfront; machines as
      kinds (devices.json) that defend a place; then an afoot.kyrt group `gnomes`, with a fragment spec
    When: M22-beta, World
