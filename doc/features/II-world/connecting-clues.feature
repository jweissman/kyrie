# II. World › Exploration and adventure sites.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Clues that join places and sources

  Scenario: Mysteries that stay partial until investigated: a city tells its saint and its burning in pieces
    Spec: test/the-third-night-legend.test.ts
    In: The Third Night: the legend and the past
    Test: the city tells its saint and its burning in pieces, and the captain is asked about her father
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Experience › Myth & World
      Structure Colliding With Ground Truth: "Mysteries that stay partial until investigated"
    Note: crosses I investigation and III inference

  @OR-7205 @P2 @direction
  Scenario: Gather your thoughts as the protagonist's intellectual life
    Wanted: Gather your thoughts as the protagonist's intellectual life: clues that unlock questions and
      conversations, change the reading of what was found, allow deductions (which may be wrong), reveal undertakings,
      companions, significance, practical actions, experiments and dangers; clues from far places meaningful together;
      a learned character perceives a more articulated world (the blue line as a genre); evidence kept apart from
      certainty | the owner, 2 December (doc/design/direction-2026-12-02-grammar.md (archived: docs-prune-2026-12-28))
      Archaeology (21 Dec, C03): an undertaking made intelligible only once evidence from several groups is held, each
      group with alternative sources, so that no single person need deliver the whole hook | the owner's archaeology,
      21 December (asks/2026-12-16-archaeology.md, C03).
    Status: open (2 Dec)
    How: knowledge as typed facts the engine combines; deductions as acts with grounds; a census of what clues open
    When: the grammar of the interface, filed 2 Dec
