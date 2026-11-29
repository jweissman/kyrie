# I. Play › Undertakings.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Jobs, debts and payoffs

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

  Scenario: turns the ${origin} life's find into the story of the crown and the aim to bring it up
    Wanted: turns the ${origin} life's find into the story of the crown and the aim to bring it up
    Toward: test/features/world/finds-open-the-deep.pin.test.ts (World › Finds open the deep: it.todo)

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

  Scenario: thorn: the salvage, sent to the inn to hear what is out in the country round
    Spec: test/features/world/debt-chains.pin.test.ts
    In: the debt, as each country sets it
    Test: thorn: the salvage, sent to the inn to hear what is out in the country round

  @OR-310 @P1 @requirement
  Scenario: The starting situations too alike and too dull
    Wanted: The starting situations too alike and too dull: across runs similar errands and fetches, hours of travel
      for trivial reasons to places with nothing worth doing, uncontested by the world. Wanted: a smaller set of
      excellent reusable situations varied substantially (a curated Deem table rolled several times to compose the
      roster: motive, place, relations, urgency, obstacle, reward, rival interests, ways it unfolds), mostly uncovered
      through people with lives and problems who react to events, not handed out as a list; held across seeds for
      structural variety and first-minute appeal (several independent openings compared: do they differ meaningfully,
      does each invite exploration, do the first fifteen minutes give something wanted) | the owner's playtests, 23–24
      Nov (doc/design/playtest-2026-11-24.md)
    Status: open (24 Nov)
    How: relates US-04 (handed-out aims kill or loot), FH-03 (origin errands lose momentum)
    When: M22-beta, World
