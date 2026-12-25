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
