# I. Play › Conversation.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Interlocutors who ask, test and teach

  Scenario: is a question put by the one greeted, answered from the engine's rows, one answer given
    Spec: test/features/choice/asked-in-turn.pin.test.ts
    In: Choice › Asked in turn
    Test: is a question put by the one greeted, answered from the engine's rows, one answer given

  Scenario: is put after whatever the company first asks her, a talk led for a question being that question
    Spec: test/features/choice/asked-in-turn.pin.test.ts
    In: Choice › Asked in turn
    Test: is put after whatever the company first asks her, a talk led for a question being that question

  Scenario: takes a word that may not come off as an answer, rolled and told in the talk, either way leading on
    Spec: test/features/choice/asked-in-turn.pin.test.ts
    In: Choice › Asked in turn
    Test: takes a word that may not come off as an answer, rolled and told in the talk, either way leading on

  Scenario: teaches for coin a skill that then notices what it is for
    Spec: test/features/choice/asked-in-turn.pin.test.ts
    In: Choice › Asked in turn
    Test: teaches for coin a skill that then notices what it is for

  Scenario: without the lesson, the old ride shows nothing to one with no woodcraft
    Spec: test/features/choice/asked-in-turn.pin.test.ts
    In: Choice › Asked in turn
    Test: without the lesson, the old ride shows nothing to one with no woodcraft

  Scenario: asks in turn, teaches for coin what then shows in the woods, and tests before telling
    Spec: test/features/world/the-herb-wife-asks.pin.test.ts
    In: World › The herb-wife asks, and the shrine tests
    Test: asks in turn, teaches for coin what then shows in the woods, and tests before telling

  Scenario: says whose mother went alone, asks who goes with the company, and is kept (OR-10824)
    Spec: test/small/dealer-asks.test.ts
    In: the one who buys what the wild gives
    Test: says whose mother went alone, asks who goes with the company, and is kept

  Scenario: is overheard: whoever at the fire would come puts in a word, and is no stranger after (OR-10824)
    Spec: test/small/dealer-asks.test.ts
    In: the one who buys what the wild gives
    Test: is overheard: whoever at the fire would come puts in a word, and is no stranger after

  Scenario: asks after her when the company comes back up, and says where to look (OR-10824)
    Spec: test/small/dealer-asks.test.ts
    In: the one who buys what the wild gives
    Test: asks after her when the company comes back up, and says where to look

  Scenario: asks where the bell was, will not take it, and hears it hung (OR-10824)
    Spec: test/small/dealer-asks.test.ts
    In: the one who buys what the wild gives
    Test: asks where the bell was, will not take it, and hears it hung

  Scenario: the store lays in what the company says it wanted under the stones, by the next day (OR-10824)
    Spec: test/small/dealer-asks.test.ts
    In: what the store lays in
    Test: is what the company says it wanted under the stones, by the next day

  @OR-10823 @P2 @requirement
  Scenario: The first people of a settlement drawn by another hand ask, interrupt and remember too
    Wanted: The first people of a settlement drawn by another hand ask, interrupt and remember too: a life begun on a1
      comes to Riverview or Fenkeep, whose innkeeper, salter and reeve greet by who one is and answer at length, and
      put no question of their own, cut in on nobody and speak later of nothing the company told them. The means are
      the old woods' town's (a put question, a line `said by` someone as another is answered, a fact kept and asked
      after); what is wanted is their own troubles, written | speak-1228, 28 December (OR-149 played clause by clause:
      its remainder)
    Status: open (28 Dec)
    When: M23, talk

  @BO-07 @P1 @requirement
  Scenario: Talking to someone teaches nothing
    Wanted: Talking to someone teaches nothing: 138 talk_to acts in the census, one taught anything; each a greeting,
      the teaching topic a second step
    Status: open (19 Nov, re-checked)
    How: talk now says something at the first step (4916e39ef, CL-54) and counted greetings exist (ab459df9f, MT-05),
      but a townsperson's first exchange still teaches nothing of the followed aim or their work; the census not
      re-run
    When: M22 boredom

  @OR-165 @P1 @requirement
  Scenario: Conversation owned by the engine, not a topic browser
    Wanted: Conversation owned by the engine, not a topic browser: people ask the company questions, create situations
      and dilemmas, teach by the dialectic ("the point about conversations seems very deep to me, far beyond
      aesthetics to the core of why you'd play a game like this"); with Kyr's notion of situations refined and a
      company that can be engaged. OR-149 is its first page; the language review's Occasion with beats and roles
      (MT-30 first) its means | the owner, 20 November, late night
    Status: open (20 Nov)
    How: a requirement of M23's conversation programme; OR-149 its M22 slice
    When: M23, talk

  @OR-1104 @P2 @requirement
  Scenario: Slice 6: revealing and soothing
    Wanted: Slice 6: revealing and soothing: Try revealing here teaches revealedBy facts (the way under the stones
      found by art as by searching); Try soothing writes tolerates, read by a trader's and the shrine-keeper's topics;
      charmed read as tolerates and hidden or invisible as unseen |
      doc/design/research-abilities-and-the-world-2026-11-26.md (archived: docs-prune-2026-12-28), with the owner's
      answers, 26 November
    Status: open (26 Nov)
    How: language (L2), data
    When: M22-beta, Instruments

  @OR-854 @P3 @direction
  Scenario: The put question and the spoken answer are readings of existing forms (a question's condition…
    Wanted: The put question and the spoken answer are readings of existing forms (a question's condition naming
      `addressed(p, actor)`; a spoken act's requirement naming `asks(p, actor)`), held at assembly in src/campaign
      because the language is on hold (the owner, 25 November). Wanted, once the hold lifts: the smallest Kyr forms
      that say them outright and move the reading into the language's lowering (WorldConstructs): `Topic q with p …
      put when …` (put by them), and an action's `Answering q.` (a spoken act that answers a named question, its latch
      and the asks fact the compiler's) | talk-1126, 26 Nov (the brief: a new form wanted is told to the lead, the
      mechanism expressed meanwhile with existing forms)
    Status: open (26 Nov)
    How: a direction for the language, blocked by the hold
    When: M23, Kyr

  @OR-855 @P3 @direction
  Scenario: Knowledge checks in talk use Kyrie's own skills (woodcraft for what the SRD calls Nature, lore…
    Wanted: Knowledge checks in talk use Kyrie's own skills (woodcraft for what the SRD calls Nature, lore for History
      and Arcana, rites for Religion): a check named in the SRD's terms (`check(actor, nature, …)`) has no capability
      to rest on. Whether the SRD's knowledge skills join the catalog (skills.json, the callings' and backgrounds'
      grants) or stay folded into the three | talk-1126, 26 Nov
    Status: open (26 Nov)
    How: a question of the rules' fidelity, for a proof slice
    When: M22-beta, rules

  @OR-7714 @P2 @requirement
  Scenario: An exhausted conversation renews after half a cycle
    Wanted: People need new things to tell: a conversation spent renews after half a cycle (a return from the dungeon or
      from afar, day to night), from the world's changes since | the owner, 6 December
    Status: open (7 Dec, register-1207)
    How: a spec: a person spent, a return made, a new topic offered from a fact of the return
    When: M22-beta, Game
