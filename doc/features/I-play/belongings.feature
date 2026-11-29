# I. Play › The company.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Belongings with a history

  Scenario: is taken from in the pack, not the scene, for every client
    Spec: test/features/interface/fallen-pack.pin.test.ts
    In: a fallen companion's pack
    Test: is taken from in the pack, not the scene, for every client

  Scenario: an item has its history and maker, said when it is looked at, and a use beyond its numbers
    Wanted: an item has its history and maker, said when it is looked at, and a use beyond its numbers
    Toward: test/features/character/creation-and-checks.pin.test.ts (Character › Inventory with textual presence:
      it.todo)

  @OR-1203 @P2 @direction
  Scenario: Group configuration bonuses (Orsino's party formations and complementary roles) not carried…
    Wanted: Group configuration bonuses (Orsino's party formations and complementary roles) not carried into Kyrie
      clearly: a company's configuration grants named bonuses, first-class in the runtime, proved by Tethys's crew and
      taken back by Westernesse (a war-band's formation) | the owner, 26 November
      (doc/design/direction-2026-11-26-tethys.md)
    Status: open (26 Nov)
    How: a direction, with Tethys's next slice
    When: M22-beta, Instruments

  @OR-460 @P3 @requirement
  Scenario: The wonders met have no place in the Book
    Wanted: The wonders met have no place in the Book: a wonder's discovery is known and kept, but the Notes leave it
      out (they carry what still holds of the day's business, FH-25), so a player cannot look back over the wonders
      met. Wanted: the Book's own place for them, by the facts each wonder keeps (whence, how rare, what for) |
      OR-440, 24 Nov
    Status: open (24 Nov)
    When: M22-beta, Game
