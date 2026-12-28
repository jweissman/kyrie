# I. Play › Conversation.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Checks put in conversation

  Scenario: a question put in conversation is a check, its outcome said by the one asked
    Spec: test/features/character/creation-and-checks.pin.test.ts
    In: Character › Stat checks woven into narrative moments
    Test: a question put in conversation is a check, its outcome said by the one asked

  @OR-342 @P2 @requirement
  Scenario: Checks put in conversation
    Wanted: Checks put in conversation: the capability as its pins hold it (a question put in conversation is a check,
      its outcome said by the one asked) | the feature map, 24 Nov (doc/architecture/feature-map.md: a capability
      pinned that no request asked for)
    Status: open (24 Nov)
    How: 0 of 1 pins met; open: a question put in conversation is a check, its outcome said by the one asked
    When: M22-beta, feature map

  @OR-13314 @P2 @requirement
  Scenario: A check in a talk is seen for what it is before it is made, and what it came to is said in the talk
    Wanted: "think about how to introduce structured checks and questions to the player in conversation". Today a row
      that is a check says only how it looks ("likely", "an even chance"), in the words of any row; what it came to is
      a toast over the likeness ("Coax the goat down: missed, woodcraft 7 against 13"), out of what is said; and a
      question put to the company stands among what could be asked of them, under "Your answer". Wanted, as
      doc/reviews/2026-12-28-narratology.md §4 draws it: a row that is a check says by what it is made and how it
      looks, in its aside ("by your word · likely"), the engine's hint and never the page's; what it came to is a
      line of what is said, in the telling's type, with the figures after it, and no toast in a talk; a question put
      to the company is told as theirs ("The keeper waits for your answer.") over its answers, which are all of the
      menu while it stands; and what the company notices unasked (a lie, a thing held back) is a line of the talk said
      of whoever noticed it. Acceptance: one talk with each of the four, looked at in photographs at 1280 and 390 |
      the owner, 28 December (asks/2026-12-28-narratology.md); DR-527
    Status: open (28 Dec)
    How: the odds and the faculty are ChoiceWording's and the check's own; the line is Toasts.rolled's words, told by
      TalkQuestion among its lines; the question's title is QuestionTitle's (OR-12933)
    When: M22-gamma, Game

  @OR-13320 @P2 @requirement
  Scenario: A person sets the company a trial in a talk, and each way of meeting it is a row
    Wanted: "skill checks posable 'live' in conversation". `Riddle` puts a question with answers and one recall by a
      check; it stands twice in 3,502 topics, and no topic resolves a check. Wanted: `Riddle` widened so that any
      answer may be met by a check (`Answer lift "Lift it" by check(actor, athletics, dc_fair) "…" else "…"`), each
      row saying its faculty and its odds, the trial met once, its end a line of the talk and a fact the world keeps.
      Acceptance: one trial in a town's table met three ways by three faculties, a spec on each end, and the page at
      1280 and 390 | the owner, 28 December (asks/2026-12-28-talk-forms.md); DR-523
    Status: open (28 Dec)
    When: M23, Instruments then Game

  @OR-13322 @P2 @requirement
  Scenario: A faculty opens a thing to ask, and the talk says who noticed
    Wanted: "able to gate possible questions/interactions entirely". `noticed by` opens 74 things seen and no thing
      asked. Wanted: a topic `noticed by insight` (or by a craft, a tongue, a calling), offered only to a company
      with one who has it, with a line said of whoever noticed ("Wenna has seen that ledger hand before") the first
      time it is offered. Shut, it is no row. Acceptance: one topic a reader of the old script alone is offered, and
      a spec of a company with and without one | the owner, 28 December; DR-523
    Status: open (28 Dec)
    When: M23, Instruments then Game

  @OR-13323 @P2 @direction
  Scenario: A person holds the floor in their turn
    Wanted: an agenda on the other side of the talk. They ask before they answer (half of the first hour's people
      never ask anything); they set a trial before they trust; a word that misses costs patience, and a talk whose
      patience is spent is closed by them and opens again on a change of the world (DR-093). The facts are the
      talk's own and rules read them; no script of turns | the owner, 28 December; DR-523
    Status: open (28 Dec)
    When: M23, Game

