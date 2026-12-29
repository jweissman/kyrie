# I. Play › Character development, charms and the Book.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Ancestry, upbringing, background, education, calling and variation as real, overlapping distinctions

  @OR-9688 @P2 @direction
  Scenario: A character begins as somebody already embedded in a world
    Wanted: "Deepen their governing idea: a character should begin as somebody already embedded in a world. Ancestry,
      nativity, upbringing, household, profession, culture, standing, allegiance and calling are overlapping but
      distinct dimensions. Demonyms describe belonging to places, not exclusively ancestry. A Sea Dwarf or a Sand Elf
      should have a coherent geographic, cultural and potentially historical basis." Each dimension a fact of the life
      the world reads (who knows them, what they owe, where home is, what they were raised to do), drawn together from
      the country the life begins in. Preserves the civilizational atlas's rows (OR-450, OR-453, OR-454) rather than a
      parallel plan. Acceptance: two lives of one ancestry born to different places differ by their demonym, household
      and allegiance, and the world answers each differently in its first hour | the owner, 23 December
      (asks/2026-12-17-design-threads.md)
    Status: open (23 Dec)
    How: the origins (data/origins) and standings (OR-3989) extended; the demonym read from the biome census's
      correspondences (OR-453); a letter home (the Fun Friday pin) already writes to the character's own people by
      origin
    When: M22-gamma, World

  @OR-11380 @P1 @requirement
  Scenario: Who a character is makes a difference in the world they walk
    Wanted: "introducing variability and meaningful differentiation (not just being able to _create_ a different character
      but having that difference make a difference in the world)." Read first: one country, one road through it, walked by
      lives unlike each other in ancestry, calling, birth and temper, and the share of what each is offered, told, asked
      and charged that the others are not. Then raised where it is least, from what the content already says of who people
      are: who greets them and how, what they notice, which way past a thing is theirs, who will not deal with them, what
      they can ask for | the owner's play, 25 December (asks/2026-12-25-friday-playtest.md; DR-422)
    Status: open (25 Dec)
    How: a reading in scripts/census beside what lives meet, its number kept as a ratchet that rises; then the differences
      in tables and scenes, each heard of on the page
    When: M22-beta, Game

  Scenario: A stranger greets the company by what is seen of it, and never twice in the same words (OR-11384)
    Spec: test/small/greeted-by-sight.test.ts
    In: a greeting
    Test: is by the calling of whoever comes, as the keeper of that house takes it

  Scenario: Each calling has a way past some kind of band that no other has, at its odds (OR-11383)
    Spec: test/a-callings-way-past.test.ts
    In: a calling's own way past a band
    Test: is offered to that calling alone, by the kind of band it is, one row and in the lie's place

  Scenario: A calling notices what others do not, and is the better for it (OR-11385)
    Spec: test/small/noticed-by-a-calling.test.ts
    In: what a calling notices
    Test: is one thing wrong in one kind of house, told to its keeper for what that house gives

  Scenario: Somebody will not deal with a company for what it is, and says why, and can be brought round (OR-11386)
    Spec: test/cold-houses.test.ts
    In: a house that is cold to what somebody is
    Test: serves nobody of that calling, with why, and everybody else

  Scenario: Somebody in the first town knew whoever has come, by what they did before, and wants one thing of them (OR-11387)
    Spec: test/small/old-ties.test.ts
    In: somebody who knew you
    Test: says how they knew whoever has come, and wants one thing, by what was done before

  Scenario: Two lives of one country part ways in their first hour, and the count of what differs only rises (OR-11388)
    Spec: test/features/character/standing-starts.pin.test.ts
    In: Character › Two lives of one country
    Test: at the store: shut to the one until he has carried water, and open to the other

  Scenario: at the inn: somebody who worked the barges with the one is only glad of the other, and the lock is the thief's to see
    Spec: test/features/character/standing-starts.pin.test.ts
    In: Character › Two lives of one country
    Test: at the inn: somebody who worked the barges with the one is only glad of the other, and the lock is the
      thief's to see

  Scenario: at the store: shut to the one until he has carried water, and open to the other
    Spec: test/features/character/standing-starts.pin.test.ts
    In: Character › Two lives of one country
    Test: at the store: shut to the one until he has carried water, and open to the other

  Scenario: at the shrine: the one who read there once is known, and the other has only his errand
    Spec: test/features/character/standing-starts.pin.test.ts
    In: Character › Two lives of one country
    Test: at the shrine: the one who read there once is known, and the other has only his errand

  Scenario: in the first of the deep: the robbers' captain is given the sign by the one, and fears the other
    Spec: test/features/character/standing-starts.pin.test.ts
    In: Character › Two lives of one country
    Test: in the first of the deep: the robbers' captain is given the sign by the one, and fears the other

  @OR-12765 @P2 @defect
  Scenario: A row offered to a trained eye says what is wrong, before anybody is told of it
    Wanted: "Point out the bad hides to Ziven", with no hides told of on any page before it: the row named the thing as if
      it had been seen, and what was wrong with it was told only once it was pressed | careful-reader-v3-13, P59, 27
      December
    Spec: test/small/noticed-by-a-calling.test.ts
    In: what a calling notices
    Test: is one thing wrong in one kind of house, told to its keeper for what that house gives
    Status: closed (27 Dec, cold13-1227): the row tells the keeper the thing itself ("Tell Ziven the hides have gone bad",
      "Tell Finnan the door-bar is rotten"), in each of the six houses. "Ask what the matter is" is OR-12770
    When: M22-beta, World

  @OR-13433 @P1 @defect
  Scenario: The village's own places tell each calling and each birth of something the others are not told of
    Wanted: the world gate's row 13 (what the first rooms have for a life of another calling or birth, and not for the
      common run) held at 17 and read 15 once a life began in a village, 13 on 29 December: twenty in the last town.
      A town had told lives apart by the wares a full purse could buy in its store (3.0 of the 3.5 offers lost are one
      aristocrat's) and by news its keepers gave by lot; the village has no such store, and the news waits till the
      company has been below (OR-13406) | the lead, 29 December (scripts/quantity, run 52486713131)
    Spec: test/village-sees.test.ts
    In: the village's own places
    Test: tell each calling of something the others are not told of, never two of its own in one place
    Status: closed (29 Dec, first-rooms-1229): one line more at most in a room, by the skill a calling brings (noticed by)
      or by its birth, on ground of every kind, and the healer looks at another thing in each calling before she asks
      what brings it. The reading is 18. Nothing is a row on a keeper's page
    When: M22-beta, World
