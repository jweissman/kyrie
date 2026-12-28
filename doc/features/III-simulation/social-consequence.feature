# III. Simulation › Speech and social action.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Words that change bonds, chances and what is going on

  Scenario: Nothing said to the witness, a blameless man is turned from her door
    Spec: test/small/missing-bell.test.ts
    In: the missing bell
    Test: left unsaid, has the tinker turned from the door

  @OR-12576 @P2 @direction
  Scenario: A beaten band belonged to something larger, which comes
    Spec: test/small/somebody-behind.test.ts
    In: somebody behind a band
    Test: asks after the two at the inns, then sends three to the company on the road, who name a price
    Wanted: "a group that you defeated turns out to have a larger institution around it and they come to attack you". A
      band drawn may be of an institution that stands somewhere in the country. Whoever got away, or a day with no word
      from them, tells it. It comes by the roads, is seen on them, and can be met, paid, lied to or fought. Acceptance:
      in a drawn country the company learns whose the band was before or as they come, and a band with nobody behind it
      brings nobody | the owner, 27 December (asks/2026-12-27-simple-title-and-a-world-that-answers.md)
    Status: closed (27 Dec, behind-1227): a drawn country's footpads answer to an institution that stands in one of its
      settlements, or to nobody, who brings nobody (data/generation/wild/roving.kyrt): the Tally, a family, a regiment.
      Something on the dead says they belonged somewhere, an innkeeper can say whose the band was, and after a day with
      no word from them the company learns it at any inn. A day more, and three come by the roads, are seen on them, and
      name a price: they are met, paid, lied to or fought, and come again until it is settled. Their head can be paid at
      home, or told how it ended.
    When: M22-gamma, Game

  @OR-12577 @P2 @direction
  Scenario: A royal messenger at the safe-house, with an invitation to lecture at the college at Dun Ri
    Spec: test/college.test.ts
    In: a messenger from the College of Dun Rì
    Test: is told yes: the room is ready, the hall is had, and a doctor has a question
    Wanted: "a royal messenger that can be sent to your safe-house once your reach level five and invites you to come to
      the college at Dun Ri as a lecturer". The first of a kind of trigger: what the company has become is heard of
      somewhere, and somebody is sent. Acceptance: once somebody of the company is of the fifth level the messenger sets
      out, arrives where the company sleeps, says who sent them and why, waits for an answer, and the college knows the
      company when it comes | the owner, 27 December (asks/2026-12-27-simple-title-and-a-world-that-answers.md)
    Status: closed (28 Dec, messenger-1229): a king's messenger is sent from the third day, once somebody of the company
      is of the fifth level. She comes in as the company wakes in a bed of its own or an inn's, says who sent her, and
      takes yes, no or later home, or that there was no answer. The College stands at the tower's foot at Dun Rìerdan
      (data/goings-on/college), and its Master answers what was said, and a company nobody had asked. A lecture is given
      on a foe put down, a ground walked or a town the company helped; one of the hall asks a question, and there is a
      room to keep. How somebody is sent, comes and goes home is shared (data/rules/messengers.kyr), for the next one.
    When: M22-gamma, World
