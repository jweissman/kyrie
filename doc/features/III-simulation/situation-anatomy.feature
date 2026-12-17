# III. Simulation › Situations, occasions and stories.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Situations of participants, circumstances, interests, tensions and ways on

  @OR-3980 @P3 @direction
  Scenario: A situation bounded, its engagement ending while it goes on
    Wanted: A situation with a bounded area and its exits, and an engagement inside it that ends while the situation
      goes on (the first proving experiment of the dramaturgy program)
    Status: open (29 Nov)
    Sources: the owner, 20 Nov (doc/design/directions-2026-11-20.md), §3, a proving experiment of the seven programs
      (kept whole, not commissioned; filed by the asks audit of 29 Nov)
    When: a direction kept whole

  @OR-9689 @P2 @direction
  Scenario: Situations from a universal table of stakes, realised by terrain and culture, composed by their dimensions
    Wanted: "Establish a universal table of stakes: subsistence, safety, liberty, belonging, livelihood, possession,
      passage, legitimacy, truth, preservation, transformation and discovery. Develop terrain-specific and culturally
      specific realizations of those stakes, grounded in the region's actual resources, ecology, places, professions and
      institutions. Decompose situations into composable dimensions: stakes, participants, incidents, pressures,
      opposition, clocks, evidence, opportunities, complications, consequences and rewards. Prefer constrained Deem
      draws and reusable situation grammars to independent scenario implementations. Draws establish persistent world
      facts, not transient page content. Preserve the authorially necessary elements of distinctive stories. Variation
      must change the actual circumstances, available strategies and consequences of play, not merely names and
      descriptive prose." And: "Prefer a small set of intelligible scenario grammars realized through these material and
      cultural differences to dozens of cosmetically renamed fetchquests." Acceptance: the stakes table and two
      terrains' realizations as Deem tables; a situation drawn across seeds differing in its strategies and
      consequences, measured, not in its names | the owner, 23 December (asks/2026-12-23-design-threads.md)
    Status: open (23 Dec)
    How: Deem's compositional generation (OR-9515); the varied repertoire of OR-310 and OR-311; the corpus decomposed
      into situations and kits (OR-9211)
    When: M22-gamma, World

  @OR-9741 @P1 @direction
  Scenario: An authored obstacle asks for what is needed, never one thing that gives it
    Wanted: An authored obstacle asks for what is needed (heat, light, a cut, a climb, a crossing, a key's work), as a
      capability the simulation grants by any means (a torch, a spell, a potion, a device, a companion's gift), never
      for one item or flag that gives it; the fiction moved into the simulation so that every situation is open to
      several solutions. Acceptance: a census of authored conditions that name an item or a private flag where a
      capability would serve, falling, beginning with the openings | The owner, 24 December
      (asks/2026-12-24-encyclopedia-notes.md)
    Status: open (24 Dec)
    When: M22-beta, World
