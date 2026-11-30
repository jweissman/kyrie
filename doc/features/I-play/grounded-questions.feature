# I. Play › Conversation.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Questions asked on grounds

  Scenario: offers the mill only once it is heard of, and says who told it
    Spec: test/features/choice/grounded-questions.pin.test.ts
    In: Choice › A question asked on grounds
    Test: offers the mill only once it is heard of, and says who told it

  Scenario: writes the reference game's questions with their grounds in their conditions
    Spec: test/features/choice/grounded-questions.pin.test.ts
    In: Choice › A question asked on grounds
    Test: writes the reference game's questions with their grounds in their conditions

  Scenario: says where what was known from the first came from
    Spec: test/features/choice/grounded-questions.pin.test.ts
    In: Choice › A question asked on grounds
    Test: says where what was known from the first came from

  Scenario: asks nothing unheard of of any life creation offers on the reference seed
    Spec: test/first-town-grounds.test.ts
    In: a fresh life's first town
    Test: asks nothing unheard of of any life creation offers on the reference seed
