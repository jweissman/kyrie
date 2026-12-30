# II. World › Settlements.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: A town's own goings-on

  Scenario: is seen at three stages on three returns to Wrackham, and remembers the word carried over the wall
    Spec: test/features/world/town-afoot.pin.test.ts
    In: a town's own goings-on, moved on by the days
    Test: is seen at three stages on three returns to Wrackham, and remembers the word carried over the wall

  @OR-8018 @P2 @direction
  Scenario: A bounty's lair placed within the first town's hex
    Wanted: The raider-hold kit (and every bounty a first town hands out) places its lair within the town's hex,
      topologically, by ways the scene's menu offers, as compactification has every adventure's needs generated within
      the hex: today the widow's and the elders' price on iscoed lie at region__w8, five legs across the country, its
      way the map's (the kit's approach: hours(?prey, ?approach) <= 8). bounty-1213 made the thread honest (OR-8002:
      the gold to the loft's map, then to the hold) but not near. Moving the slot moves world generation and the golden
      route's barrow at w8: proved against the world gate and the kept traces | the owner's compactification
      (direction-2026-11-26-compactification.md), the bounty builder's trace, 7 December
    Status: open (7 Dec). Not yet checked: that the gilded step's saying ("That lies across the country…") is drawn
      beside the gold row on the page (glance.ts draws a gilded continuance's said only for a need or help)
    When: M22-beta, World

  @OR-13915 @P2 @direction
  Scenario: The road and the wild are broken in upon by a deep table of incidents, most of them neither a fight nor a quest
    Wanted: A strange creature, a rival company, a rumour overheard, an unknown thing found, a quarrel come upon, an
      invitation nobody looked for: tables of incidents, and not of words to describe them. "Ordinary exploration
      continually offers the possibility of an extraordinary development, without requiring every development to
      become a formal quest" | the owner, 30 December (asks/2026-12-30-territory-and-drama.md, DR-638)
    How: by the story tables there are (OR-13789) and the stakes of OR-9689. Acceptance: over twelve lives' first
      week, no incident is met twice by one life, fewer than half offer a fight, and each leaves something the world
      keeps, if only that it was seen. Not before the stories already written are met (OR-13850)
    Status: open (30 Dec)
    When: M22-gamma, World
