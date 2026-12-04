# III. Simulation › Bodies, health and death.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Other bodies and changed forms acting in the world as they are able

  @OR-7524 @P3 @requirement
  Scenario: A body swapped whole, as the SRD's magic jar: sheet, strength and face exchanged for a stated time
    Wanted: The broken pendant (the owner's sixth encounter, 4 December; data/generation/town/afoot.kyrt) swaps
      a member's body with a stranger's for a day. Today the swap is world facts alone: swapped, the day's end, the
      pedlar's tongue granted (deception) and the member's strength renounced (brawn), and the debt; the member's
      sheet, abilities and likeness are unchanged
    Status: open (5 Dec)
    How: a creature's body (physical scores, hit points, likeness, size) held apart from its mind (mental scores,
      skills, knowledge), and an exchange of bodies between two creatures with a duration, as magic jar's possession;
      the sheet and the page show whose body it is; acceptance: a spec where the swapped member's Strength is the
      stranger's until the day is up
    When: M22-beta, Instruments
