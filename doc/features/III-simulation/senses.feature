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
      (doc/architecture/register-archive.md)
    When: re-heard, 29 Nov

  @OR-7755 @P2 @requirement
  Scenario: Light in degrees: pitch dark, partial, secondary and daylight
    Wanted: Light is one bit (benighted); partial and secondary light exist only in prose. The degrees modelled, each
      with its effects on a company | the oubliette's gap analysis (pit-1206), the owner's addendum of 6 December
    Status: open (7 Dec, register-1207)
    How: a fragment spec
    When: M22-beta, Game
