# III. Simulation › Commerce, property and livelihoods.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Land, workshops, houses, ships and other holdings got and kept

  @OR-8622 @P1 @direction
  Scenario: One company core in both worlds: a free company and a safe-house from the start
    Wanted: Every life begins with what a free company needs and a safe-house to grow (a barracks, a church, a grand
      estate), with a retinue, allies and entourage in regiments, and close lieutenants as its staff or officers; an
      aristocrat begins with an estate and much more; Westernesse and Tethys play this core alike, each by its own
      words (OR-8615, OR-8617, OR-8621) | the owner, 15 December (asks/2026-12-15-tethys-company-rail.md (archived: docs-decisions-2026-12-28))
      Archaeology (21 Dec, A09, E11): the safe-house becomes what the company does in it (a guildhall, barracks,
      laboratory, workshop, church, academy or estate), each a productive institution that transforms resources and
      opens processes, never a cosmetic upgrade; owning it carries upkeep and risk, not a daily gold award | the
      owner's archaeology, 21 December (asks/2026-12-16-archaeology.md, A09, E11).
    Status: open (15 Dec)
    When: M22-beta, Game

  @OR-8647 @P2 @direction
  Scenario: One place tree, containment only
    Wanted: The owner, 9 December: one place tree for navigation and containment, "containment ONLY", kept apart from
      adjacency and reachability; OR-8128 (the hex at once) and OR-8132 (nested containment) built on it, not apart.
      After beta | the owner, 9 December (asks/2026-12-09-campaign-structure.md (archived: docs-decisions-2026-12-28)); unticketed until the lead's
      spin-down review of 15 December
    Status: open (15 Dec)
    When: after M22-beta

  @OR-8648 @P2 @direction
  Scenario: Standing commitments
    Wanted: The owner, 9 December, "potentially the most important investment": standing commitments, a company's
      undertakings that persist and recur (a stipend, a patrol, a vow), kept by the world and read by play. After beta
      | the owner, 9 December (asks/2026-12-09-campaign-structure.md (archived: docs-decisions-2026-12-28)); unticketed until the lead's spin-down review
      Archaeology (21 Dec, F01, C08): one common process: an undertaking belongs to an actor or an institution,
      advances on the world's clock under a policy, and can be observed or interrupted; a vow, a patrol, a research
      programme and a military expedition share it, and so does an adversary's plan | the owner's archaeology, 21
      December (asks/2026-12-16-archaeology.md, F01, C08).
    Status: open (15 Dec)
    When: after M22-beta

  @OR-10791 @P3 @direction
  Scenario: Coin put into a temple
    Wanted: A person can invest in a temple or a shrine as in a house: coin given to a purpose, and what it does
      seen there afterwards. Today an offering's coin only lies at the shrine (OR-2523) | the owner, 29
      November, of Orym: "I wish I could invest in her temple"; found in the transcripts and never filed
      (asks/2026-12-23-found-in-transcripts.md)
    Status: open (28 Dec)
    When: M23, Game
