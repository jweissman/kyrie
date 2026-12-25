# IV. Experience › Across scales and vantages.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Another vantage on the same world: what a role sees, cares for and can do, its facts unchanged
  A different role, place or situation changes what is seen and what can be done, while the world keeps its facts
    and history.

  Scenario: Same world, different vantage: the quarry pit shows a ranger the fox-runs and a scholar the wheel
    Spec: test/small/quarry-pit.test.ts
    In: the quarry pit
    Test: shows a ranger the fox-runs and the vixen by night, and a scholar the wheel, the ivy then to be pulled
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Platform › Role & Perspective
      Shifts on the Same World: "Same world, different vantage"
    Note: crosses I callings

  @OR-3183 @P3 @direction
  Scenario: What one vantage leaves becomes visible from another
    Wanted: Mutual visibility across roles: what one perspective does or leaves behind becomes visible, inconvenient
      or consequential from another vantage rather than living in a sealed bubble
    Status: open (29 Nov)
    How: a later life in the same world, or a companion's errand, meeting the traces an earlier one left (III
      world-goes-on), its facts kept
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Platform › Role & Perspective
      Shifts on the Same World: "Mutual visibility across roles"
    Note: crosses III memory-of-others
    When: M22-beta, feature map

  @OR-7937 @P1 @direction
  Scenario: A handful of pages per client, everything else the resting scene
    Wanted: Just a handful of distinct pages per client (combat, conversation, resting, backstage, title); the
      separate item/thing focus pages fold back into the resting scene, composed globally through one view engine with
      the engine's render hints; no literal zoom into an item yet | the owner, 7 December
    Status: open (7 Dec)
    When: M22-beta, Game

  @OR-9277 @P3 @requirement
  Scenario: Two strangers and their enemy, one serial
    Wanted: A radio serial follows a ferry-girl in Porthalen and a hedge-knight in the north, who do not know each
      other, and the toll-captain who will eventually stand between them. Their episodes run apart for weeks and meet
      because the world's causes join them: the captain's levy closes the ferry, and the knight is hired to break the
      levy. Heard from the captain's side, his acts have their own logic, never only obstacles for the heroes | the
      owner's archaeology, 21 December (asks/2026-12-16-archaeology.md, K04, K05)
    How: a serial built from several lives' traces in one world (OR-8137's TV, OR-7724's radio), episodes chosen per
      protagonist; one episode played from the antagonist's vantage, read for an independent logic
    Status: open (21 Dec): recorded, not activated; in no slice or queue
