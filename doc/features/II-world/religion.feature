# II. World › Institutions.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Religion and devotion

  Scenario: carries the coin of a gift whole to the shrine's purse, and of a repair to its fabric
    Spec: test/small/town-standing.test.ts
    In: the path to companionship with the first town
    Test: carries the coin of a gift whole to the shrine's purse, and of a repair to its fabric

  Scenario: mends the thatch a few hours after it is paid for, as anyone at the shrine sees
    Spec: test/small/town-standing.test.ts
    In: the path to companionship with the first town
    Test: mends the thatch a few hours after it is paid for, as anyone at the shrine sees

  Scenario: lights the lamp with oil given, which a provider esteems
    Spec: test/small/town-standing.test.ts
    In: the path to companionship with the first town
    Test: lights the lamp with oil given, which a provider esteems

  Scenario: raises her once for the observance kept at the shrine's own altar
    Spec: test/small/town-standing.test.ts
    In: the path to companionship with the first town
    Test: raises her once for the observance kept at the shrine's own altar

  Scenario: finds the bell under the stones, and hangs it again given back, a cause taken up
    Spec: test/small/town-standing.test.ts
    In: the path to companionship with the first town
    Test: finds the bell under the stones, and hangs it again given back, a cause taken up

  Scenario: rings the bell over a member once it hangs and she is warm, the god's favour asked for nothing
    Spec: test/small/town-standing.test.ts
    In: the path to companionship with the first town
    Test: rings the bell over a member once it hangs and she is warm, the god's favour asked for nothing

  Scenario: Every god of the pantheon has its own epithet
    Spec: test/small/shrine-named.test.ts
    In: a god's title
    Test: is its own epithet, for every god of the pantheon

  @WB-04 @P3 @direction
  Scenario: The ten-year present history
    Wanted: The ten-year present history: countries affecting one another (rivalry, migration, trade, war, belief)
      before more local lore
    Status: open (18 Nov)
    When: M22, lead

  @OR-2523 @P2 @requirement
  Scenario: An offering's coin kept by the shrine it is left at
    Wanted: The coin of an offering at an altar (devotion's make_offering) goes to the shrine it is left at, its
      keeper's purse or its fabric, as a gift to the first town's shrine does: today it leaves the world | OR-2520
    Status: open (29 Nov)
    How: acceptance: make_offering's coin found whole in the shrine's keeping, in a fragment on the devotion's horizon
    When: M22-beta, World

  @OR-7425 @P2 @direction
  Scenario: Three pantheons, each a people's, not one for the world
    Wanted: The world holds several pantheons, each the faith of the peoples whose culture it is: a Greek one, an
      Oriental one and the Celtic one the catalog holds now (data/catalog/religion.json, 34 gods from Orsino). A
      shrine belongs to one god of one pantheon; a person's faith is their people's unless their life says otherwise;
      every god is named by its own epithet in its own tongue's voice. The pantheons are tables, in Deem, not lists
      in code | the owner, 4 December ("we need to accept that there will be a few different pantheons: a Greek one,
      an Oriental one and the Celtic one for now")
    Status: open (4 Dec)
    How: acceptance: two settlements of different peoples in one drawn world keep shrines of different pantheons,
      and a member's faith reads from their people; shrine-named's epithet pin holds for every pantheon
    When: M22-beta, World

  @OR-7426 @P2 @requirement
  Scenario: How religious a person is, read from who they are, and answered by the world
    Wanted: A person's religiosity read from their persona (faith, philosophy, and the pair of faith with their
      next highest word: fervor, devotion, piety, devoutness, conscience …, data/generation/tables/persona.json
      personaMystery), never declared: the devout answer an offering, a desecration, a vow kept or broken more
      strongly than the indifferent, and say so in their own words | the owner, 4 December ("build out our
      expectations for religiosity and fervor/enthusiasms/rapture … into feature pins of different kinds")
    Status: open (4 Dec)
    How: acceptance: in a fragment on the devotion's horizon, the same act at a shrine moves a devout keeper's regard
      more than an indifferent one's, the difference read from their persona's facts
    When: M22-beta, Game

  @OR-7427 @P2 @requirement
  Scenario: Fervor rises and falls: a crowd's enthusiasm as a state of the world
    Wanted: Fervor as a measure of a place's people, raised by a feast, an observance, a miracle seen or a cause
      taken up, falling over days; while it is high, acts open that are not there otherwise (a rally, a procession,
      a crowd that follows), and the place reads differently. Enthusiasms other than faith (a fair, a contest, a
      song) use the same measure | the owner, 4 December
    Status: open (4 Dec)
    How: acceptance: a feast kept at the first town's shrine raises the green's fervor, a rally is offered while
      it lasts, and it is gone in its days; replayed by semantic id
    When: M23, Game and World

  @OR-7428 @P3 @direction
  Scenario: Rapture: the rare experience of the holy, earned and kept
    Wanted: Rapture as a rare, singular experience (a vision at a holy place, an oracle answering, the god's
      favour felt), open only to the devout or the prepared, at most a few times a life, leaving something kept:
      a sense, a word known for sure, a vow. A wonder of the spirit, as the great instruments are of knowledge | the
      owner, 4 December
    Status: open (4 Dec)
    How: a direction; first one rapture proved in the reference game, at the first town's shrine or the deep's
      oldest room, with its keeping witnessed
    When: M23, Game

  @OR-7429 @P2 @requirement
  Scenario: The portraits used broadly: gods, heroes, concepts, and Nobody for a person not known
    Wanted: The owner's portraits (assets/portraits, 1,322) used beyond people met. Gods and heroes each have a
      likeness or an emblem; concepts (the tarot's, the encyclopedia's) have the epigraph portraits, each paired with
      its line by the same name (data/generation/tables/epigraphs.json: people, wheel, silver … nobody, sphinx, lion);
      and "nobody" (Noman, Book IX) is the likeness of a person the character knows nothing about, and the library's
      placeholder, never a stranger's borrowed face | the owner, 4 December ("it would be nice to use the portraits
      more broadly … 'Nobody' could be a nice placeholder entry in the library, but also used when the engine doesn't
      think the player knows anything about a person")
    Status: open (4 Dec): the 41 epigraph portraits are all in assets/portraits by their epigraph's name; gods have
      almost none (an Aphrodite sprite), so the pantheons want likenesses chosen from the corpus or commissioned
    How: acceptance: a person whose name and face the character has not learned is drawn with nobody's likeness on
      every client; the encyclopedia's placeholder is nobody's; every god of a pantheon has a likeness or an emblem
      (a census, held only to fall)
    When: M22-beta, Game

  @OR-7435 @P3 @requirement
  Scenario: A shrine drawn whole by a Deem template
    Wanted: faith.json's shrineForm, shrineLook, shrineSeat, shrinePractice, shrineHistory and localCult are composed
      by hand in src/world/region-faith.ts:37-55; a `shrine` template makes the shrine whole (its form, look, seat,
      practice, history and cult), so the workbench can sample it and the World stream can enrich it | the Deem clearing-house, 4 December (doc/architecture/audits/deem-content-2026-12-04.md (archived: docs-compact-2026-12-28))
    Status: open (4 Dec)
    How: the template beside the TS first, keyed as the TS draws, so no world moves; then the TS retired
    When: M22-beta, World
