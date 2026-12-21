# III. Simulation › Bodies, health and death.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Death that leaves a body, belongings, debts, grief and loose ends

  Scenario: The death page names the act the player pressed: a stand, not a wait
    Spec: test/small/stand-witness.test.ts
    In: a warned threat answered by standing
    Test: fallen standing, the death page names the stand, not a wait
    Sources: OR-8042 (cold play wanderer-1, 8 Dec)

  @OR-4009 @P3 @direction
  Scenario: A party's end continues as a relative
    Wanted: A party's end continues as a relative (the brother) in the same world, as it was, not a reload
      (doc/design/ten-star-ideas.md (archived: docs-prune-2026-12-28))
    Status: open (29 Nov)
    Sources: the owner (as cited); re-heard by the asks audit of 29 Nov from the bankrupt batch, where it was TS-03
      (doc/architecture/register-archive.md)
    When: re-heard, 29 Nov

  @OR-4017 @P3 @direction
  Scenario: Remains as entities
    Wanted: Remains as entities (the owner, 19 November: "there needs to be a clear corpse entity if you're going to try
      to rez/raise/reanimate something"): a creature slain leaves a body in the world (its kind, who it was, when, where
      and by whom), so that raise, reanimate, speak with, preserve, bury, loot, carry and find are acts on one thing.
      Today members carry slain() and are buried (data/rules/care.kyr) and Restore raises them; a foe is only
      dead(group) and aftermath's felled record, no body. SRD: Raise Dead E1 and Resurrection E2 on members; Animate
      Dead (effect.summon), Speak with Dead (effect.contact), Gentle Repose (no subject) blocked for want of one; CB-25
      (carrying the fallen) and T24-09 touch it. Smallest slice: a slain individual a `remains` entity at its place with
      its kind and identity; Speak with Dead or Gentle Repose its first proof
    Status: open (29 Nov)
    Sources: the owner (as cited); re-heard by the asks audit of 29 Nov from the bankrupt batch, where it was SR-05
      (doc/architecture/register-archive.md)
    When: re-heard, 29 Nov

  @OR-7343 @P2 @direction
  Scenario: The fiction almost never kills the whole company
    Wanted: There is always a way, even if very difficult: a wipe from the fiction (a trap, a curse, a fall, a verdict)
      should be rare and almost never used; the fiction wounds, takes, strands and costs, and combat is the honest
      system that kills irreversibly. A doctrine for authors and a lint for what scripts may do | the owner, 3 December
    Status: open (3 Dec)
    How: a direction kept whole: a census of every authored outcome that ends a life outside a fight, each justified
      or turned into a cost the company survives
    When: M22-beta, World
