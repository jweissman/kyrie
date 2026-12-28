# III. Simulation › Law, crime and politics.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Witnesses who remember faces, names and what happened, imperfectly

  Scenario: A witness who heard the bell go, and is honestly wrong about who had it, owns to it when shown better
    Spec: test/small/missing-bell.test.ts
    In: the missing bell
    Test: told to the witness, has them own to it before the room, and make it good a day later

  @OR-9247 @P3 @requirement
  Scenario: Two honest witnesses to the empty fold
    Wanted: The shepherd swears she saw three men drive the sheep over the ridge at dusk. The miller's boy swears no
      one crossed the ridge that night: he was up there with a girl he should not have been with. Both are telling the
      truth as they know it, and one of them is wrong about the hour. The company can find the discrepancy, tell a
      mistake from a lie, and put the right piece of evidence in front of the right witness | the owner's archaeology,
      21 December (asks/2026-12-16-archaeology.md, C02)
    How: witnessed accounts as claims with a time, a vantage and a teller's reasons (OR-8158, OR-8160); a
      confrontation an act that reads them
    Status: open (21 Dec): recorded, not activated; in no slice or queue

  @OR-12680 @P2 @requirement
  Scenario: A town's rooms hold things that can be broken before somebody
    Wanted: What is forced is answered by whoever sees or hears it (OR-12574), and a town has next to nothing to force:
      s0's first town none, a1's three locks out of doors (doc/design/2026-12-27-a-world-that-answers.md). A chest, a
      cupboard, a shutter or a till in the rooms people keep, each with whose it is (keyholder) and what is in it.
      Acceptance: in each of ten countries the first town has three things that can be forced, one of them in a room
      with its keeper in it by day, and each holds something | the builder's study, 27 December
    Spec: test/small/things-kept-shut.test.ts
    In: what a town's keepers keep shut
    Test: is a thing each in the first town of every country, in the room they stand in, with something of theirs in it
    Status: closed (27 Dec, answers2-1227): the innkeeper, the merchant and the priest of every town keep one thing shut
      where they stand (settlement.kyrt's shut_ groups, seven things, drawn by the town), broken open by brawn or a bar
      or picked, with a thing of theirs in it. It is found under its room's things, never led with and never listened at
      (keptShut), and each of the three answers by a manner of their own. Where the company begins in a town other than
      the reference game's, its taproom's menu is full, and the shop keeps the third
    When: M22-beta, World

  @OR-12681 @P2 @requirement
  Scenario: An attack on somebody is answered by the people who saw it
    Wanted: The engine keeps everybody who saw the company strike a band (witnessedAttack, src/campaign/witnesses.ts) and
      no drawn or shared rule reads it. Acceptance: a peaceable person struck down before two others changes a row of
      each of them, differently by who they are, and a band of robbers put down before the same two changes them the
      other way | the builder's study, 27 December
    Spec: test/small/fight-before-somebody.test.ts
    In: a fight before somebody
    Test: is answered by each who saw it, by who they are: one at once, and the next a watch after
    Status: closed (27 Dec, answers2-1227): a guard, since the peaceable cannot be struck at all (conflict.kyr's attack).
      Whoever keeps a house shuts it until the trouble is paid for, one outmatched gives way, one the fallen answered to
      will not deal with the company until it answers for them, one with no door to shut goes and tells them; and where
      robbers fell (robs) the same people give a bed or a coin off. A company set upon is seen to have been, and nobody
      shuts a door for it
    How: the answers of OR-12574 (roles.kyr), read off witnessedAttack as they are off knowsForced
    When: M22-beta, Game

  @OR-12682 @P3 @requirement
  Scenario: A thing taken before its owner is answered by who they are
    Wanted: Every owner says "That is mine" and is the company's enemy, a child or a captain alike (belongings.kyr's
      owner_objects). Acceptance: one thing taken before three owners is answered three ways, one of them without a
      fight | the builder's study, 27 December
    Spec: test/small/disposition.test.ts
    In: a thing taken from whoever keeps a house
    Test: makes an enemy of one who is stern, is let go by one who is timid, and is asked for by anybody else
    Status: closed (28 Dec, disposition-1229): whoever keeps a town's inn, shop or shrine lets it go if they are timid or
      outmatched, asks for it back or for its worth if they are not stern, and is an enemy if they are (roles.kyr). The
      other owners, a captain and his hoard among them, are enemies as before. Something set right before them is OR-13171
    When: M22-gamma, Game

  @OR-13171 @P3 @requirement
  Scenario: A broken thing of somebody's, mended before them, is thanked
    Wanted: Nobody looks up at a thing set right. Acceptance: a broken thing of somebody's, mended before them, is thanked,
      and a thing the company broke itself and then mended is paid for by it | the builder's study, 27 December (of
      OR-12682)
    Status: open (28 Dec)
    When: M22-gamma, Game

  @OR-13177 @P3 @defect
  Scenario: Ifan at Gatesend knows that Mardle's book is gone when somebody has told him
    Wanted: The smugglers' two answers to it (iscoed-gate's ifan_unpaid and prowling_early) ask who keeps the book, a hex
      from the counter it was taken from, and nobody has brought them word. Acceptance: each asks what Ifan has heard
      (saidToHave), and somebody who was in {town} comes to {hamlet} with it, or the company says it to him; until then
      he counts on his man at the customs-house | book-handed-1229, 28 December, on the coordinator's reading of DR-506
    Status: open (28 Dec)
    When: M22-beta, World
