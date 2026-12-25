# II. World › Exploration and adventure sites.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Deep places with dwellers, change, renewal and repeated expeditions

  Scenario: says of the deep place under the woods only what is so there: no town over it (OR-643)
    Spec: test/small/reference-settlement.test.ts
    In: the reference game's settlement
    Test: says of the deep place under the woods only what is so there: no town over it (OR-643)

  @OR-11490 @P2 @direction
  Scenario: A place worse than the deeps warns a company away
    Wanted: Far from the first town, a necromancer's stronghold makes itself felt on the road. Advise four to six
      adventurers of tenth level or higher before either entrance. An unready company can turn aside safely,
      watch the dead and learn a rule worth coming back to exploit. Entry stays open to the reckless.
    How: Try the Mint of the Dead in a desert fortress first. A frost tomb and tower should each change the
      exploit and the way out. Keep the first deep intact. The owner's ask is in asks/2026-12-25-ultradungeon.md.
    Status: open (25 Dec)
    When: M22-gamma, World

  @OR-11491 @P2 @requirement
  Scenario: Rob the king by moving his guards' pay
    Wanted: Six officers in a hall can overwhelm a seasoned company. Tip two pairs of wages into side vaults on
      successive bells and return to face two. Pull too soon and four remain. A stolen portrait draws the same
      bearer after its buyer, across a save and a night away. A coin destroyed lets a carter lie in his grave.
    How: The first circuit in doc/design/mint-of-the-dead.md, with identified coins, gates and sentries, all
      read by the warning and the fight. Prove the two orders of the pulls and the later sale.
    Status: open (25 Dec)
    When: M22-gamma, World

  @OR-11492 @P2 @requirement
  Scenario: The black mouth can cost a pole, a life or the lich's silver heart
    Wanted: Dust and a broken pike give warning. A test consumes only the material put at risk. The sphere stays
      still when the company rolls the king away. Feed it the heart to end the lich's returns. Climb inside and
      lose the named adventurer and their gear for good. No automatic act, look or ordinary crossing can do this.
    How: The assayer's cradle in doc/design/mint-of-the-dead.md. Prove the losses through recovery and restore,
      the last survivor separately, and an ordinary way past the king.
    Status: open (25 Dec)
    When: M22-gamma, Game
