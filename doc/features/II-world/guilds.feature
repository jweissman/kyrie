# II. World › Institutions.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Guilds and crafts

  Scenario: Edderwick: a generated tinker, a child's bird, a pair of hands lent, and he goes on by evening
    Spec: test/features/pleasure/tinker-kit.pin.test.ts
    In: the tinker kit, five occasions in Iscoed
    Test: Edderwick: a generated tinker, a child's bird, a pair of hands lent, and he goes on by evening

  Scenario: Edderwick: a fumbled try is a shared laugh, and the bird left unmended when he goes
    Spec: test/features/pleasure/tinker-kit.pin.test.ts
    In: the tinker kit, five occasions in Iscoed
    Test: Edderwick: a fumbled try is a shared laugh, and the bird left unmended when he goes

  Scenario: Reedbridge: an apprentice's mistake seen and steadied, so that he mends it himself
    Spec: test/features/pleasure/tinker-kit.pin.test.ts
    In: the tinker kit, five occasions in Iscoed
    Test: Reedbridge: an apprentice's mistake seen and steadied, so that he mends it himself

  Scenario: Reedbridge: or his mistress fetched, who mends it in a breath, and he does not look up after
    Spec: test/features/pleasure/tinker-kit.pin.test.ts
    In: the tinker kit, five occasions in Iscoed
    Test: Reedbridge: or his mistress fetched, who mends it in a breath, and he does not look up after

  Scenario: Porthalen and Wrackham: whoever lives there and mends things has the old pump apart, Hesper Lowe and Elfred alike
    Spec: test/features/pleasure/tinker-kit.pin.test.ts
    In: the tinker kit, five occasions in Iscoed
    Test: Porthalen and Wrackham: whoever lives there and mends things has the old pump apart, Hesper Lowe and Elfred
      alike

  Scenario: Gatesend: a master short of a part; a torch spoiled trying, or her salvage searched, and a trade offered
    Spec: test/features/pleasure/tinker-kit.pin.test.ts
    In: the tinker kit, five occasions in Iscoed
    Test: Gatesend: a master short of a part; a torch spoiled trying, or her salvage searched, and a trade offered

  Scenario: makes rank a world fact: a fee or a vouching, a bed of one's own, and a rise on three deeds
    Spec: test/small/tally-board.test.ts
    In: the tally-board
    Test: makes rank a world fact: a fee or a vouching, a bed of one's own, and a rise on three deeds

  Scenario: lets the shrine-keeper speak for one she is warm to, for nothing
    Spec: test/small/tally-board.test.ts
    In: the tally-board
    Test: lets the shrine-keeper speak for one she is warm to, for nothing

  @OR-4042 @P2 @requirement
  Scenario: The Company's training and ally
    Wanted: The Company's delver privileges beyond the coin off and the bed: the old hand's lesson for coin (teaches,
      lessonFee, on the belongings rules) and a delver of the Company to go down with for nothing (willing, hire 0) |
      the anchors builder, 29 Nov (doc/design/direction-2026-11-29-anchors.md (archived: docs-prune-2026-12-28))
    Status: open (29 Nov)
    When: M22-beta, World

  @OR-4043 @P2 @requirement
  Scenario: A second institution: the shrine's or the watch's
    Wanted: A second institution on the same measures (rankIn, deedsFor, jobTier), the temple or the watch as the town
      is, once the Company is proved in play; a standing (OR from standing-1129) gates each by one conjunct of its
      may query | the anchors builder, 29 Nov. The same row as the Grandam trial's ask (copilot/eelbell-two-bells-trial,
      8d646c732): each canonical anchor needs a second working institution beyond its first defining office (an actual
      place, holder or clerk, a procedure, ordinary material evidence, and a route from another part of the country),
      so that starting-story rumours (the Eastwater factors, the Miller's Fellowship, the Wardens of the Repaired Road,
      the Ninth Lamp, now framed as hearsay) may name an institution the world has seated
    Status: open (29 Nov)
    How: acceptance: a seated anchor exposes the second institution in its geography, and one headless journey uses a
      token, credential or hearsay (the factor's tally, the mill's debt-chit) to reach an executable service there
    Sources: the anchors builder, 29 Nov (doc/design/direction-2026-11-29-anchors.md (archived: docs-prune-2026-12-28));
      the owner's review of the 29
      November starting-story links; OR-451
    When: M22-beta, World
