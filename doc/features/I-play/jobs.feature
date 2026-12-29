# I. Play › Undertakings.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Jobs, debts and payoffs

  Scenario: A grounded fuel boat leaves two sacks to carry home for a smaller payment
    Spec: test/pans-cut.test.ts
    In: the cold pans and the sea-gate's cut
    Test: grounds the boat on a failed check and pays only for the sacks carried home

  Scenario: The steward can keep the town's receipt among the Hall accounts
    Spec: test/troubles.test.ts
    In: the first town’s troubles
    Test: keeps the receipt in the Hall accounts in another town, to learn from the steward

  Scenario: recognises what the company did unprompted, offers the undertaking after, and rewards each part once
    Spec: test/features/choice/first-aims.pin.test.ts
    In: Choice and consequence › The First Aims
    Test: recognises what the company did unprompted, offers the undertaking after, and rewards each part once

  Scenario: leads to each part in turn under the gold, focus held, the Notes saying which parts are done
    Spec: test/features/choice/first-aims-followed.pin.test.ts
    In: Choice and consequence › The First Aims followed
    Test: leads to each part in turn under the gold, focus held, the Notes saying which parts are done

  Scenario: is led from the proof to the sale, paid, and on to the road west, by the gold alone
    Spec: test/features/choice/payoff-followed.pin.test.ts
    In: Choice and consequence › A job followed through its payoff and on
    Test: is led from the proof to the sale, paid, and on to the road west, by the gold alone

  Scenario: reveals the keep, the Walk and the career only after asking or searching
    Spec: test/features/world/first-town-aims-uncovered.pin.test.ts
    In: World › First-town aims uncovered by investigation
    Test: reveals the keep, the Walk and the career only after asking or searching

  Scenario: turns woundwort shown to the herb-wife into the burners' lamp and the answer the shrine-keeper asks
    Spec: test/features/world/the-burners-bench.pin.test.ts
    In: World › The burners' bench
    Test: turns woundwort shown to the herb-wife into the burners' lamp and the answer the shrine-keeper asks

  Scenario: turns the map life's find into the story of the crown and the aim to bring it up
    Spec: test/features/world/finds-open-the-deep.pin.test.ts
    In: World › Finds open the deep
    Test: turns the map life's find into the story of the crown and the aim to bring it up

  Scenario: turns the lost life's find into the story of the crown and the aim to bring it up
    Spec: test/features/world/finds-open-the-deep.pin.test.ts
    In: World › Finds open the deep
    Test: turns the lost life's find into the story of the crown and the aim to bring it up

  Scenario: has the shrine-keeper read the brothers' copies for the jar of day
    Spec: test/features/world/finds-open-the-deep.pin.test.ts
    In: World › Finds open the deep
    Test: has the shrine-keeper read the brothers' copies for the jar of day

  Scenario: a1: what went into the river is for sale downstream, claimed, and carried home
    Spec: test/features/world/debt-chains.pin.test.ts
    In: the debt, as each country sets it
    Test: a1: what went into the river is for sale downstream, claimed, and carried home

  Scenario: ash: a load carried for the creditor's trade, and the purse brought back square
    Spec: test/features/world/debt-chains.pin.test.ts
    In: the debt, as each country sets it
    Test: ash: a load carried for the creditor's trade, and the purse brought back square

  Scenario: thorn: the salvage, sent to the inn to ask about the country round
    Spec: test/features/world/debt-chains.pin.test.ts
    In: the debt, as each country sets it
    Test: thorn: the salvage, sent to the inn to ask about the country round

  @OR-310 @P1 @requirement
  Scenario: The starting situations too alike and too dull
    Wanted: The starting situations too alike and too dull: across runs similar errands and fetches, hours of travel
      for trivial reasons to places with nothing worth doing, uncontested by the world. Wanted: a smaller set of
      excellent reusable situations varied substantially (a curated Deem table rolled several times to compose the
      roster: motive, place, relations, urgency, obstacle, reward, rival interests, ways it unfolds), mostly uncovered
      through people with lives and problems who react to events, not handed out as a list; held across seeds for
      structural variety and first-minute appeal (several independent openings compared: do they differ meaningfully,
      does each invite exploration, do the first fifteen minutes give something wanted) | the owner's playtests, 23–24
      Nov (doc/design/playtest-2026-11-24.md (archived: docs-prune-2026-12-28))
    Status: open (r5). The Hall can keep the receipt. A search grounds the question to the steward. Away
      from home a lone village receipt still proves forgery against the grant, but the party has reason
      to seek the grant after hearing Rooke vouch for the seal or seeing both rates (test/troubles).
      Reaching Ianto leaves a choice of fuel. A boat at the quay still needs a decision about its load.
      In world job 156596061382 at 3bce30427, 0 of 31 first-hour aims recurred in every seed, down from
      1 of 31 in run 50599711621. Arrival alone ended 6 of 32, down from 8 of 34. Six structural kinds
      remained. Thorn returned below for a fight and reward. An earlier change to the wanderer's inquiry
      lost that return in job 156586849318 and was removed. The scheduled world gate on main 6feae5c96
      (job 156626036888) confirmed all three counts after the reeve and wording edits. Only one of
      sixteen town aims was handed out. The walks cannot establish the appeal of the first fifteen minutes.
      28 December (enter-1228, OR-8125): the town's first word after the barrow now draws eleven led lives of twelve into
      an adventure by their second or third expedition and the twelfth on her fourth, where one hero of nine had been
      by the hundredth move. They fare less well inside: of the twelve, in 160 moves, two are at last led with
      nothing and one is led round (OR-10840, OR-10841), and the four of the Lull follow no aim for a third of their
      turns (OR-10842). Cold play has still to say whether a player wants it.
    How: relates US-04 (handed-out aims kill or loot), FH-03 (origin errands lose momentum)
    When: M22-beta, World

  Scenario: draws three different kinds of job on the first level, then deeper, and varies them over twenty towns
    Spec: test/tally-board.test.ts
    In: the tally-board
    Test: draws three different kinds of job on the first level, then deeper, and varies them over twenty towns

  Scenario: always has work: a job chalked, then the next, and the standing bounty once they are done
    Spec: test/tally-board.test.ts
    In: the tally-board
    Test: always has work: a job chalked, then the next, and the standing bounty once they are done

  Scenario: is never empty: asked with nothing chalked, the keeper names the standing bounty
    Spec: test/tally-board.test.ts
    In: the tally-board
    Test: is never empty: asked with nothing chalked, the keeper names the standing bounty

  Scenario: gives a warrior three jobs in a row down in the deep, a place in the Company and a rank, and the deep below
    Spec: test/features/world/the-tally-board.pin.test.ts
    In: World › The tally-board
    Test: gives a warrior three jobs in a row down in the deep, a place in the Company and a rank, and the deep below

  @OR-4041 @P2 @requirement
  Scenario: The tally-board's jobs varied by the town's cares
    Wanted: The tally-board's jobs drawn from more kinds than four (a rope fixed at a stair, a cache carried down for
      the Company, a rival party's claim, an escort of a tally-hand), and their words varied by what the town lives by
      and what its deep is (barrow, workings, waterworks), not only by the deep's rooms and bands | the anchors builder,
      29 Nov (doc/design/direction-2026-11-29-anchors.md (archived: docs-prune-2026-12-28))
    Status: open (29 Nov)
    When: M22-beta, World

  Scenario: lets the shrine-keeper speak for one she is warm to, for nothing
    Spec: test/tally-board.test.ts
    In: the tally-board
    Test: lets the shrine-keeper speak for one she is warm to, for nothing

  Scenario: makes rank a world fact: a fee or a vouching, a bed of one's own, and a rise on three deeds
    Spec: test/tally-board.test.ts
    In: the tally-board
    Test: makes rank a world fact: a fee or a vouching, a bed of one's own, and a rise on three deeds

  Scenario: gates by station: a commoner the humble jobs and no rank past the first, a house nothing beneath it
    Spec: test/tally-board.test.ts
    In: the tally-board
    Test: gates by station: a commoner the humble jobs and no rank past the first, a house nothing beneath it

  Scenario: meets the first return by name and deed, sets the matter, and chalks the way walked to go down in one act
    Spec: test/second-expedition.test.ts
    In: the second expedition
    Test: meets the first return by name and deed, sets the matter, and chalks the way walked to go down in one act

  Scenario: stands one of two, and the one not taken is closed where it is asked, saying why
    Spec: test/second-expedition.test.ts
    In: the second expedition
    Test: stands one of two, and the one not taken is closed where it is asked, saying why

  Scenario: brings the overdue delver up: paid, the deed recorded, and owing the company his life
    Spec: test/second-expedition.test.ts
    In: the second expedition
    Test: brings the overdue delver up: paid, the deed recorded, and owing the company his life

  Scenario: tells the town of whoever came in below since, forewarned the company meets them ready, and blessed they break
    Spec: test/second-expedition.test.ts
    In: the second expedition
    Test: tells the town of whoever came in below since, forewarned the company meets them ready, and blessed they break

  Scenario: meets the first return by name and deed, and sends the company down again to a new problem, with the Company's hand
    Spec: test/features/world/the-second-expedition.pin.test.ts
    In: World › The second expedition
    Test: meets the first return by name and deed, and sends the company down again to a new problem, with the Company's hand

  Scenario: meets the first return by name and deed, and sends the company down again to a new problem, with the blessing
    Spec: test/features/world/the-second-expedition.pin.test.ts
    In: World › The second expedition
    Test: meets the first return by name and deed, and sends the company down again to a new problem, with the blessing

  Scenario: leads by gold that explains itself on the board's own second trip: the search where the stick lies, the next job asked
    Spec: test/features/world/the-second-expedition.pin.test.ts
    In: World › The second expedition
    Test: leads by gold that explains itself on the board's own second trip: the search where the stick lies, the next job asked

  @OR-4441 @P1 @requirement
  Scenario: The third expedition set by the second return
    Wanted: The rescued delver's word (the others went on to the king's door) made the third expedition's matter: his
      leg mended, he goes down with the company; the king's door, its seal and what the others met there a stake of
      its own, so that five expeditions each pose a different question (the owner's focus strike, its target) |
      expedition2-1129, 29 Nov
    Status: open (29 Nov)
    When: M22-beta, Game

  @OR-6903 @P2 @requirement
  Scenario: A second trip below that is not the first again
    Wanted: The repetition census's s0 wanderer (scripts/repetition-census.ts, 120 turns) went down a second time
      into four rooms it had been in, met nothing and found nothing new: 75% of its rooms, foes and finds the first
      trip's ("trips repeating the last: 1 of 5"; its ratchet holds 0). The deep is the same place each time, but what
      is below should have changed between trips (who came in since, what was moved, a way opened), or the second trip
      should be led past what is spent to what is not; read through the census's trips as they come, not by widening
      its band | aimrow-1202's lane, 2 December (seen once OR-6901 moved the wanderer's route; main's own reading is
      "empty 64 > 63")
    Spec: test/small/repetition-trips.test.ts
    In: a trip below
    Test: where the world had news is not the same, in the same rooms
    Status: closed (2 Dec, aimrow-1202): the measure's reading was unsound, not the world: what was below had changed
      (fresh dwellers come in since, said at the way onto the level; the robbers' camp heard; the beetles met with a
      blow offered), and the wanderer's dice went round it. The census now reads a trip by its rooms and what the
      world presented in each, as its facts: the bands standing there and what was perceived, by id, never the words
      told (scripts/repetition-census.ts: Trip.shown, RepetitionCensus.shown), the threshold kept: that trip 33%,
      same 0 of 5 (test/repetition-census.test.ts); a trip that truly repeats, told in other words, still reads the
      same (test/small/repetition-trips.test.ts, failing were the words counted) · before: open (2 Dec)
    When: M22-beta, World

  @OR-4442 @P2 @direction
  Scenario: An aim's waits read whole where they are written over every job
    Wanted: AimAdvances.match passes over a wait whose arguments are all variables (posted(?j), taken(?j)), so that an
      aim written once for any job had read as advanced by nothing, and its gold fell to whatever else the person
      offered (the bounty's claim). The board's aim is now written one a job; a matcher that reads such a wait
      against the act's own ground call, held by the held test on that call, would serve every such aim |
      expedition2-1129, 29 Nov
    Status: open (29 Nov)
    When: M22-beta, Instruments

  Scenario: every thing in Oakhythe is a seller's ware or someone's, and says its use where the engine knows one
    Spec: test/features/world/the-tally-board.pin.test.ts
    In: World › The tally-board
    Test: every thing in Oakhythe is a seller's ware or someone's, and says its use where the engine knows one

  Scenario: keeps the town's news of who came in below from a company still in the deep
    Spec: test/second-expedition.test.ts
    In: the second expedition
    Test: keeps the town's news of who came in below from a company still in the deep

  Scenario: tells the widow's price to one who has sat with her, not to a stranger in passing
    Spec: test/features/world/first-town-aims-uncovered.pin.test.ts
    In: World › First-town aims uncovered by investigation
    Test: tells the widow's price to one who has sat with her, not to a stranger in passing

  Scenario: asks the reeve of the sea-gate only on grounds read or seen
    Spec: test/features/world/first-town-aims-uncovered.pin.test.ts
    In: World › First-town aims uncovered by investigation
    Test: asks the reeve of the sea-gate only on grounds read or seen

  Scenario: The tally keeper recognizes a band driven off before the bounty was posted to the company
    Spec: test/tally-board.test.ts
    In: the tally-board
    Test: recognizes a band already driven off and pays the posted price once

  Scenario: recognizes a band already driven off and pays the posted price once
    Spec: test/tally-board.test.ts
    In: the tally-board
    Test: recognizes a band already driven off and pays the posted price once

  Scenario: names the coin actually paid for the standing bounty, including the warden’s double share
    Spec: test/tally-board.test.ts
    In: the tally-board
    Test: names the coin actually paid for the standing bounty, including the warden’s double share

  Scenario: sends nobody to a deep whose way down is lost, and chalks its first job once the company has stood there
    Spec: test/tally-board.test.ts
    In: the tally-board
    Test: sends nobody to a deep whose way down is lost, and chalks its first job once the company has stood there

  Scenario: sends nobody after a band whose way in is found only by searching
    Spec: test/tally-board.test.ts
    In: the tally-board
    Test: sends nobody after a band whose way in is found only by searching

  Scenario: hears from him in the town, and sees him turn home where it goes down again; the Company pays after
    Spec: test/second-expedition.test.ts
    In: the second expedition
    Test: hears from him in the town, and sees him turn home where it goes down again; the Company pays after

  Scenario: counts the dead who come in later among the dead the blessing holds off
    Spec: test/second-expedition.test.ts
    In: the second expedition
    Test: counts the dead who come in later among the dead the blessing holds off

  Scenario: is gone on from, once done, by an aim followed or one offered, and the census breaks where there is neither
    Spec: test/features/choice/first-aims-followed.pin.test.ts
    In: Choice and consequence › The First Aims followed
    Test: is gone on from, once done, by an aim followed or one offered, and the census breaks where there is neither

  Scenario: knows of a company come back that it has met him, and says what bringing him up is worth
    Spec: test/second-expedition.test.ts
    In: the second expedition
    Test: knows of a company come back that it has met him, and says what bringing him up is worth

  Scenario: says what is below a level by where it is, where that is all it is called
    Spec: test/tally-board.test.ts
    In: the tally-board
    Test: says what is below a level by where it is, where that is all it is called

  Scenario: shows the hurt man met by his sister, once
    Spec: test/second-expedition.test.ts
    In: the second expedition
    Test: shows the hurt man met by his sister, once

  @OR-13187 @P3 @defect
  Scenario: A thing the board pays to have back is no shop's to buy
    Wanted: the lost hand's tally-stick, sold for a coin where the board pays for its return | the quantity's
      expeditions, 28 December
    Spec: test/small/given-things-said.test.ts
    In: a thing given
    Test: that the board pays for is worth nothing over a counter
    Status: closed (28 Dec, untils-1229): worth 0, as the drover's tally is; oil and chalk given for a job stay wares, a coin
      or two to buy again
    When: M22-beta, Game

  Scenario: pays by one rule that names no band, each once, what it is said to be worth
    Spec: test/tally-board.test.ts
    In: the standing bounty
    Test: pays by one rule that names no band, each once, what it is said to be worth
