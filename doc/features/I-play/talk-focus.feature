# I. Play › Conversation.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Conversation held to its focus

  Scenario: draws her topics alone, every one within reach over its pages, and her leave-taking on each
    Spec: test/features/interface/talk-focus.pin.test.ts
    In: Interface › A conversation held to its focus
    Test: draws her topics alone, every one within reach over its pages, and her leave-taking on each

  Scenario: says three things of a long answer in the talk, and the rest as Rudd is asked to go on
    Spec: test/features/interface/speech-in-turns.pin.test.ts
    In: Interface › Speech said in turns
    Test: says three things of a long answer in the talk, and the rest as Rudd is asked to go on

  Scenario: offers the asking at the place too, after the four, in the terminal as on the page
    Spec: test/features/interface/speech-in-turns.pin.test.ts
    In: Interface › Speech said in turns
    Test: offers the asking at the place too, after the four, in the terminal as on the page

  Scenario: tells what he does apart from what he says, a paragraph each
    Spec: test/features/interface/speech-in-turns.pin.test.ts
    In: Interface › Speech said in turns
    Test: tells what he does apart from what he says, a paragraph each

  Scenario: has Orym say the old woods in turns of three things, the five he said at once among them
    Spec: test/features/interface/speech-latch.pin.test.ts
    In: Interface › A turn says three things or fills five lines, whichever first
    Test: has Orym say the old woods in turns of three things, the five he said at once among them

  Scenario: has Aster tell where the woundwort grows in turns, each within the bounds
    Spec: test/features/interface/speech-latch.pin.test.ts
    In: Interface › A turn says three things or fills five lines, whichever first
    Test: has Aster tell where the woundwort grows in turns, each within the bounds

  Scenario: breaks a turn of four things into two, and of six lines into two, and restores neither
    Spec: test/features/interface/speech-latch.pin.test.ts
    In: Interface › A turn says three things or fills five lines, whichever first
    Test: breaks a turn of four things into two, and of six lines into two, and restores neither

  Scenario: shows a short list whole, with nothing folded
    Spec: test/talk-focus.test.ts
    In: what is said, as attention holds it
    Test: shows a short list whole, with nothing folded

  Scenario: shows three, folds the rest, and sets trading apart
    Spec: test/talk-focus.test.ts
    In: what is said, as attention holds it
    Test: shows three, folds the rest, and sets trading apart

  Scenario: asks of the lands beyond as one question, the next not yet heard
    Spec: test/talk-focus.test.ts
    In: what is said, as attention holds it
    Test: asks of the lands beyond as one question, the next not yet heard

  Scenario: asks of the country's word and the lands beyond as one question for news
    Spec: test/talk-focus.test.ts
    In: what is said, as attention holds it
    Test: asks of the country's word and the lands beyond as one question for news

  Scenario: asks first of the land the company has reason to ask about, and says which
    Spec: test/talk-focus.test.ts
    In: what is said, as attention holds it
    Test: asks first of the land the company has reason to ask about, and says which

  Scenario: puts first what the page leads them with, keeps what the last answer opened, and last what was asked
    Spec: test/talk-focus.test.ts
    In: what is said, as attention holds it
    Test: puts first what the page leads them with, keeps what the last answer opened, and last what was asked

  Scenario: puts first what the company has come to ask, say or settle, by what saying it does
    Spec: test/talk-focus.test.ts
    In: what is said, as attention holds it
    Test: puts first what the company has come to ask, say or settle, by what saying it does

  Scenario: makes room for an answer owed
    Spec: test/talk-focus.test.ts
    In: what is said, as attention holds it
    Test: makes room for an answer owed

  Scenario: keeps the stay order out of what can be said
    Spec: test/talk-focus.test.ts
    In: what is said, as attention holds it
    Test: keeps the stay order out of what can be said

  Scenario: puts a refused reply after the replies that can be taken
    Spec: test/talk-focus.test.ts
    In: what is said, as attention holds it
    Test: puts a refused reply after the replies that can be taken

  @OR-1463 @P2 @requirement
  Scenario: Stopped for, the old woman's riddle is the engaged frame (OR-177), but since a thing's acts…
    Wanted: Stopped for, the old woman's riddle is the engaged frame (OR-177), but since a thing's acts are its own
      page's (OR-1295) the page leads with the riddle's row, and her three answers are a tap away on its page, not
      drawn together as the frame | the World builder's mend of main's reds, 27 November
      (test/features/pleasure/the-old-womans-riddle.pin, re-pinned to the riddle's page)
    Status: open (27 Nov)
    How: a requirement, the frame's (Copilot's): an engaged frame opens on its engagement's page, or draws its acts as
      the scene's; acceptance: the pin's page case reads her answers first from the scene itself
    When: M22-beta, Game

  @OR-424 @P2 @requirement
  Scenario: Reflection: a bounded act (gathering one's thoughts, study, a long rest) by which evidence the…
    Wanted: Reflection: a bounded act (gathering one's thoughts, study, a long rest) by which evidence the character
      holds joins into an insight, a hypothesis or a connection, and a way for other self-directed acts; not every
      inference needs it, and it is never an endlessly repeatable clue button (the owner and a cold play, 25
      November). For beta: one combination of evidence producing one insight by reflection, the Atlas showing the
      knowledge opportunity before and after, truthful across headless walks and the page | the owner's playtest and a
      cold play, 25 Nov
    Status: open (25 Nov)
    When: M22-beta, Game, language

  @OR-1338 @P3 @direction
  Scenario: A conversation's experience is told by the skill and the one asked ("experience
    Wanted: A conversation's experience is told by the skill and the one asked ("experience: persuasion with Wat"),
      not as the deed: a past-tense deed in the author's words ("talked Wat round") needs a field the Topic carries,
      or a rule | The lead's review of OR-1337, 27 November
    Status: open (27 Nov)
    When: M22-beta, authoring

  @OR-674 @P3 @requirement
  Scenario: Talk that moves its speaker ends the conversation, and its label does not say so
    Wanted: Talk that moves its speaker ends the conversation, and its label does not say so: "Ask Varnish to come and
      look at the river wall" sends him to the ladder and the talk is over, which is right, but the player learns it
      only after (the Going Bank's friction). Wanted: such a topic's label, or what follows it, says that the speaker
      goes | doc/adventures/the-going-bank/friction.md
    Status: open (25 Nov)
    When: M22-beta, Game
