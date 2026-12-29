# III. Simulation › People's motives, memory and bonds.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Temperament in how a person acts and speaks, never in what an act means

  Scenario: are drawn by each person's own id, the same on every replay
    Spec: test/small/town-natures.test.ts
    In: the natures of the first town's people
    Test: are drawn by each person's own id, the same on every replay

  Scenario: lean by what a person does: a shrine-keeper idealist or guardian, a storekeeper guardian
    Spec: test/small/town-natures.test.ts
    In: the natures of the first town's people
    Test: lean by what a person does: a shrine-keeper idealist or guardian, a storekeeper guardian

  Scenario: speak in a voice of their own, droll or grim, each line within the speech rules
    Spec: test/small/town-natures.test.ts
    In: the natures of the first town's people
    Test: speak in a voice of their own, droll or grim, each line within the speech rules

  Scenario: asks a question of the company unasked, by the keeper's nature, once she knows its face
    Spec: test/town-standing.test.ts
    In: the path to companionship with the first town
    Test: asks a question of the company unasked, by the keeper's nature, once she knows its face

  @OR-2524 @P3 @direction
  Scenario: Natures for everyone drawn, read by what they do
    Wanted: Natures, roles and graded features for every person a world draws (beyond the first town's three), the
      occupation's lean from the concept algebra's 288 (OR-2536), and roles read in behaviour beyond a bond: an
      inspector checks the company's goods, a mastermind plans against it, a provider feeds the hungry stranger; the
      company's own nature a word in the book |
      doc/design/direction-2026-11-29-concept-algebra.md (archived: docs-prune-2026-12-28); OR-2537
    Status: open (29 Nov)
    When: M22-gamma

  @OR-7330 @P2 @requirement
  Scenario: A script's line opened by a person's graded word
    Wanted: A script's line opened by a person's graded word, `[high verve]` or `[low cunning]`, at either end of any of the
      26 words; the word shown on the line as its tag; in the middle of a word, nothing; at most one such line beside the
      plain answers | the owner, 3 December ("a very rich starting point to design other systems around") and 29
      December ("Why yes, my dear, I do give a damn [high verve]"; DR-550); jweissman/eco src/ecosphere/types/Person.ts
    Spec: test/own-words.test.ts
    In: a line opened by who the hero is
    Test: is there for a hero at that end of the word, tagged with it, and for nobody in the middle
    Status: closed (29 Dec, land-1229-m90): a script's line is opened by the graded word its speaker has at the high end or
      the low (`isHigh`, `isLow` in data/rules/care.kyr; HeroWord), tagged with the word on its row, one such line beside the
      plain answers and nothing in the middle; the village healer's "Who goes with you?" is the first asked so, in four
      ways. The other people's lines are OR-13533's
    When: M22-beta, Instruments

  @OR-13584 @P2 @requirement
  Scenario: Whoever would have a name has one
    Wanted: "Pseudodragon 1": the kinds that think (fey, dragons, celestials, demons, whoever speaks) have proper names,
      introduced as their fight opens and told by them after, two of a kind told apart by name; and a beast that comes
      when it is called has a name for its kind | the owner, 29 December (DR-587)
    Spec: test/small/proper-names.test.ts
    In: whoever would have a name
    Test: has one of their own where their kind thinks, each of a band another, and is told by it
    Status: closed (29 Dec, names-1229): the kinds that think (ProperNames.bears) have proper names from names.json's lists,
      introduced as a fight opens (FightBegun) and told by them after it (BandNames), so that two of a kind are told apart
      by name; a beast that comes when it is called is named from its own kind's list, Orsino's companionName. Beasts
      kept or tamed are OR-13585's
    When: M22-beta, Game

  @OR-13585 @P3 @requirement
  Scenario: A beast somebody keeps has a name its keeper calls it by
    Wanted: the country's kept beasts (a farm's dog and horse, a stable's, one that was tamed or fed and follows) said by
      their names by whoever keeps them, and by the page after that | the owner, 29 December (DR-587)
    How: the name from the same lists, by the beast's own id; said first by its keeper, and known from then
    Status: open (29 Dec)
    When: M22-beta, World

  @OR-7331 @P2 @requirement
  Scenario: The SRD's six derived from the persona core
    Wanted: The big six a projection of the persona core, not numbers of their own: each of three terms, each term 1
      to 6 (a first-tier word 1, a second 2 or 3, a third 4 or 5, a fourth 6, keyed by the person's id), so that a
      score is 3 to 18 by construction. STR: brawn, valor, integrity. DEX: agility, sophistication, guile. CON: vigor,
      verve, resolve. INT: acuity, education, the higher of gravity and cunning. WIS: worldliness, philosophy,
      empathy. CHA: the average of verve and cunning (rounded down), the lower of presence and warmth, the higher of
      beauty and sway | the owner, 3 December (ruled)
    Spec: test/generation-setting.test.ts
    In: the persona core, drawn
    Test: derives each of the six from its three terms, each word saying its value
    Status: closed (24 Dec, triage-1224): the Deem template `persona` (data/generation) draws a person's 26 graded
      words and their six as the ruled projection, each score within the reach of its three terms over 300 people
      drawn, the same people from the same seed. The remainder is OR-7420 (I-play/sheet-kinds.feature): creation's
      and the world's people's scores drawn through the projection in place of their own 3d6 (src/ports/persona.ts
      says they are not yet) · before: open (3 Dec)
    How: a Deem template (data/generation) drawing the persona and its six, seen whole in `deem browse`; then
      creation's and the world's people's scores drawn through it, its spec that every six falls in 3 to 18 and moves
      with its words

  @OR-7347 @P2 @direction
  Scenario: The persona core as the design system of the fiction's checks
    Wanted: The persona's graded words as a whole design system for the conversation side's skill checks and the
      fiction: what a person notices, says, refuses and offers, read from their words and the company's; the six
      remain the fight's honest numbers (OR-7330, OR-7331) | the owner, 3 December
    Status: open (3 Dec)
    How: a direction kept whole: its first proofs the scene checks (OR-7330) and the first town's people reacting by
      their own words
    When: M22-beta, Instruments

  @OR-7437 @P2 @requirement
  Scenario: One Deem person: persona and townsperson as one template, drawn for everyone met
    Wanted: Two person models: Deem's `person` and `persona` (26 graded attributes, 104 words, drawn only by the CLI)
      and natures.json's `townsperson` (nature, role and graded features, the first town's three:
      src/world/town-natures.ts). One `person` template for both, drawn for every person the company meets (OR-2524's
      reach) | the Deem clearing-house, 4 December (doc/architecture/audits/deem-content-2026-12-04.md (archived: docs-compact-2026-12-28))
    Status: open (4 Dec)
    How: townsperson's fields folded into persona, the first town's three drawn on it under their keys; acceptance:
      the workbench samples a whole person, the first town's people reading as before
    When: M22-beta, World

  @OR-7727 @P2 @requirement
  Scenario: Status colours how people respond
    Wanted: A table of temperaments by statuses for baseline moods, and of intent categories by statuses for
      responsiveness: politesse for nobles, camaraderie among middlings, spite toward those below unless curdled into
      noble magnanimity, so that many builds meet a sensible response | the owner, 6 December
    Status: open (7 Dec, register-1207)
    How: two Deem tables read by the persona's response; held for the next sprint
    When: M23, World

  @OR-12573 @P2 @direction
  Scenario: Each person has an idea of the company that is of something it did
    Wanted: "a specific idea about you that depended on your actions". What somebody saw the company do, or was told of,
      kept as the act, its hour and who told it, and read by what they say, ask, offer and refuse. Acceptance: two people
      of one town who saw two different acts greet the same company differently, each for a reason that can be asked for,
      and the one who saw neither greets it as before | the owner, 27 December
      (asks/2026-12-27-simple-title-and-a-world-that-answers.md)
    Status: open (27 Dec)
    How: the witness's knowledge that exists (what was seen, and by whom) with the regard that exists (standingWith) as
      its sum, never a second store
    When: M22-gamma, Game

  @OR-12574 @P2 @requirement
  Scenario: An act done in front of somebody is answered by them, by who they are
    Spec: test/small/forced-before-somebody.test.ts
    In: a door forced before somebody
    Test: is answered by whose it is, who has nothing more for the company until it is paid for
    Wanted: "If I break something in front of you, it could be intimidating, or make you annoyed at me". Something broken,
      forced, taken or mended while somebody stands by is answered in the same turn by what they do, read from their
      nature, their trade and whose the thing was. Acceptance: one door broken before three people is answered three
      ways, the page's next rows among them changed by it, and none of them is written for that door | the owner,
      27 December (asks/2026-12-27-simple-title-and-a-world-that-answers.md)
    Status: closed (27 Dec, answers-1227): test/small/forced-before-somebody forces one door before different people, and
      each answers the same turn by who they are, read from their nature, their trade and whose it was. Its owner will
      not deal until it is paid for, or gives way when outmatched. Somebody steady goes and tells. A hand at locks offers
      a lesson. An idle one lets it be. The page's next rows are changed by it, and none of it is written for that door.
      In a drawn town: test/undertown-callings. What is taken or mended before somebody is OR-12682
    When: M22-beta, Game

  @OR-12575 @P3 @direction
  Scenario: A disposition beside the temperament
    Wanted: How somebody is inclined toward the company before it has done anything, from their trade, their people and
      what they have heard, apart from their temperament, which says how they act on it. Acceptance: two of one
      temperament and different dispositions meet a stranger differently, and what the company then does can move the
      one and not the other | the owner, 27 December (asks/2026-12-27-simple-title-and-a-world-that-answers.md)
    Spec: test/small/disposition.test.ts
    In: a disposition
    Test: is read from what somebody is already, and everybody has one and one alone
    Status: closed (28 Dec, disposition-1229): everybody is stern, curious, easy, timid or greedy, read from their manner
      and what they can do (people.kyr's leans), and never declared. A host who is easy lets a stranger with no coin have
      a bed on their word. One box broken in front of its keeper is laughed off once by one easy or curious, put on the
      price of everything by one greedy, met with a bed or a coin off by one timid, and shuts the door of one stern until
      it is paid for. Who comes along for hire is OR-13170; a thing taken, OR-12682; a band that has heard, OR-13172
    How: DR-504
    When: M22-gamma, Game

  @OR-13170 @P3 @requirement
  Scenario: Whoever is for hire answers for themselves a thing broken or a fight before them
    Wanted: Somebody for hire saw a keeper's box broken open and came along for the same six coin as before. Acceptance:
      of three who saw it, one will not come until it is put right, one comes for nothing, and one comes at the price
      asked; and nobody says "Gladly" who will not come | the brief of 28 December, on the owner's ask of 27 December
    Spec: test/small/disposition.test.ts
    In: a thing broken before somebody for hire
    Test: keeps one who is stern from coming along until it is put right, and has one who is curious come for nothing
    Status: closed (28 Dec, disposition-1229): people.kyr's shuns takes the row to join from one stern or timid until
      whose it was is paid; one easy or curious, or who saw robbers put down, wants no coin
    When: M22-beta, Game

  @OR-13172 @P3 @requirement
  Scenario: A band whose better the company put down lays down its arms
    Wanted: The robbers' captain dead, his grave-robbers next door barred the way as if nothing had happened. Acceptance:
      in the first deep, folk who live there and are weaker than one of their neighbours the company has felled yield as
      it comes in; one stern does not, nor anybody come in since | the brief of 28 December, on the owner's ask of
      27 December
    Spec: test/small/disposition.test.ts
    In: a band whose better the company put down
    Test: lays down its arms as the company comes in, unless it is stern or it was in another place
    Status: closed (28 Dec, disposition-1229): inhabitants.kyr's temper_cowed. In s0 the grave-robbers after their captain,
      in a1 the goblins after their chief
    When: M22-beta, Game

  @OR-13173 @P3 @requirement
  Scenario: A gift, a fight lost and a hurt bound up are read by disposition
    Wanted: What is broken, taken and won before somebody is answered by who they are; a gift is thanked alike by
      everybody, and nobody has a word for a company they saw beaten, or saw bind up a stranger. Acceptance: one gift
      before three dispositions is answered three ways, one of them by more than words; a keeper who saw the company
      carried from a fight offers a bed or asks for the coin first | the builder's reading of what was left, 28 December
    Status: open (28 Dec)
    How: roles.kyr's answers, read off gifts (belongings.kyr) and off witnessedAttack with the company routed
    When: M22-gamma, Game

  @OR-13174 @P3 @requirement
  Scenario: Somebody stern sends for the watch, in a town that has one
    Wanted: The worst that comes of a thing forced is a door shut, or its owner told. No town has a watch to send for.
      Acceptance: where a town has somebody who keeps its peace, one stern who sees a thing forced sends for them; they
      come, and name what will settle it | the builder's reading of what was left, 28 December
    Status: open (28 Dec)
    How: an ordinary arrival whose cause the world holds, as the footpads' institution is (OR-12576)
    When: M22-gamma, World

  @OR-13184 @P3 @defect
  Scenario: A person is said by no word that their manner belies
    Wanted: "Arannis, callous", of a kind herb-wife | careful-reader-v3-15, P30 and P82, 28 December
    Spec: test/small/town-natures.test.ts
    In: the natures of the first town's people
    Test: are said by no word that their manner belies
    Status: closed (28 Dec, untils-1229): PersonWords.said reads the manner; the drawn grades stand as they were
    When: M22-beta, Game

  @OR-13532 @P2 @defect
  Scenario: A hero's brawn, agility, verve, acuity, gravity and presence are what their ability scores say
    Wanted: Six of a hero's words stand for an ability score: the page and the perks read the score
      (QualityWords.faculty, TraitPerks.value), and the world holds the draw, made apart from it (PersonaFacts), so that
      a warrior of strength 17 can be held as brawn 1; a word of praise is made easier by the draw and not by the
      presence the page tells of | the review of 29 December (doc/design/2026-12-29-who-you-are.md)
    How: PersonaFacts sets the six from the scores, as it sets wealth and sway from the company's
    Spec: test/small/persona-kept.test.ts
    In: a person's persona
    Test: is held by the world as their ability scores say, in the six words that stand for one
    Status: closed (29 Dec, land-1229-m90): the six words are graded from the ability scores wherever the world holds
      them, so brawn, agility, verve, acuity, gravity and presence are what the page says
    When: M22-beta, Game

  @OR-13534 @P2 @requirement
  Scenario: A hero is known for living up to their role, and an errand comes to them for it
    Wanted: "create quest lines and perks for 'living up' to your role (ie 'champion')". One measure of how true a hero
      has been, raised by the deeds their own role esteems (bonds.kyr), never lowered: at the first, somebody who saw says
      the role aloud; at three, a perk of the role's among the next level's; at five, an errand that presses on what the
      role is; after it, its people know the hero for one | the owner, 29 December; DR-550
    How: the champion's first, whole; then the others, a role at a time
    Status: open (29 Dec)
    When: M22-gamma, Game

  @OR-13535 @P3 @direction
  Scenario: A temperament is one question, put to a hero three times in a life
    Wanted: "and temperament (ie 'idealist')". Four longer lines, one a temperament, crossing its roles: an idealist is
      asked if the cause is worth the person, a guardian who is let in, an artisan if they would spoil it to finish it, a
      rational if they would rather be right; harder each time, answered by what is done, marked neither right nor
      wrong, and kept by the world | the owner, 29 December; DR-550
    Status: open (29 Dec)
    When: M22-gamma, World

  @OR-13538 @P2 @requirement
  Scenario: The making of a character says who they are at heart, and asks for one lean
    Wanted: The words, the temperament and the role are drawn while a character is made, and no step says so. Told in a
      line where the figure is seen whole; and one of three memories chosen, each raising a word to 5 and lowering
      another to 2 | the owner, 29 December ("how those work and flow into player formation"); DR-550
    Status: open (29 Dec)
    When: M22-gamma, Game
