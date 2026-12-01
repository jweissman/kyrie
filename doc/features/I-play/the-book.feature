# I. Play › Character development, charms and the Book.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: The Book that grows to hold skills, abilities, perks, knowledge, a company and distinctions

  Scenario: holds each bond in the book's bonds, the screen's rows every client draws on the character's page
    Spec: test/small/town-standing.test.ts
    In: the path to companionship with the first town
    Test: holds each bond in the book's bonds, the screen's rows every client draws on the character's page

  Scenario: say a person by one word, their wealth read from their purse, which changes when the coin does
    Spec: test/small/town-natures.test.ts
    In: the natures of the first town's people
    Test: say a person by one word, their wealth read from their purse, which changes when the coin does

  Scenario: sets the character as a statblock: a small likeness, the qualities in one line, three columns of small type
    Spec: test/features/interface/backstage-owns-the-page.pin.test.ts
    In: Interface › The backstage owns the page
    Test: sets the character as a statblock: a small likeness, the qualities in one line, three columns of small type
