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

  Scenario: A referee can draw a Great Work of each school and domain
    Spec: test/small/content-cycles.test.ts
    In: the Great Works on paper
    Test: gives every school and domain its own maker, law, diversion, sanctum and consequence
    Sources: DR-422, asks/2026-12-25-great-works.md

  Scenario: Each country gives a Great Work a full expedition on paper
    Spec: test/small/content-cycles.test.ts
    In: the Great Works on paper
    Test: holds every plan to a connected map, different trials, heavy opposition and a majority of clean caches
    Sources: DR-422, asks/2026-12-25-great-works.md

  @OR-11493 @P2 @direction
  Scenario: A wizard or cleric leaves a Great Work in the country
    Wanted: Reach a Great Work on foot, learn its maker's law, beat a garrison by it, use the country against
      the keeper and get home with a clean prize. Find the changed site on a second expedition. Thirty or more
      different room challenges, heavy combat, traps and caches, a minority dangerous. Prove it for each school
      and domain, starting with the desert Mint and a second maker on the same plan.
    How: doc/design/great-works/README.md. The keys exist for tabletop trials. The campaign still needs the
      country placement and the rules, including the first circuit in OR-11490 to OR-11492.
    Status: open (25 Dec)
    When: M22-gamma, World
