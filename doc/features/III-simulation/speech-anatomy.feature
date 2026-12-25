# III. Simulation › Speech and social action.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: A word said with its proposition, listener, grounds, manner and the resistance it meets

  @OR-7758 @P2 @requirement
  Scenario: An Event's quoted speech marked as speech
    Wanted: The engine does not mark an Event's quoted speech as speech, so a script cannot give the threat's words to
      Morrow; quoted words carry their speaker | the oubliette's gap analysis (pit-1206)
    Spec: test/small/told-typed.test.ts
    In: what came of an act, typed
    Test: keeps each event speaker even when words coincide and the stage direction quotes a sign
    Status: closed (25 Dec, triage-1225): an Event's line takes its speaker (`"Wait." said by nell`; Kyr.ohm's
      EventBy), and the line is typed speech with the one who said it (RuleWords.parted). On a fragment one Event says
      the same words by two people with a line between that quotes a sign: the first is Nell's speech, the last
      Robin's, and the line between is the event's own, with no speaker · before: open (7 Dec, register-1207)
    How: a fragment spec
    When: M22-beta, Instruments
