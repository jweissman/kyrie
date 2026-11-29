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
