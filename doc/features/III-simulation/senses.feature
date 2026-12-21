# III. Simulation › Perception, evidence and knowledge.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Senses with their reach, keenness and limits

  @OR-4021 @P3 @direction
  Scenario: Verify the existing character-specific perception in real play
    Wanted: Verify the existing character-specific perception in real play (owner's "M20 now" item 5)
    Status: open (29 Nov)
    Sources: the owner (as cited); re-heard by the asks audit of 29 Nov from the bankrupt batch, where it was AP-12
      (doc/architecture/record.md)
    When: re-heard, 29 Nov

  @OR-7755 @P2 @requirement
  Scenario: Light in degrees: pitch dark, partial, secondary and daylight
    Wanted: Light is one bit (benighted); partial and secondary light exist only in prose. The degrees modelled, each
      with its effects on a company | the oubliette's gap analysis (pit-1206), the owner's addendum of 6 December
    Status: open (7 Dec, register-1207)
    How: a fragment spec
    When: M22-beta, Game

  @OR-9740 @P2 @requirement
  Scenario: Seeing in the dark is not bearing a light
    Wanted: Seeing in the dark is not bearing a light: benighted (data/rules/core.kyr) reads only the capability of
      light, so a sight in the dark (darkvision, from a people, a perk, a spell or a potion) would light the
      oubliette's pit for others, Wenna answering a witchlight and Morrow hearing a light below, where none is shed.
      Wanted: a capability of sight in the dark beside light, benighted reading either, and what others see (a light
      shown, a fire smoked out) reading light alone; the oubliette played through with each, as a pin | The owner, 24
      December (asks/2026-12-24-encyclopedia-notes.md)
    Status: open (24 Dec)
    When: M22-beta, World

  @OR-9748 @P2 @direction
  Scenario: Coin on the resting page is a sense of the economy, drawn only where there is coin
    Wanted: Coin on the resting page is a sense of the economy, drawn only where the life holds currency: no purse, no
      figure; those born to more and better currency (the aristocrats) read it more finely, with richer instruments of
      it. The owner: "I'm tempted to avoid this but it seems important sometimes" | The owner's playtest, 24 December
      (asks/2026-12-24-playtest.md)
    Status: open (24 Dec)
    When: M22-beta, Game

  Scenario: tells the reek and not the mud in the dark, and both by a light
    Spec: test/small/senses-told.test.ts
    In: a line told by its sense
    Test: tells the reek and not the mud in the dark, and both by a light
