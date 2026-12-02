# III. Simulation › Skills, tools, craft and mechanisms.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Instruments with their own controls, without every thing modelled in three dimensions

  @OR-7200 @P1 @requirement
  Scenario: An instrument is another way into the same authoritative actions, never a second action system
    Wanted: An instrument is another way into the same authoritative actions, never a second action system: An
      instrument (the sky, the Tarot, figures, a wheel of class emblems) is an alternative visual means of exploring
      and selecting the available actions; it never offers a gameplay action without a corresponding authoritative
      row, and hovering, soft committing or committing in it is the same semantic operation as through the menu | the
      owner, 2 December (doc/design/direction-2026-12-02-grammar.md)
    Status: open (2 Dec)
    How: every instrument's targets derived from the engine's rows, its commit the row's command; a spec over every
      instrument that no target lacks a row
    When: the grammar of the interface, filed 2 Dec
