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
    Status: open (27 Dec)
    When: M22-beta, World

  @OR-12681 @P2 @requirement
  Scenario: An attack on somebody is answered by the people who saw it
    Wanted: The engine keeps everybody who saw the company strike a band (witnessedAttack, src/campaign/witnesses.ts) and
      no drawn or shared rule reads it. Acceptance: a peaceable person struck down before two others changes a row of
      each of them, differently by who they are, and a band of robbers put down before the same two changes them the
      other way | the builder's study, 27 December
    Status: open (27 Dec)
    How: the answers of OR-12574 (roles.kyr), read off witnessedAttack as they are off knowsForced
    When: M22-beta, Game

  @OR-12682 @P3 @requirement
  Scenario: A thing taken or mended before somebody is answered by who they are
    Wanted: Every owner says "That is mine" and is the company's enemy, a child or a captain alike (belongings.kyr's
      owner_objects), and nobody looks up at a thing set right. Acceptance: one thing taken before three owners is
      answered three ways, one of them without a fight; and a broken thing of somebody's, mended before them, is thanked
      | the builder's study, 27 December
    Status: open (27 Dec)
    When: M22-gamma, Game
