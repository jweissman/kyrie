# III. Simulation › Living things and their ecology.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Beasts with homes, territories, food and hours of their own

  Scenario: A beast denned where it lives, varied by its country
    Spec: test/natural-history.test.ts
    In: natural history
    Test: dens a beast written into animals.json where it lives, varied by its country, made as all are

  @OR-13299 @P3 @direction
  Scenario: Each terrain has its cycle of spells, things and beasts
    Wanted: What a country is made of shows in what is cast, carried and met there. For each terrain (forest, coast, fen, fell, frost, desert) a cycle of the same few places: a ward against the land's own harm (in the desert, protection from daylight), a way of travelling it, a weapon of it, a thing worn, and a beast at each of three strengths. Written as one table by terrain and place in the cycle, so that a gap is seen, and drawn into that country's shops, books, hoards and wilds. Begun by a table of what there is already | the owner, 28 December (asks/2026-12-28-six-things-to-investigate.md, DR-511)
    Status: open (28 Dec)
    When: M22-gamma, Game
