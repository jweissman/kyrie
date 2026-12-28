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

  @OR-13004 @P2 @requirement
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
      the owner, 28 December (asks/2026-12-28-narratology.md); DR-503
    Status: open (28 Dec)
    How: the odds and the faculty are ChoiceWording's and the check's own; the line is Toasts.rolled's words, told by
      TalkQuestion among its lines; the question's title is QuestionTitle's (OR-12933)
    When: M22-gamma, Game

