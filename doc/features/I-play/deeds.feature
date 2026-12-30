# I. Play › Character development, charms and the Book.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Undertakings done that become Deeds, with their skills, perks, recognition and duties

  Scenario: Deeds earned by thresholds of what is done
    Spec: test/small/deeds.test.ts
    In: deeds
    Test: are earned by thresholds of what is done, each said once, none for a fresh company

  @OR-6080 @P2 @requirement
  Scenario: Deeds as facts of the world, and legends earned by them
    Wanted: Deeds as facts of the world, and legends earned by them: deeds are read by the presentation
      (src/presentation/deeds.ts), so no rule can read them; a legend (The Fifth Expedition, Dragonslayer, Kingmaker…)
      is an ultra-perk held when its deed is done, changing how the world treats its holder | the perk design, 1
      December (doc/design/direction-2026-12-01-perks.md (archived: docs-prune-2026-12-28))
    Status: open (1 Dec)
    How: acceptance: a deed asserted as a fact when earned; one legend held by a fragment that has done its deed, its
      change seen in play
    When: M23, Game

  @OR-13057 @P3 @defect
  Scenario: The account of a life says how many fights it won
    Wanted: "You have won your first fight." was the account of a life that won three | impatient-presser-v3-9, P84,
      28 December; OR-12808 before it had "You have won a fight"
    Spec: test/small/deeds.test.ts
    In: deeds
    Test: are earned by thresholds of what is done, each said once, none for a fresh company
    Status: closed (28 Dec, goldstops-1229): "You have won three fights."
    When: M22-beta, Game

  @OR-13960 @P2 @direction
  Scenario: A catalogue of achievements, each the fantasy of one life and written down first as what it asks of the game
    Wanted: Achievements by territory, calling, standing, Atlas affinity, what was done in history, and extraordinary
      discovery. All seven deeds told today are numbers reached (src/presentation/deeds.ts: five fights won, eight
      places, a hundred coin). Each entry says three things: what the game must be able to do, what in play offers it,
      and what the world keeps that shows it was done | the owner, 30 December (asks/2026-12-30-achievements.md,
      DR-660)
    How: a page of the catalogue, two or three to each heading, every part marked as there (with the spec that proves
      it) or missing (with its row). OR-6080 comes first in code, since a deed no rule can read is evidence of
      nothing. Acceptance: one distinctive deed is held as a fact and told among the deeds, and somebody in the world
      answers to it; the hidden ones are named nowhere the player can look before they are done
    Status: open (30 Dec)
    When: M22-gamma, Game
