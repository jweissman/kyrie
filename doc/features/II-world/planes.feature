# II. World › The land.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: The planes

  Scenario: Every outer plane under a law
    Spec: test/small/planar-laws.test.ts
    In: the planes' laws and Plane Shift
    Test: puts every outer plane under a law, the Abyss, Nirvana and the Mount of the Exalted among them

  @GT-01 @P1 @requirement
  Scenario: Every plane differs in play
    Wanted: Every plane differs in play: an inner plane's law has an ambient effect by its element, per round in a
      fight and per watch out of one, through the ordinary damage pipeline (Fire burns; Water drowns without
      water-breathing; the Negative drains, stopped by death ward; the Positive heals, with an overload; Earth to be
      judged); the outer planes keep their spell DC and gain whatever SRD trait is cheap to make real. Today a law is
      read only in combat and is ±1 spell DC; Earth, Water, Positive and Negative have none
    Status: open · progress (17 Nov)
    How: every inner plane has a law, and a law's onTurnEnd runs at the end of each turn in a fight (PlaceLaws) and
      each watch out of one on the company (PlaneLaws), through the damage pipeline: the Fire 1 fire (fireproof stops
      it), the Water 1 cold (waterproof), the Negative 1 necrotic (protected, darkproof), the Positive heals 1; the
      Earth judged (no harm, +1 DC), the Air no harm. The Water's ward is in the hand catalogue (17 Nov): the cold
      ward technique (data/catalog/abilities.json, waterproof on the world clock for two hours) granted by the
      sealskin ward focus (items/wonders.json), as the fire ward by the copper focus; waterproof persists past a fight
      as fireproof does (conditions.json); ledgered (status:waterproof, play-validated). test/small/planar-laws, run:
      pass. No world places the sealskin focus yet (an author's Item … is cold_ward_focus, or a seller). Death Ward
      (17 Nov, later, srd-proving-cases.md case 8): the SRD's wards, necrotic harm wholly turned and no level drained
      (a new `drain` save kind: an enervate at the warded is told as an immunity), so the Negative's law does nothing
      to the warded; Orsino's +5 death save kept; test/death-ward (2, mutation: the old ward fails both),
      test/small/planar-laws (the Negative warded). Its spell is unchanged (second level, three turns), so it wards a
      fight, not a watch. Not done: drowning (no breath rule), the Positive's overload, the outer planes' alignment
      traits (no Westernesse rule for alignment), Death Ward lasting a watch (its spell's own slice: its level moves
      every Life cleric's draws)
    When: M21, rules

  @GT-03 @P1 @requirement
  Scenario: The tour as specs
    Wanted: The tour as specs: a catalog census (every plane has a law, every inner law an element, every element
      resistible by something in the catalog); a tiny world with the canon installed, one case per plane, asserting
      the law, the harm landing and a matching ward stopping it, on seeded dice; one integration case through a
      generated world and the House of Doors
    Status: open · progress (17 Nov)
    How: test/small/planar-laws (8, run: pass) holds the census (every inner law, its element, and an ability in the
      catalogue warding each harmful element: cold's since 17 Nov, the cold ward), an hour on each inner threshold,
      two wards stopping their law, the sealskin focus's cold ward stopping the Water's, a fight in the Fire, and
      Plane Shift. Since (17 Nov, later): the Abyss (−1 spell DC), Nirvana (+1) and the Mount of the Exalted (+1)
      under laws of their own (data/catalog/conditions.json plane_abyss/nirvana/exalted, Kyr's; data/imbar/outer.kyr),
      and the spec holds every one of the twelve outer planes under a law (mutation: the Abyss's law taken out fails
      it). Not done: the integration case through a generated world and the House of Doors
    When: M21, rules

  @OR-3402 @P2 @requirement
  Scenario: Each plane an entry worth reading: its land, its order, its weather, its people and its law
    Wanted: The planes are a threshold and a law (data/imbar/planes.kyr, outer.kyr): the encyclopedia's planes have a
      median of 16 words (scripts/encyclopedia-census.ts), Imbar 11. Orsino's planes carry what each is
      (planeModifiers: terrain, order, alignment, domain, weather, its people, and a global effect such as a spell's
      duration lengthened), three of ten executable and none read. Migrate them by proof slices into Kyr facts the
      world holds (a plane's terrain, weather and people; its effect where play can meet it), and let the
      encyclopedia read them: what the plane is like, how it is reached, what it does to whoever stands in it, which
      peoples came out of it (now said), and which legends point there
    Status: open (29 Nov)
    How: an Orsino migration (data/sources/orsino/registry.json, family plane): a Kyr fact per field the world can
      hold, a law per effect play can meet; the census's planes median above 60 words
    When: M22-beta, World
