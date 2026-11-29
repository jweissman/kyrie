// The awkward green at Hythe as written, apart from any start of it (test/support/awkward starts it on the shared
// rules; a spec on a horizon starts it on its own): its world, its day and its company.
export class Hythe {
  static readonly calendar = { year: 1312, month: 6, day: 5 };
  static readonly party = [{ name: 'Aud', raceId: 'human', classId: 'ranger' }];
  static readonly kyr = `
  Place hythe "Hythe" is settlement.
  Place green "the green" is room within hythe at 0, 0 outdoors.
  Place inn "the Eel and Anchor" is room within hythe at 1, 0.
  Place cellar "the inn's cellar" is room within hythe at 1, 1 underground 1 down.
  Passage inn_door "the inn door" is door between green and inn.
  Passage cellar_stair "the cellar stair" is path between inn and cellar.
  Company party "You" of 1 at green.
  Entity ford_known: fact "where the old ford is".
  Person osric "Osric" at green { Role "an old eel-man". Ancestry human. Peaceable. Pronouns he. }
  Topic osric_ford with osric "Ask Osric whether the old ford below the alders is still passable now that the spring floods have taken the causeway" when true once {
    Says "'Below the alders,' says Osric. 'Where the water's brown. Mind the step.'".
    On discuss { Assert knows(actor, ford_known). }
  }
  Person wenna "Wenna" at green { Role "a girl with a bow". Ancestry human. Peaceable. Pronouns she. }
  Entity mill_burned: fact "The mill at the ford burned in the spring.".
  Topic wenna_mill with wenna "Ask Wenna about the mill" when true once {
    Says "'Burned in the spring,' says Wenna. 'Nobody knows who lit it.'".
    On discuss { Assert knows(actor, mill_burned). }
  }
  Topic wenna_come with wenna "Ask Wenna whether she would come along" when true once {
    Says "'If you're going past the mill,' says Wenna, 'I'm coming.'".
    On discuss { Assert willing(wenna, actor). }
  }
  Person dunn "Dunn" at green { Role "a wagoner". Ancestry human. Peaceable. Pronouns he. }
  Topic dunn_hand with dunn "Offer Dunn a hand with the wheel" when true {
    Says "'I've got it,' says Dunn. He hasn't.".
  }
  Person rats "the rats" at cellar { Role "rats, fat and bold". Species rat. Numbers 3. Level 1. Lair cellar. }
  Observe cellar_cleared at cellar when not able(rats) "Nothing scuttles in the cellar now.".
  Observe green_scene at green when true "A green by the river, and a wagon with a wheel off.".
  Objective ford when not knows(party, ford_known) toward green "Find out where the old ford is.".
  Goal false.`;
}
