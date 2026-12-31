# I. Play › Scenes and their acts.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Acts offered in a scene

  Scenario: The place at rest is one menu, the engine's four first
    Spec: test/small/one-menu.test.ts
    In: the place at rest
    Test: is one menu: the engine's four alone, the rest a lens away, every row of the scene on a page

  Scenario: The rest past the four is one flat page by kind, a place's ways its own (OR-7989)
    Spec: test/small/place-one-page-after.test.ts
    In: the rest past the four
    Test: is one list four at a time, by kind, the ways first: no page under a page, no other place of the town

  Scenario: The ways past the four lead with those not yet taken (OR-7989)
    Spec: test/small/place-one-page-after.test.ts
    In: the rest past the four
    Test: leads its ways with those not yet taken, a way been along after them

  Scenario: A way an aim names is the first way past the four, a walk of the town's kept for it (OR-7989)
    Spec: test/small/place-one-page-after.test.ts
    In: the rest past the four
    Test: puts a way an aim names first among its ways, a walk of the town's among them

  Scenario: Somebody met before with something new to say is among the four until spoken to (OR-12411)
    Spec: test/small/something-new.test.ts
    In: somebody met before with something new to say
    Test: is on the first page once their words have changed, with no mark, until they are spoken to

  Scenario: Somebody met before is led to for a question newly to be asked, blue where it would teach something (OR-12411)
    Spec: test/small/something-new.test.ts
    In: somebody met before with something new to say
    Test: is led to for a question that could not have been put to them then, drawn blue as it would teach something

  Scenario: A way the act just done told of leads the ways past the four (OR-8006)
    Spec: test/small/place-one-page-after.test.ts
    In: the rest past the four
    Test: leads its ways with the one the act just done told of

  Scenario: A town's places in another quarter open off its heart, not off the green (OR-8098, OR-8006)
    Spec: test/small/quarters-topology.test.ts
    In: a town's ways follow its quarters
    Test: opens each place of another quarter off that quarter's heart, and makes the market its street

  Scenario: A scenario's place in a town opens off its quarter's heart, bound once the country is written (OR-8150)
    Spec: test/small/quarter-imports.test.ts
    In: a scenario's quarter import
    Test: is bound to the heart of the quarter the country wrote, else to the green, and the heart exported

  Scenario: Every place of the first town is reached by the ways its pages offer, on s0, iscoed and a1 (OR-8098)
    Spec: test/one-menu-census.test.ts
    In: every place of the first town is reached by the ways its pages offer
    Test: iscoed

  Scenario: A row standing alone on the page after the four says whom it is done to (OR-8081)
    Spec: test/small/one-menu.test.ts
    In: the place at rest
    Test: is one menu: the engine's four alone, the rest a lens away, every row of the scene on a page

  Scenario: A riddle's focus is asked in place of the four, its words the rows, the four back once put aside (OR-1301)
    Spec: test/riddle-focus.test.ts
    In: the speaking door, focused
    Test: on the page: the gold row asks the riddle in place of the four, its words the rows, Back to the four

  Scenario: The terminal prints the engine's headings over the page after the four (OR-8080)
    Spec: test/features/interface/terminal-draws-the-question.pin.test.ts
    In: the page and the terminal draw one question
    Test: on the page after the four, the engine's headings over the same rows

  Scenario: Four rows at most on every page of the place, no More… at rest, the rest a lens away (OR-8098)
    Spec: test/small/one-menu.test.ts
    In: the place at rest
    Test: is one menu: the engine's four alone, the rest a lens away, every row of the scene on a page

  Scenario: holds four acts on a page with a speaker's rest asked for, the fourth on the next page
    Spec: test/small/one-menu.test.ts
    In: the place at rest
    Test: holds four acts on a page with a speaker's rest asked for, the fourth on the next page

  @OR-1102 @P2 @requirement
  Scenario: Slice 4: light a room
    Wanted: Slice 4: light a room: the effect language's targets it and here (L1) and Try <verb> on <target> (L2); a
      place kindled stays lit for the next descent, its painting, telling and dwellers answering |
      doc/design/research-abilities-and-the-world-2026-11-26.md (archived: docs-prune-2026-12-28), with the owner's
      answers, 26 November
    Status: open (26 Nov)
    How: language (leave given, 26 November), data, runtime; its language, L1 and L2, landed as OR-1221, and a verb
      tried here is written by Exposure (OR-1103); what is left is the kernel's kindled/kindledUntil, benighted
      reading it, and the lamp or Continual Flame that writes it
    When: M22-beta, Instruments

  Scenario: is asked at the place, the place and who is about it, the roll of who is here left to their likenesses
    Spec: test/small/scene-told.test.ts
    In: what the scene tells
    Test: is asked at the place, the place and who is about it, the roll of who is here left to their likenesses

  Scenario: is asked only at the place: in a talk, none
    Spec: test/small/scene-told.test.ts
    In: what the scene tells
    Test: is asked only at the place: in a talk, none

  Scenario: leaves out what the opening told, never the first goal, which no page of the opening says (OR-5140)
    Spec: test/small/scene-told.test.ts
    In: what the scene tells
    Test: leaves out what the opening told, never the first goal, which no page of the opening says (OR-5140)

  Scenario: tells what came of an act done where the company stands after the place, the place then only looked about
    Spec: test/small/scene-told.test.ts
    In: what the scene tells
    Test: tells what came of an act done where the company stands after the place, the place then only looked about

  @OR-2966 @P2 @requirement
  Scenario: In someone's own store or house, they are among the four
    Wanted: In someone's own store or house, they are among the four: standing in Cedric's store (s0) the four were
      four ways out (To the landing, Elara's house, the edge of the old woods, the fallen stones) and Talk to Cedric was
      only under Something else…, which the aim-follower read as a dead end (cold round D1, T10 to T11, the Spectrum;
      the same four on the painted page, D2 T41, Talk to Cedric among the rest) | cold rounds D1 and D2, 29 November
    Status: open (29 Nov)
    How: the place question's four (FourWords, PlaceQuestion) weigh the keeper of the place stood in above its ways out
      where no aim's way is gold; a case of test/small/one-menu at the reference store
    When: M22-beta, Game

  Scenario: gives its place in the four after six commands, and is still drawn among the rest
    Spec: test/small/led-unchosen.test.ts
    In: a row led and passed over
    Test: gives its place in the four after six commands, and is still drawn among the rest

  Scenario: never takes the followed aim's own step out of the four
    Spec: test/small/led-unchosen.test.ts
    In: a row led and passed over
    Test: never takes the followed aim's own step out of the four

  @OR-5446 @P2 @requirement
  Scenario: The aim to take up gives its place when passed over turn after turn
    Wanted: The aim to take up gives its place when passed over turn after turn: "Ask Finnan" stood first in the
      wanderer's four on s0 for sixteen turns (scripts/repetition-census.ts;
      doc/design/economy-1201.md (archived: docs-prune-2026-12-28)) | the
      boredom-1201 builder, 1 December
    Status: open (1 Dec)
    How: as LedUnchosen passes over a way, without changing what the first town's walks find (a first try did:
      test/features/world/lives-between-visits); acceptance: the repetition census's longest run under ten
    When: M22-beta, Game

  @OR-6700 @P1 @requirement
  Scenario: What the company has done here with nothing new to give is spent, read from what the engine keeps
    Spec: test/small/spent-rows.test.ts
    In: Spent: done here with nothing new to give
    Test: is grey and never in the four, fresh again once the place changes or five world days pass
    Status: closed (1 Dec, spent-1201): the owner, 1 December, night: "in general we should always show things that
      you've done/seen/exhausted as grey text; and those options should never make it into the top four". Indicator's
      spent condition (a question put already) generalised: an act tried where the company stands (the rules' kinds of
      trying: a search, a look, a listen, a word put about, a pastime; and every author's act) is spent while nothing
      has changed there since and five world days have not passed (Spent, read from the campaign's history, no
      parallel list); a way to a place with nothing new is spent too (Glance.idle). The glance carries them
      (Glance.spent); the place's question marks each row spent. A way, a wait, a talk turned to, a trade, a fight and
      the company's gear never are
    When: M22-beta, Game

  @OR-6701 @P1 @requirement
  Scenario: A spent row never makes the four, but the followed aim's gold is never spent
    Spec: test/small/spent-rows.test.ts
    In: Spent: done here with nothing new to give
    Test: is never the followed aim's own step: its gold stays continuous to its destination
    Status: closed (1 Dec, spent-1201): Promotion and Offers never lead with or fill the four with a spent candidate;
      the followed aim's own step (advance, bound, kin, about, named, toward: LedUnchosen's aimed) is never marked spent
    When: M22-beta, Game

  @OR-6702 @P1 @requirement
  Scenario: Every client draws a spent row's words in neutral grey
    Spec: test/small/spent-rows.test.ts
    In: Spent: done here with nothing new to give
    Test: is drawn grey by every client: the runner says it, the terminal greys it or says so, the page and the Spectrum dim its words in a neutral ink
    Status: closed (1 Dec, spent-1201): one projection: the painted page's rows of the place's question carry
      data-condition="spent" (its words the faint ink, never a hue: test/small/colour-grammar holds), the Spectrum's
      the machine's dim ink, the terminal the faint ink or "· done" where there is no colour, and the runner says
      spent: true
    When: M22-beta, Game

  @OR-6703 @P1 @requirement
  Scenario: What is tried rests five world days, unless the world changes there
    Spec: test/small/spent-rows.test.ts
    In: Spent: done here with nothing new to give
    Test: rests the rules' kinds of trying and every author's act, never a way, a wait, a talk or a trade
    Status: closed (1 Dec, spent-1201): the owner, 1 December, night: "certain things don't come back if you've tried
      them until 5 world days". Engine-owned (Spent.days): searching a place already searched, asking around again, a
      pastime played, and every author's act tried, rest five world days after they were last done, or until the
      world changes there (a change of the story made there, or naming the place), and come back fresh; they rest in
      grey, still to be chosen, never in the four
    When: M22-beta, Game

  Scenario: a trader in their own shop is among the shop's four
    Spec: test/small/trader-in-shop.test.ts
    In: a trader in their own shop
    Test: is among the shop's four

  Scenario: whom the place is about takes a way's place, never a marked act's
    Spec: test/small/promotion-obligations.test.ts
    In: the four, by obligation
    Test: give whom the place is about a way's place, never a marked act's (the lead's ruling, 3 December)

  @OR-12852
  Scenario: A shop's keeper is among its four though two stand there who would come along for hire
    Spec: test/small/promotion-obligations.test.ts
    In: the four, by obligation
    Test: give whom the place is about the place of a second one here who would come along (OR-12852)
    Wanted: with those for hire standing in the first town's store (OR-12618), its keeper was led under More ways in two
      first towns of five: the keeper is among the four, and the second for hire waits below | the lead, 27 December
    Status: closed (27 Dec, batch-1227g): Obligations gives the keeper the place of a second one for hire, before an aim
      to take up is put in; the keeper is among the four in five first towns of five
    When: M22-beta, Game

  @OR-7362 @P2 @direction
  Scenario: The keeper's place against marked acts held by the cap
    Wanted: The keeper's place against marked acts held by the cap: the ratchet "marked acts left out of a full four"
      counts a keeper led into a place no marked act could take; the owner to rule whether that measure should exempt
      obligation rows (the 3 Dec review's order) — the lead kept the measure and narrowed the keeper meanwhile
      (Obligations.held: while a marked act is held out by the cap, whom the place is about takes no place left free,
      only a way's or a bare row's, and is said unmet in Glance.why) | the lead, 3 December (four-1203)
    Status: open (3 Dec)
    When: M22-beta, Game

  @OR-11639 @P3 @direction
  Scenario: A chain of look, meditate and work is offered as one act where it would serve what the company is after
    Wanted: "we could promote some of these actions up through the chain in a compound way so they're simple (if the sim
      thinks they're highly indicated for achieving some goal)": one row at the place that turns to the thing,
      contemplates it and works the magic on it, saying who does it, what it spends and how long it takes | the owner,
      25 December (asks/2026-12-25-things-lens-and-meditation.md)
    Status: open (25 Dec)
    How: as a way or a talk opened by the right spell is one press already (OR-11101): the steps composed by the engine,
      and offered by a reading of the world ahead that the aim followed is met by it, never by a list
    When: M22-gamma, Game

  @OR-12578 @P2 @requirement
  Scenario: What could be done in a room and is not offered is counted
    Wanted: "there should be many more legal actions you can take". For each thing and person in a drawn place, the acts
      whose rules would answer and that no page offers, and the acts a player would try that no rule answers, counted
      over the seeds as the other censuses are. Acceptance: the two counts for ten seeds, and the ten acts that would
      open the most, taken from the count | the owner, 27 December (asks/2026-12-27-simple-title-and-a-world-that-answers.md)
    Status: open (27 Dec)
    When: M22-gamma, Game

  @OR-12668 @P3 @requirement
  Scenario: A wait or a way past the four is not reached by paging through everything before it
    Wanted: the waits stand last of a place's pages, and from Elara's taproom "Wait until first light" is seven presses
      off, by five turns named in turn "Ways", "People", "Next page", "Things" and "Time"; both readers of the find test
      gave it as their longest search, and said that a turn named by a person does not say that ways and waits are
      behind it too. Acceptance: with no new row, control or colour, any row of a place within four presses of its first
      page, measured over the kept games of blind play | the find test of DR-500, 27 December
    Status: open (27 Dec)
    When: M22-beta, Game

  @OR-13150 @P1 @defect
  Scenario: Somebody there is no talk with is told of with the true reason why
    Wanted: "'Here,' says Payn Sallow from a niche. 'My leg is broken.'" and then, never answered, "Payn Sallow, a
      delver, has nothing to say to you now"; and "Ermengarde Sallow … has nothing to say to you now" on the page she
      was first met on. The first was kept from every row by the danger beside him | impatient-presser-v3-10, P10, P36
      and P71, 28 December
    Spec: test/small/quiet-people-why.test.ts
    In: why there is no talk with somebody
    Test: is that a danger comes first, where one keeps the company from them
    Status: closed (28 Dec, cold15-1229): "There is no stopping to talk to Payn Sallow, a delver, while the walking dust
      would have you gone"; one never spoken with "takes no notice of you"; one who has spoken "has nothing more to say
      to you now" (QuietPeople)
    When: M22-beta, Game

  @OR-13153 @P1 @defect
  Scenario: Whoever asks for a thing to be brought takes it from a company that has it already
    Wanted: "Bring me a bunch of woundwort … and I'll make you a healing draught", said to a company with a bunch in its
      pack, which he then asked to see; and in five pages of his talk no row gave it to him | impatient-presser-v3-10, P12
      to P17, 28 December
    Spec: test/small/brought-as-asked.test.ts
    In: one who asks for a thing to be brought
    Test: takes it from a company that has it in its pack already, once, and after that picked fresh
    Status: closed (28 Dec, cold15-1229): the row asked for a bunch the company had picked itself, so that the dealer's own
      dried ones at a coin would be no draught of eighteen. The first bunch is now whichever it has, and it is told
      "Fresh picked, the next time". Every text of a country that asks to be brought something is held to a row or a
      price that takes it; two sayings, a smith's and a herb-wife's, asked for what nothing took, and ask no more
    When: M22-beta, Game

  @OR-13154 @P1 @defect
  Scenario: An act that breaks or clears a thing says that it is broken or cleared
    Wanted: "Pull the barricade down" answered "Splintered planks surround the barricade.", and the hymn-boards the same:
      nothing said that it was down, or what that changed | impatient-presser-v3-10, P54 and P148, 28 December
    Spec: test/small/broken-is-said-so.test.ts
    In: a thing broken or cleared
    Test: is said to be so by the page of the act, and no way or room is called clear for it
    Status: closed (28 Dec, cold15-1229): "The barricade lies in splinters, and the way across is clear." A change is told
      by the state it leaves the thing in; every such state of a country's things, where the act breaks or clears one,
      is held to say what became of it. The barricade's was the one of 50 that did not
    When: M22-beta, Game

  @OR-13443 @P2 @defect
  Scenario: A barricade pulled down opens the room it stood in, and promises no way
    Wanted: "The wall of hymn-boards lies in splinters, and the way across is clear": across to where no page said, and no new way was offered | impatient-presser-v3-11, P68, 28 December
    Spec: test/small/broken-is-said-so.test.ts
    In: a thing broken or cleared
    Test: is said to be so by the page of the act, and no way or room is called clear for it
    Status: closed (29 December, blind-gold-1): "The wall of hymn-boards lies in splinters across the floor." It stood across half the room, with space to go round it, and barred no way; "and the room is clear" was said until 31 December, with rats still in it (OR-14047).
    When: M22-beta, Game

  @OR-13155 @P1 @defect
  Scenario: Of several foes alike, one that fled and one that fell are told apart, and what the fight cost is said
    Wanted: "The centipede gets away. The fight is won: the centipede has fallen.", of two; and nothing of the blow the
      company had taken, 14 of 15 on the sheet two pages on | impatient-presser-v3-10, P50 to P52, 28 December
    Spec: test/small/one-fled-one-fell.test.ts
    In: a fight fought in one press
    Test: says of two of a kind that one fled and the other fell, and what it cost
    Status: closed (28 Dec, cold15-1229): "One centipede gets away. The fight is won: the other has fallen. It cost you 1 HP
      (14 left)." A fight whose blows are not told says at its end what each has lost and has left (FightSummed)
    When: M22-beta, Game

  @OR-13158 @P1 @defect
  Scenario: What comes of an act is told of whoever is up to do it
    Wanted: the mage who plays senseless on the floor, "You eat a ration (none left)."; and "'After you,' says Payn", his
      leg broken, his arm over their shoulder | impatient-presser-v3-10, P100 and P111, 28 December
    Spec: test/small/who-eats.test.ts
    In: a meal come due as somebody falls
    Test: is eaten by whoever is still up
    Status: closed (28 Dec, cold15-1229): "Naivara eats a ration (none left)." (Acting.now: a meal is nobody's act, and is
      told of whoever stands when it is eaten); and the lame who go along have two lines of their own as they are left off
      talking to ("'Ready,' says Payn Sallow, and leans on you again."), never the four of one who walks
      (test/small/held-and-along)
    When: M22-beta, Game

  @OR-13159 @P1 @defect
  Scenario: A caster's prayers have one account, from creation to the sheet
    Wanted: made with "Aquatic Bolt, Shield of Faith and Cure Light Wounds by heart", and "What Gytha can do now" was
      Comprehend Languages and Obscuring Mist, both under "Heal, cleanse, ward or raise at the usual cost" |
      careful-reader-v3-15, P21, P34 and P37, 28 December
    Spec: test/small/prayers-one-account.test.ts
    In: what a caster can cast now
    Test: is said spell by spell, each with its own line, and why each other waits
    Status: closed (28 Dec, cold15-1229): creation names what every cleric knows beside what is chosen; each spell offered
      says what it does (the spell's own words, on every row that casts one); and the page says of the rest "For a fight:
      Aquatic Bolt and Shield of Faith. Nobody needs Cure Light Wounds now.", or that no slot is left till a rest
      (SheetFacts.waiting)
    When: M22-beta, Game

  @OR-13160 @P2 @defect
  Scenario: A row that binds wounds says whose they are
    Wanted: two rows, "Bind the wounds" and "Bind the wounds, by Naivara", of two lying there: whose is said on neither
      | impatient-presser-v3-10, P101, 28 December
    Spec: test/small/whose-wounds.test.ts
    In: a row that binds the wounds of one who has fallen
    Test: says so still where there is room only for its short words
    Status: closed (28 Dec, cold15-1229): "Let Naivara bind your wounds", "Bind Hilary Ellery's wounds, by Naivara"
      (Tending.said): whose they are is no longer said before a colon, which a narrow row leaves out
    When: M22-beta, Game

  @OR-13210 @P2 @defect
  Scenario: An aim to have a thing in hand is led to whoever sells it, and to the buying
    Wanted: told to buy a rope of Bartle Moult, in his own rope-walk, the page said "Nothing here bears on your aim now"
      and led off across the moor: only what somebody else wants kept for them was led to a shop | aims-1229, 28 December
    Spec: test/small/fever-shop.test.ts
    In: the fever's gold, with herbs sold in the town
    Test: goes to the shop for what the company is to have in hand, and buys it
    Status: closed (28 Dec, aims-1229): what an aim waits on the company holding is among its supplies
      (ProcessSupplies.kinds)
    When: M22-beta, Game
