# II. World › Exploration and adventure sites.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Deep places with dwellers, change, renewal and repeated expeditions

  Scenario: says of the deep place under the woods only what is so there: no town over it (OR-643)
    Spec: test/small/reference-settlement.test.ts
    In: the reference game's settlement
    Test: says of the deep place under the woods only what is so there: no town over it (OR-643)

  @OR-11575 @P2 @direction
  Scenario: A place worse than the deeps warns a company away
    Wanted: On a road out of the first town, a necromancer's stronghold makes itself felt on the road. Advise four to six
      adventurers of tenth level or higher before either entrance. An unready company can turn aside safely,
      watch the dead and learn a rule worth coming back to exploit. Entry stays open to the reckless.
    How: The first town has the Mint now. A frost tomb and tower should each change the
      exploit and the way out. Keep the first deep intact. The owner's ask is in asks/2026-12-25-ultradungeon.md.
    Status: open (25 Dec)
    When: M22-gamma, World

  @OR-11576 @P2 @requirement
  Scenario: Rob the king by moving his guards' pay
    Wanted: Six officers in a hall can overwhelm a seasoned company. Tip two pairs of wages into side vaults on
      successive bells and return to face two. Pull too soon and four remain. A stolen portrait draws the same
      bearer after its buyer, across a save and a night away. A coin destroyed lets a carter lie in his grave.
    How: The first circuit in doc/design/mint-of-the-dead.md, with identified coins, gates and sentries, all
      read by the warning and the fight. Prove the two orders of the pulls and the later sale.
    Status: open (25 Dec)
    When: M22-gamma, World

  @OR-11577 @P2 @requirement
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
    Sources: DR-443, asks/2026-12-25-great-works.md

  Scenario: Each country gives a Great Work a full expedition on paper
    Spec: test/small/content-cycles.test.ts
    In: the Great Works on paper
    Test: holds every plan to a connected map, different trials, heavy opposition and a majority of clean caches
    Sources: DR-443, asks/2026-12-25-great-works.md

  @OR-11578 @P2 @direction
  Scenario: A wizard or cleric leaves a Great Work in the country
    Wanted: Reach a Great Work on foot, learn its maker's law, beat a garrison by it, use the country against
      the keeper and get home with a clean prize. Find the changed site on a second expedition. Thirty or more
      different room challenges, heavy combat, traps and caches, a minority dangerous. Prove it for each school
      and domain, starting with the desert Mint and a second maker on the same plan.
    How: doc/design/great-works/README.md. The desert Mint has a road in the reference town. The
      other makers still need campaign placement, their own laws and their own country variations.
    Status: open (25 Dec)
    When: M22-gamma, World

  Scenario: The first town offers the Mint and a way to thin the guard before fighting
    Spec: test/mint.test.ts
    In: the Mint of the Dead
    Test: warns a novice before the alarm and lets the company draw two pairs out on successive bells
    Sources: DR-444, asks/2026-12-25-mint-integration.md

  Scenario: The Mint takes a town and sends the second company round it
    Spec: test/mint.test.ts
    In: the Mint of the Dead
    Test: marches by the milestone and outflanks a town already taken
    Sources: DR-444, asks/2026-12-25-mint-integration.md

  Scenario: A forged order exposes the seal but troops on the road keep marching
    Spec: test/mint.test.ts
    In: the Mint of the Dead
    Test: diverts the vanguard at the beacons and leaves it in the field after the seal breaks
    Sources: DR-444, asks/2026-12-25-mint-integration.md

  Scenario: Two levels lie behind the die
    Spec: test/mint.test.ts
    In: the Mint of the Dead
    Test: opens the nursery and then the vault by breaking the die and freeing the boy
    Sources: DR-444, asks/2026-12-25-mint-integration.md

  @OR-11579 @P2 @direction
  Scenario: A Great Work grows while the commander can still feed it
    Wanted: An expedition returns to its own map, emptied caches and opened doors. A shipment from a raided
      town has paid for another department and a new road into the cleared works. Stop the shipments or kill
      the commander to keep the town free. No last department while the town keeps paying.
    How: Try the Perpetual Company, the Borough of Last Appeal and the Fleet in the Orchard on paper first.
      See doc/design/great-works/enduring-works.md and asks/2026-12-25-mint-integration.md.
    Status: open (25 Dec)
    When: M22-gamma, World

  Scenario: A marvel buys a hunting pack time to reinforce the next room
    Spec: test/mint-hunts.test.ts
    In: the Mint hunting pits
    Test: puts the hunters beside the guard on the second turn and marks the ambush
    Sources: DR-445, asks/2026-12-25-mint-hunts.md

  Scenario: A broken guard changes the hunters’ tactics
    Spec: test/mint-hunts.test.ts
    In: the Mint hunting pits
    Test: cuts off the retreat instead after the guard has broken
    Sources: DR-445, asks/2026-12-25-mint-hunts.md

  Scenario: The undercroft can be explored one pit at a time
    Spec: test/mint-hunts.test.ts
    In: the Mint hunting pits
    Test: spends an hour per stair and keeps each find and its way back
    Sources: DR-445, asks/2026-12-25-mint-hunts.md

  Scenario: The menagerie can keep any beast
    Spec: test/mint-hunts.test.ts
    In: the Mint hunting pits
    Test: deals three different pens by seed from the whole bestiary of beasts
    Sources: DR-445, asks/2026-12-25-mint-hunts.md

  Scenario: Greed opens every occupied pen
    Spec: test/mint-hunts.test.ts
    In: the Mint hunting pits
    Test: unleashes every occupied pen in one fight when the gold comes down
    Sources: DR-445, asks/2026-12-25-mint-hunts.md

  Scenario: A single bond can support many different houses
    Spec: test/mint-hexes.test.ts
    In: buried Mints
    Test: changes routes, posts, prizes and marching order even for the same creditor
    Sources: DR-446, asks/2026-12-25-mint-hexes.md

  Scenario: A person named on the road can prevent a sortie
    Spec: test/mint-hexes.test.ts
    In: buried Mints
    Test: lets a named townsfolk contact bind one column before it can march
    Sources: DR-446, asks/2026-12-25-mint-hexes.md

  Scenario: Excavating another hex leaves the first house awake
    Spec: test/mint-hexes.test.ts
    In: buried Mints
    Test: keeps two excavations on their own hexes with separate armies and treasure
    Sources: DR-446, asks/2026-12-25-mint-hexes.md

  Scenario: The pay follows the portrait and the soldiers follow the pay
    Spec: test/mint-pay.test.ts
    In: the false pay office
    Test: draws a company off the road, reinforces the vault and wakes the bailiff
    Sources: DR-455, asks/2026-12-25-false-pay.md

  Scenario: The forgers can relieve a single town
    Spec: test/mint-pay.test.ts
    In: the false pay office
    Test: returns a levy, diverts only one column and leaves the bailiff hanging
    Sources: DR-455, asks/2026-12-25-false-pay.md

  Scenario: One note can cost a wand
    Spec: test/mint-pay.test.ts
    In: the false pay office
    Test: shatters the glass trip bar at the cost of the wand and leaves the press usable
    Sources: DR-455, asks/2026-12-25-false-pay.md

  @OR-12960 @P2 @defect
  Scenario: What lies by the Mint road is seen once Senn is turned from, never in the middle of what she says
    Wanted: "A lead tube by the road holds a written confession", in Senn's answer about her father, found by nobody |
      careful-reader-v3-14, P103, 27 December
    Spec: test/mint-rooms.test.ts
    In: Senn and the dead carter
    Test: are at the cart till he is buried, and she is asked, and shown the penny
    Status: closed (27 Dec, cold14-1228): it waits till her talk is left. Every sight of a place that a word said
      there brings into view was read (19 more): each is that word's own consequence
    When: M22-beta, World

  @OR-12962 @P3 @defect
  Scenario: A notice of seven words is read in a minute
    Wanted: "Read a torn notice" took ten minutes and did not say so | careful-reader-v3-14, P49, 27 December
    Spec: test/mint-rooms.test.ts
    In: Senn and the dead carter
    Test: is a notice of seven words at first, read in a minute
    Status: closed (27 Dec, cold14-1228): its time is a minute. Ten minutes is still said on
      no row: what a try costs is OR-8144's
    When: M22-beta, World

  @OR-13060 @P3 @defect
  Scenario: No room of a deep is called as the middle of a town is
    Wanted: "The landing", three levels under the ground, had beside it "To the landing at Streamvillage" |
      impatient-presser-v3-9, P74, 28 December
    Spec: test/small/deep-names.test.ts
    In: a deep's rooms
    Test: are none of them called as the heart of a town is, less the town's name
    Status: closed (28 Dec, goldstops-1229): the cistern landing, and in the singing hall the lower landing
    When: M22-beta, World

  @OR-13061 @P2 @defect
  Scenario: The water of a drowned level is told as one height by the place beside it and by the way in
    Wanted: "The water has gone down … and it is still going", and three minutes later "Black water fills the cistern
      to the top of the steps" | impatient-presser-v3-9, P73 to P76, 28 December
    Spec: test/small/way-under-water.test.ts
    In: a drowned level, going down
    Test: is told as one height by the place and by the way in
    Status: closed (28 Dec, goldstops-1229): the way is shut in words of its own once the water is on its way down:
      "The water still stands deep between the pillars, and there is no way through yet."
    When: M22-beta, World
