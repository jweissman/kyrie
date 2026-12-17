# I. Play › Character development, charms and the Book.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: A life from level zero, little trained, to an exceptional figure

  @OR-9253 @P3 @requirement
  Scenario: A scullion with no calling, and years later a name in the Annals
    Wanted: She begins as nobody: a scullion at the Stone Horn, level zero, no calling, a knife for the vegetables.
      She learns letters from the scrivener, carries for the company that lodges there, is taken on as a hand,
      qualifies as a ranger after a winter in the woods, founds a company of her own, and is named years on in the
      Annals for what she did at the Long Man, all one life, never a new character | the owner's archaeology, 21
      December (asks/2026-12-21-archaeology.md, D01)
    How: a commoner's start at level zero (OR-3989's standings), callings qualified for by deeds and training, not
      chosen only at creation; held as a long headless walk of one life by its milestones
    Status: open (21 Dec): recorded, not activated; in no slice or queue

  @OR-9694 @P2 @direction
  Scenario: A viable build at every stage of a life: a starting signature, early uses, progression and advanced possibilities
    Wanted: "A supported build must have a recognizable starting signature, genuine early-game applications, available
      progression, and distinctive advanced possibilities. Use appropriate character-creation perks to make these builds
      accessible from the beginning, without requiring the player to traverse much of the game before acquiring their
      defining ability. Develop prestige paths and intersections selectively. The Hologram Mage's conjunction of light
      and sound, discovered through a labyrinth requiring their complementary powers, is the lodestar. Prestige
      knowledge should belong to experiences, institutions and achievements in the world, not simply to an abstract
      advancement menu. Apply the same method to martial disciplines and other forms of specialization." Acceptance: a
      register of supported builds, each with its four stages said and the perk that starts it; one magical and one
      martial build each walked from creation through its first expedition using its signature | the owner, 23 December
      (asks/2026-12-23-design-threads.md)
    Status: open (23 Dec)
    How: perks as fast-tracks to build starts (the owner, 11 December); the Illuminationist and the Resonant (OR-8334,
      OR-8348) the first; the Hologram Mage (OR-8573) the lodestar
    When: M22-gamma, Game
