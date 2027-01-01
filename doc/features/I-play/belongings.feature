# I. Play › The company.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Belongings with a history

  @OR-11102 @P1 @requirement
  Scenario: What a led life meets is read every night, a stage after placed (OR-11102)
    Spec: test/met-night.test.ts
    In: what led lives meet, read every night
    Test: fails a night on which lives meet fewer kinds or walk more, by more than a tenth, and names which
    Status: closed (29 Dec, turned-back-1): the night of 29 December was red for its sites alone, 2 where 4.5 was kept,
      and said so on its error stream only. A reading short is said under the table now, in the log and on the summary
      (Shortfall). Its sites were counted by the first word of a place's id: a town was one with the crypt and the deep
      under it, and each room of a story's own a site. By the map the middle life stood in 4 towns and sites on 25, 26
      and 27 December, where the old count said 14.5, 16 and 17, and in 3 on 28 and 29, where it said 7.5 and 2: the
      wood lay on the way down of twelve lives, and of six since the way is by the village's own church (DR-510)

  Scenario: Oil prepared in daylight lasts until the company needs its lantern
    Spec: test/small/given-named.test.ts
    In: a thing given
    Test: keeps the oil ready in daylight and burns it when the company enters the dark

  Scenario: A light is put out for good in the pack of whoever carries it, and is no row of the place's (OR-12932)
    Spec: test/small/pack-alight.test.ts
    In: the pack in the dark
    Test: puts it out there, by day as in the dark, and never among the place's own
    Sources: DR-501
    Status: closed (28 Dec, gate-1228). "Put out your light for good" spends the light, is seldom wanted, and was a row on
      103 pages of the 164 of four first hours. A flame borne is in the pack by day too, out and kept for the dark, and a
      lantern has the act on its own row

  Scenario: Legendary staves and elite weapons can be found and equipped
    Spec: test/item-gaps.test.ts
    In: what the item audit found the runtime left undone
    Test: lets characters equip distinct legendary staves and higher-value elite weapons

  Scenario: New legendary weapon effects resolve on a hit
    Spec: test/item-gaps.test.ts
    In: what the item audit found the runtime left undone
    Test: executes each new weapon hook when a real attack hits

  Scenario: Staff of Mercy strengthens a cleric's healing
    Spec: test/item-gaps.test.ts
    In: what the item audit found the runtime left undone
    Test: lets the Staff of Mercy strengthen a cleric's actual healing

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
      (doc/design/direction-2026-11-26-tethys.md (archived: docs-prune-2026-12-28))
      Archaeology (21 Dec, B09): a formation first as a set of protections, attack preferences, reactions and orders,
      needing no spatial grid | the owner's archaeology, 21 December (asks/2026-12-16-archaeology.md, B09).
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

  Scenario: raises a quality by one carried and by two worn, and lends its technique in a fight, once a day at a cost
    Spec: test/features/character/the-black-cards.pin.test.ts
    In: Character › The black cards
    Test: raises a quality by one carried and by two worn, and lends its technique in a fight, once a day at a cost

  Scenario: is learnt carried three days: what it raises is raised for good, once
    Spec: test/features/character/the-black-cards.pin.test.ts
    In: Character › The black cards
    Test: is learnt carried three days: what it raises is raised for good, once

  Scenario: the Masked Heart: a coin a day, none will follow, and no grudge outlasts the company's leaving
    Spec: test/features/character/the-black-cards.pin.test.ts
    In: Character › The black cards
    Test: the Masked Heart: a coin a day, none will follow, and no grudge outlasts the company's leaving

  Scenario: the Horned Bride: she eats twice, none who sees her yields, and she keeps the watch
    Spec: test/features/character/the-black-cards.pin.test.ts
    In: Character › The black cards
    Test: the Horned Bride: she eats twice, none who sees her yields, and she keeps the watch

  Scenario: the Bonfire: a fever, it will not be hidden, and it burns in the dark
    Spec: test/features/character/the-black-cards.pin.test.ts
    In: Character › The black cards
    Test: the Bonfire: a fever, it will not be hidden, and it burns in the dark

  Scenario: the Bonfire's light kept from the first frame of a life made through creation
    Spec: test/features/character/standing-commoner.pin.test.ts
    In: Character › The commoner lives in the engine
    Test: keeps the Bonfire's light from the first frame of a life made through creation, and never wants for it

  Scenario: the Sun: never benighted, and never unseen
    Spec: test/features/character/the-major-arcana.pin.test.ts
    In: Character › The Major Arcana
    Test: the Sun: never benighted, and never unseen

  Scenario: the Hermit: alone, the hidden is seen; and a third companion is turned away
    Spec: test/features/character/the-major-arcana.pin.test.ts
    In: Character › The Major Arcana
    Test: the Hermit: alone, the hidden is seen; and a third companion is turned away

  Scenario: Strength: a beast lets you be, and you never strike first at one
    Spec: test/features/character/the-major-arcana.pin.test.ts
    In: Character › The Major Arcana
    Test: Strength: a beast lets you be, and you never strike first at one

  Scenario: the Hierophant: a shrine kept as kin, with no offering; and a vow of peace
    Spec: test/features/character/the-major-arcana.pin.test.ts
    In: Character › The Major Arcana
    Test: the Hierophant: a shrine kept as kin, with no offering; and a vow of peace

  Scenario: the Fool: lands on their feet, and never learns a place
    Spec: test/features/character/the-major-arcana.pin.test.ts
    In: Character › The Major Arcana
    Test: the Fool: lands on their feet, and never learns a place

  @OR-6237 @P3 @requirement
  Scenario: The Fool's card holds the first part of its gift; the design's further part waits
    Wanted: The Fool's card is dealt on what it does today; the design's gift, Blessed Beginnings (a first visit
      offers one more chance encounter: an Explore… draw, OR-1200's lottery); the card is dealt on the gift it has
      today (dexterity carried, a hand laid down at a card table) is not built and not said on the card. Wanted: it
      built in data/rules/arcana.kyr, then said on the card's Gift line, with a fragment case | the tarot-1201
      builder, 1 December (the perks' design, perkdesign-1201, the Major Arcana)
    Status: open (1 Dec)
    How: a rule of the card, then its words in charm.arcanum.gift
    When: M22-beta, Game

  @OR-6238 @P3 @requirement
  Scenario: The Magician's card waits on its engine work and is not dealt
    Wanted: The Magician's card (data/catalog/items/arcana.json, arcanum_magician) is in the catalog but not dealt at
      the making: its gift (Any mundane thing you carry stands in for a spell's component or a device's part) and its
      drawback (Each casting uses up a thing you carry) is not Kyr's yet. The engine it touches: a component's
      requirement read through the capability; a casting's cost an item (OR-6087). Wanted: the half written in
      data/rules/arcana.kyr, its charm.arcanum.unbuilt cleared, and a fragment case in
      test/features/character/the-major-arcana.pin.test.ts showing it change play | the tarot-1201 builder, 1
      December (the perks' design, perkdesign-1201, the Major Arcana)
    Status: open (1 Dec)
    How: the forbidden Arcana's machinery at a gentler price (core's renounced and spares, arcana.kyr's cardGrants
      and cardWithholds) where it reaches; the rest blocked by OR-6087 or the row the engine column names
    When: M22-beta, Game

  @OR-6239 @P3 @requirement
  Scenario: The High Priestess's card waits on its engine work and is not dealt
    Wanted: The High Priestess's card (data/catalog/items/arcana.json, arcanum_priestess) is in the catalog but not
      dealt at the making: its gift (You see what is to be learned from the first, and what is withheld shows as
      withheld) is not Kyr's yet. The engine it touches: Reach knowledge (OR-6073); the grey shade (OR-6087);
      deception withheld (withheld(company, deception)), pass_off refused. Wanted: the half written in
      data/rules/arcana.kyr, its charm.arcanum.unbuilt cleared, and a fragment case in
      test/features/character/the-major-arcana.pin.test.ts showing it change play | the tarot-1201 builder, 1
      December (the perks' design, perkdesign-1201, the Major Arcana)
    Status: open (1 Dec)
    How: the forbidden Arcana's machinery at a gentler price (core's renounced and spares, arcana.kyr's cardGrants
      and cardWithholds) where it reaches; the rest blocked by OR-6087 or the row the engine column names
    When: M22-beta, Game

  @OR-6240 @P3 @requirement
  Scenario: The Empress's card waits on its engine work and is not dealt
    Wanted: The Empress's card (data/catalog/items/arcana.json, arcanum_empress) is in the catalog but not dealt at
      the making: its drawback (What you make flourish withers if you are gone from it more than a few days) is not
      Kyr's yet. The engine it touches: nextMeal pushed half a day at each meal (needs.kyr); a clock on what she
      tends (OR-6087). Wanted: the half written in data/rules/arcana.kyr, its charm.arcanum.unbuilt cleared, and a
      fragment case in test/features/character/the-major-arcana.pin.test.ts showing it change play | the tarot-1201
      builder, 1 December (the perks' design, perkdesign-1201, the Major Arcana)
    Status: open (1 Dec)
    How: the forbidden Arcana's machinery at a gentler price (core's renounced and spares, arcana.kyr's cardGrants
      and cardWithholds) where it reaches; the rest blocked by OR-6087 or the row the engine column names
    When: M22-beta, Game

  @OR-6241 @P3 @requirement
  Scenario: The Emperor's card waits on its engine work and is not dealt
    Wanted: The Emperor's card (data/catalog/items/arcana.json, arcanum_emperor) is in the catalog but not dealt at
      the making: its gift (Once a day, one order to anyone of lesser station present, and it is obeyed) and its
      drawback (You can neither take a commoner's work nor ask a favour) is not Kyr's yet. The engine it touches: an
      act requiring the capability, compared by station (station.kyr); a command point; work_keep and favours
      refused. Wanted: the half written in data/rules/arcana.kyr, its charm.arcanum.unbuilt cleared, and a fragment
      case in test/features/character/the-major-arcana.pin.test.ts showing it change play | the tarot-1201 builder, 1
      December (the perks' design, perkdesign-1201, the Major Arcana)
    Status: open (1 Dec)
    How: the forbidden Arcana's machinery at a gentler price (core's renounced and spares, arcana.kyr's cardGrants
      and cardWithholds) where it reaches; the rest blocked by OR-6087 or the row the engine column names
    When: M22-beta, Game

  @OR-6242 @P3 @requirement
  Scenario: The Lovers's card waits on its engine work and is not dealt
    Wanted: The Lovers's card (data/catalog/items/arcana.json, arcanum_lovers) is in the catalog but not dealt at the
      making: its gift (One companion shares your hit points and what you know) and its drawback (That companion's
      death is yours, unless a deed breaks the bond) is not Kyr's yet. The engine it touches: shared hit points
      between two members (OR-6087); knows shared; death bound to death. Wanted: the half written in
      data/rules/arcana.kyr, its charm.arcanum.unbuilt cleared, and a fragment case in
      test/features/character/the-major-arcana.pin.test.ts showing it change play | the tarot-1201 builder, 1
      December (the perks' design, perkdesign-1201, the Major Arcana)
    Status: open (1 Dec)
    How: the forbidden Arcana's machinery at a gentler price (core's renounced and spares, arcana.kyr's cardGrants
      and cardWithholds) where it reaches; the rest blocked by OR-6087 or the row the engine column names
    When: M22-beta, Game

  @OR-6243 @P3 @requirement
  Scenario: The Chariot's card waits on its engine work and is not dealt
    Wanted: The Chariot's card (data/catalog/items/arcana.json, arcanum_chariot) is in the catalog but not dealt at
      the making: its gift (Each day travelled without turning back adds one to every check, up to three) and its
      drawback (A retreat costs the bonus and a day's fatigue) is not Kyr's yet. The engine it touches: a journey's
      direction kept as a fact; allRolls by it; fatigue (OR-1200). Wanted: the half written in data/rules/arcana.kyr,
      its charm.arcanum.unbuilt cleared, and a fragment case in test/features/character/the-major-arcana.pin.test.ts
      showing it change play | the tarot-1201 builder, 1 December (the perks' design, perkdesign-1201, the
      Major Arcana)
    Status: open (1 Dec)
    How: the forbidden Arcana's machinery at a gentler price (core's renounced and spares, arcana.kyr's cardGrants
      and cardWithholds) where it reaches; the rest blocked by OR-6087 or the row the engine column names
    When: M22-beta, Game

  @OR-6244 @P3 @requirement
  Scenario: The Hermit's card holds the first part of its gift; the design's further part waits
    Wanted: The Hermit's card is dealt on what it does today; the rest of its gift: study at double speed alone
      (learn_skill time halved, OR-6077) is not built and not said on the card. Wanted: it built in
      data/rules/arcana.kyr, then said on the card's Gift line, with a fragment case | the tarot-1201 builder, 1
      December (the perks' design, perkdesign-1201, the Major Arcana)
    Status: open (1 Dec)
    How: a rule of the card, then its words in charm.arcanum.gift
    When: M22-beta, Game

  @OR-6245 @P3 @requirement
  Scenario: The Wheel of Fortune's card waits on its engine work and is not dealt
    Wanted: The Wheel of Fortune's card (data/catalog/items/arcana.json, arcanum_wheel) is in the catalog but not
      dealt at the making: its gift (Once a day, throw any roll again) and its drawback (Once a day the world throws
      one of your rolls again, unasked) is not Kyr's yet. The engine it touches: a reroll (OR-6081, as Foretelling);
      the world's unasked reroll (OR-6087). Wanted: the half written in data/rules/arcana.kyr, its
      charm.arcanum.unbuilt cleared, and a fragment case in test/features/character/the-major-arcana.pin.test.ts
      showing it change play | the tarot-1201 builder, 1 December (the perks' design, perkdesign-1201, the
      Major Arcana)
    Status: open (1 Dec)
    How: the forbidden Arcana's machinery at a gentler price (core's renounced and spares, arcana.kyr's cardGrants
      and cardWithholds) where it reaches; the rest blocked by OR-6087 or the row the engine column names
    When: M22-beta, Game

  @OR-6246 @P3 @requirement
  Scenario: Justice's card waits on its engine work and is not dealt
    Wanted: Justice's card (data/catalog/items/arcana.json, arcanum_justice) is in the catalog but not dealt at the
      making: its gift (You know a lie when you are told one, and courts heed you) and its drawback (Each wrong you
      witness is an obligation, or your standing is lost) is not Kyr's yet. The engine it touches: insight against a
      lie passes; a court's ruling through the capability; an obligation forced, standing's known lost (OR-6087).
      Wanted: the half written in data/rules/arcana.kyr, its charm.arcanum.unbuilt cleared, and a fragment case in
      test/features/character/the-major-arcana.pin.test.ts showing it change play | the tarot-1201 builder, 1
      December (the perks' design, perkdesign-1201, the Major Arcana)
    Status: open (1 Dec)
    How: the forbidden Arcana's machinery at a gentler price (core's renounced and spares, arcana.kyr's cardGrants
      and cardWithholds) where it reaches; the rest blocked by OR-6087 or the row the engine column names
    When: M22-beta, Game

  @OR-6247 @P3 @requirement
  Scenario: The Hanged Man's card waits on its engine work and is not dealt
    Wanted: The Hanged Man's card (data/catalog/items/arcana.json, arcanum_hanged) is in the catalog but not dealt at
      the making: its gift (You see the reverse of a situation: the second answer to a question, the hidden way out
      of a place) and its drawback (Rewards come to you only at your next return) is not Kyr's yet. The engine it
      touches: a talk's second topic and a site's hidden way through the capability; rewards held until the next
      return (OR-6087). Wanted: the half written in data/rules/arcana.kyr, its charm.arcanum.unbuilt cleared, and a
      fragment case in test/features/character/the-major-arcana.pin.test.ts showing it change play | the tarot-1201
      builder, 1 December (the perks' design, perkdesign-1201, the Major Arcana)
    Status: open (1 Dec)
    How: the forbidden Arcana's machinery at a gentler price (core's renounced and spares, arcana.kyr's cardGrants
      and cardWithholds) where it reaches; the rest blocked by OR-6087 or the row the engine column names
    When: M22-beta, Game

  @OR-6248 @P3 @requirement
  Scenario: Death's card waits on its engine work and is not dealt
    Wanted: Death's card (data/catalog/items/arcana.json, arcanum_death) is in the catalog but not dealt at the
      making: its gift (You speak with the newly dead, and walk among the dead unmolested) and its drawback (You are
      healed only at a death, a burial or a rite) is not Kyr's yet. The engine it touches: a talk with the newly dead
      (Psychopomp's act); the undead's intent toward the holder; healing refused but by bury_companion, rites or a
      death. Wanted: the half written in data/rules/arcana.kyr, its charm.arcanum.unbuilt cleared, and a fragment
      case in test/features/character/the-major-arcana.pin.test.ts showing it change play | the tarot-1201 builder, 1
      December (the perks' design, perkdesign-1201, the Major Arcana)
    Status: open (1 Dec)
    How: the forbidden Arcana's machinery at a gentler price (core's renounced and spares, arcana.kyr's cardGrants
      and cardWithholds) where it reaches; the rest blocked by OR-6087 or the row the engine column names
    When: M22-beta, Game

  @OR-6249 @P3 @requirement
  Scenario: Temperance's card waits on its engine work and is not dealt
    Wanted: Temperance's card (data/catalog/items/arcana.json, arcanum_temperance) is in the catalog but not dealt at
      the making: its gift (Two potions, spells or plans combined into one act) and its drawback (Never more than one
      of anything at a time) is not Kyr's yet. The engine it touches: an act composed of two (OR-6087); a carry rule
      of one per kind. Wanted: the half written in data/rules/arcana.kyr, its charm.arcanum.unbuilt cleared, and a
      fragment case in test/features/character/the-major-arcana.pin.test.ts showing it change play | the tarot-1201
      builder, 1 December (the perks' design, perkdesign-1201, the Major Arcana)
    Status: open (1 Dec)
    How: the forbidden Arcana's machinery at a gentler price (core's renounced and spares, arcana.kyr's cardGrants
      and cardWithholds) where it reaches; the rest blocked by OR-6087 or the row the engine column names
    When: M22-beta, Game

  @OR-6250 @P3 @requirement
  Scenario: The Devil's card waits on its engine work and is not dealt
    Wanted: The Devil's card (data/catalog/items/arcana.json, arcanum_devil) is in the catalog but not dealt at the
      making: its gift (A binding pact with anyone: any wish, for any price) and its drawback (Each pact is a black
      chain; three unpaid claim your soul) is not Kyr's yet. The engine it touches: a pact as an undertaking with its
      price (OR-3177's bargains); the chain a mark kept; the third a death the world keeps. Wanted: the half written
      in data/rules/arcana.kyr, its charm.arcanum.unbuilt cleared, and a fragment case in
      test/features/character/the-major-arcana.pin.test.ts showing it change play | the tarot-1201 builder, 1
      December (the perks' design, perkdesign-1201, the Major Arcana)
    Status: open (1 Dec)
    How: the forbidden Arcana's machinery at a gentler price (core's renounced and spares, arcana.kyr's cardGrants
      and cardWithholds) where it reaches; the rest blocked by OR-6087 or the row the engine column names
    When: M22-beta, Game

  @OR-6251 @P3 @requirement
  Scenario: The Tower's card waits on its engine work and is not dealt
    Wanted: The Tower's card (data/catalog/items/arcana.json, arcanum_tower) is in the catalog but not dealt at the
      making: its gift (You break a structure, an oath or an institution outright) and its drawback (What you found
      falls within a season) is not Kyr's yet. The engine it touches: a world write that removes (a wall, a bond, a
      guild); a clock on what is founded. Wanted: the half written in data/rules/arcana.kyr, its
      charm.arcanum.unbuilt cleared, and a fragment case in test/features/character/the-major-arcana.pin.test.ts
      showing it change play | the tarot-1201 builder, 1 December (the perks' design, perkdesign-1201, the
      Major Arcana)
    Status: open (1 Dec)
    How: the forbidden Arcana's machinery at a gentler price (core's renounced and spares, arcana.kyr's cardGrants
      and cardWithholds) where it reaches; the rest blocked by OR-6087 or the row the engine column names
    When: M22-beta, Game

  @OR-6252 @P3 @requirement
  Scenario: The Star's card waits on its engine work and is not dealt
    Wanted: The Star's card (data/catalog/items/arcana.json, arcanum_star) is in the catalog but not dealt at the
      making: its gift (At night under an open sky, the gold always knows the way) and its drawback (By day, indoors
      or underground, the gold is dimmed) is not Kyr's yet. The engine it touches: Reach undertaking by the hour and
      the sky (OR-6081); the dimming a shade of gold (OR-6082's family). Wanted: the half written in
      data/rules/arcana.kyr, its charm.arcanum.unbuilt cleared, and a fragment case in
      test/features/character/the-major-arcana.pin.test.ts showing it change play | the tarot-1201 builder, 1
      December (the perks' design, perkdesign-1201, the Major Arcana)
    Status: open (1 Dec)
    How: the forbidden Arcana's machinery at a gentler price (core's renounced and spares, arcana.kyr's cardGrants
      and cardWithholds) where it reaches; the rest blocked by OR-6087 or the row the engine column names
    When: M22-beta, Game

  @OR-6253 @P3 @requirement
  Scenario: The Moon's card waits on its engine work and is not dealt
    Wanted: The Moon's card (data/catalog/items/arcana.json, arcanum_moon) is in the catalog but not dealt at the
      making: its gift (Sleep shows one true omen of the next day's danger) and its drawback (A moonlit night brings
      one false row) is not Kyr's yet. The engine it touches: a danger reckoned at rest, said as a believed fact; a
      false row offered (OR-6087). Wanted: the half written in data/rules/arcana.kyr, its charm.arcanum.unbuilt
      cleared, and a fragment case in test/features/character/the-major-arcana.pin.test.ts showing it change play |
      the tarot-1201 builder, 1 December (the perks' design, perkdesign-1201, the Major Arcana)
    Status: open (1 Dec)
    How: the forbidden Arcana's machinery at a gentler price (core's renounced and spares, arcana.kyr's cardGrants
      and cardWithholds) where it reaches; the rest blocked by OR-6087 or the row the engine column names
    When: M22-beta, Game

  @OR-6254 @P3 @requirement
  Scenario: The Sun's card holds the first part of its gift; the design's further part waits
    Wanted: The Sun's card is dealt on what it does today; the rest of its gift: fear lifted from the company is not
      built and not said on the card. Wanted: it built in data/rules/arcana.kyr, then said on the card's Gift line,
      with a fragment case | the tarot-1201 builder, 1 December (the perks' design, perkdesign-1201, the Major
      Arcana)
    Status: open (1 Dec)
    How: a rule of the card, then its words in charm.arcanum.gift
    When: M22-beta, Game

  @OR-6255 @P3 @requirement
  Scenario: Judgement's card waits on its engine work and is not dealt
    Wanted: Judgement's card (data/catalog/items/arcana.json, arcanum_judgment) is in the catalog but not dealt at
      the making: its gift (Once in a life, call back the dead: a companion, an enemy or a lost truth) and its
      drawback (Every deed of yours is told aloud at the next settlement) is not Kyr's yet. The engine it touches: a
      raising by the rules, chosen; a fact restored; deeds told (OR-6080). Wanted: the half written in
      data/rules/arcana.kyr, its charm.arcanum.unbuilt cleared, and a fragment case in
      test/features/character/the-major-arcana.pin.test.ts showing it change play | the tarot-1201 builder, 1
      December (the perks' design, perkdesign-1201, the Major Arcana)
    Status: open (1 Dec)
    How: the forbidden Arcana's machinery at a gentler price (core's renounced and spares, arcana.kyr's cardGrants
      and cardWithholds) where it reaches; the rest blocked by OR-6087 or the row the engine column names
    When: M22-beta, Game

  @OR-6256 @P3 @requirement
  Scenario: The World's card waits on its engine work and is not dealt
    Wanted: The World's card (data/catalog/items/arcana.json, arcanum_world) is in the catalog but not dealt at the
      making: its gift (Finishing any undertaking teaches you a new verb from it, for good) and its drawback (You can
      never abandon an undertaking once begun) is not Kyr's yet. The engine it touches: a capability granted on an
      undertaking seen through; abandoning refused. Wanted: the half written in data/rules/arcana.kyr, its
      charm.arcanum.unbuilt cleared, and a fragment case in test/features/character/the-major-arcana.pin.test.ts
      showing it change play | the tarot-1201 builder, 1 December (the perks' design, perkdesign-1201, the
      Major Arcana)
    Status: open (1 Dec)
    How: the forbidden Arcana's machinery at a gentler price (core's renounced and spares, arcana.kyr's cardGrants
      and cardWithholds) where it reaches; the rest blocked by OR-6087 or the row the engine column names
    When: M22-beta, Game

  @OR-6236 @P2 @direction
  Scenario: The Hanged Man has no painting of its own
    Wanted: The Hanged Man has no painting of its own: the design's table names none (a commission), and
      data/arcana/faces.json keeps the martyr's portrait in its place, marked placeholder, so the draw and the window
      table draw a painting chosen for another card. Wanted: a painting commissioned for it (a figure hung by one
      foot, serene), imported to the corpus, and faces.json's hanged face set to it | the tarot-1201 builder, 1
      December (the perks' design, perkdesign-1201, the Major Arcana)
    Status: open (1 Dec)
    How: a commission, the owner's; the face then one field of faces.json
    When: M22-beta, World

  Scenario: offers each card in each of the five tiers on its bearer's page, one card to a tier
    Spec: test/features/character/the-book-tiers.pin.test.ts
    In: Character › A card in the book
    Test: offers each card in each of the five tiers on its bearer's page, one card to a tier

  Scenario: in skills gives its skill, and in abilities its knack, for as long as it is set there
    Spec: test/features/character/the-book-tiers.pin.test.ts
    In: Character › A card in the book
    Test: in skills gives its skill, and in abilities its knack, for as long as it is set there

  Scenario: in spells and effects holds off its first price, and in legend turns its second to a name
    Spec: test/features/character/the-book-tiers.pin.test.ts
    In: Character › A card in the book
    Test: in spells and effects holds off its first price, and in legend turns its second to a name

  @OR-2621 @P3 @direction
  Scenario: Named wonders still restate a base weapon (the restated-weapon lint's baseline
    Wanted: Named wonders still restate a base weapon (the restated-weapon lint's baseline: the Warden's blade a
      shortsword's stats with 1d2, the darkwood staff a staff's with its spell bonus), and nothing draws an overlay: a
      deep's cache, a hoard or a smith's stock never holds a +1 or a great or a silver weapon, the arcana's charms are
      no graft overlay yet, and the handbook lists no item variation | OR-2620's closing, 29 November
      (lizardfolk-1129)
    Status: open (29 Nov)
    How: acceptance: the two named wonders as their base and overlays (or a reason each is its own); a loot table
      drawing an overlay by depth (the SRD's treasure by level) and a smith selling one; the PHB's item variations
      table
    When: M23, rules

  Scenario: raise charisma and wisdom, one carried and two worn, and lend the Fair Face and the Long Frost
    Spec: test/features/character/aphrodite-and-winter.pin.test.ts
    In: Character › Aphrodite and Winter
    Test: raise charisma and wisdom, one carried and two worn, and lend the Fair Face and the Long Frost

  Scenario: Aphrodite: every eye is on you, and whoever knows you forgives you once you are out of sight
    Spec: test/features/character/aphrodite-and-winter.pin.test.ts
    In: Character › Aphrodite and Winter
    Test: Aphrodite: every eye is on you, and whoever knows you forgives you once you are out of sight

  Scenario: Winter: a ration spoils each day, none will join, and the cold keeps you awake
    Spec: test/features/character/aphrodite-and-winter.pin.test.ts
    In: Character › Aphrodite and Winter
    Test: Winter: a ration spoils each day, none will join, and the cold keeps you awake

  @OR-4500 @P3 @requirement
  Scenario: Aphrodite's jealousy met with a companion beside, and the card step looked at
    Wanted: Aphrodite's first price (no one joins while a companion travels with the company: data/rules/arcana.kyr's
      aphrodite_jealous) proved where a companion is a member, which a fragment cannot yet make (companion(member) is
      set only by the session when a recruit joins); and creation's card step, five cards and None of them, looked at
      on a contact sheet at 1366×650 and 390×844 (the standings walk now pictures it: bun scripts/contact-sheets.ts
      --walks standings; no browser on the builder's machine, 29 November) | the cards' integration, 29 November
    Status: open (29 Nov)
    How: a fragment harness that seats a companion; the contact sheet run in CI's contact-sheets job
    When: M22-beta, Game

  @OR-4501 @P3 @direction
  Scenario: Black cards whose prices are their own
    Wanted: The five black cards' prices and gifts drawn from a few hooks, so that three repeat: Aphrodite's every
      eye on you is the Bonfire's will not be hidden, Winter's none will join is the Masked Heart's, and Winter's
      wakefulness is the Horned Bride's watch. Give Aphrodite and Winter hooks of their own (a bond that binds, a fire
      that cannot warm) once the rules have them | the cards' integration, 29 November
    Status: open (29 Nov)
    How: direction
    When: M22-beta, Game

  @OR-4502 @P3 @requirement
  Scenario: A black card's daily price asked only where someone holds the card
    Wanted: Aphrodite's and Winter's daily prices (a ration spoiled, none joining) are asked each day over the golden
      walk though no one holds either card: the reads census's rules rose 4,886 -> 4,924 with them (test/reads-census).
      Hold each card's rules to its holder, so that a card no one has drawn costs nothing | the cards' landing, 30
      November
    Status: open (30 Nov)
    How: the rule held idle on the card's holding (RuleTimers or the rule's own condition)
    When: M22-beta, Instruments

  @OR-7756 @P2 @requirement
  Scenario: A prisoner's gear taken honestly, and a made life's torch
    Wanted: A creation-made life carries a torch, so lighting it competes with the authored flint; the gear is taken
      from a prisoner only by a world change (OpeningHeld on pit-1206), wanted general | the oubliette's gap analysis
      (pit-1206)
    Status: open (7 Dec, register-1207)
    How: a spec over an opening that holds the gear
    When: M22-beta, Game

  @OR-9860
  Scenario: holds each stage at its count or above
    Spec: test/small/item-pipeline.test.ts
    In: the things of the catalog, defined to integrated
    Test: holds each stage at its count or above
    Sources: OR-9860 (the owner, 24 December: defined, usable, aligned, placed, useful, integrated)

  Scenario: A rope or a ladder carried makes a way of a shaft, and a rope tied off leaves one behind it
    Spec: test/small/rope-way.test.ts
    In: a shaft rigged with a rope
    Test: stays a way, down and back, after the rope that made it is set down
    Sources: OR-9862 (the owner, 17 December: "deploy and use a ladder to change the topology of a space")

  Scenario: A shaft with no way down says what would open it
    Spec: test/small/rope-way.test.ts
    In: a shaft that wants climbing or a rope
    Test: is no way for a company with neither, and says what would open it
    Sources: OR-9862

  Scenario: A kind of thing does the work of what is asked: flint for a flame, a harness for a rope, a piton for a spike
    Spec: test/small/gear-serves.test.ts
    In: a thing that does the work of what is asked
    Test: flint and steel strikes the flame a change and a try ask for
    Sources: OR-9862 (the owner, 17 December: "start a fire with flint and steel"); OR-9741 (a need met by any means)

  Scenario: A cloak is worn, and turns a point of the cold that reaches its wearer
    Spec: test/small/gear-worn.test.ts
    In: a cloak
    Test: worn, turns a point of the cold that reaches its wearer; in the pack it turns none
    Sources: OR-9861 (the owner, 17 December: "Can you wear all the items that are clearly to be worn?"); OR-9862

  Scenario: A pack lets its bearer carry more, and eases a company its load had slowed
    Spec: test/small/gear-carries.test.ts
    In: a pack
    Test: taken up, eases a company its load had slowed
    Sources: OR-9862 (the owner, 17 December: "all items should use usable and useful")

  Scenario: A ration cooked in a pot lasts four hours longer
    Spec: test/small/gear-carries.test.ts
    In: a pot
    Test: makes a ration last four hours longer, at the day's meal and at a rest's
    Sources: OR-9860 (the owner, 24 December: defined, usable, aligned, placed, useful, integrated)

  Scenario: Caltrops scattered under a foe slow it, and a net cast over one entangles it
    Spec: test/small/gear-thrown.test.ts
    In: gear used against a foe
    Test: caltrops slow a foe that does not keep its feet, and the bag is spent either way
    Sources: OR-9862 (the owner, 17 December: "Can you deploy caltrops")

  @OR-9862 @P1 @requirement
  Scenario: Every kind of gear does what it is for, somewhere it matters
    Wanted: Every kind of gear does what it is for, somewhere it matters: of the catalog's 75, 41 are sold, given or
      carried and nothing in the rules does anything with them (scripts/census/item-pipeline.ts). The owner's
      examples, each a mechanic the world reads and a place in play that asks for it: caltrops scattered to slow
      pursuers; flint and steel to start a fire; a flask or waterskin drunk from and filled again; a ladder set up
      that changes a place's topology; a hand mirror to see one's own face; a musical instrument played; manacles to
      walk a prisoner to gaol. Each as a capability or need (OR-9741), never one flag; held by item-pipeline.usable
      and useful rising | the owner, 24 December (asks/2026-12-17-gear.md)
    Status: open (24 Dec); 29 Dec, gear-1229: 53 of the 77 kinds have a use, 38 before (scripts/census/gear-audit.ts,
      which counts a kind as asked for only where a rule asks for it: OR-13560). New: a camp in bedding, under a tent or
      by a fire (test/small/gear-camp); water, a barred door, a whistle and fishing (test/small/gear-below); a blade
      whetted at a rest; boots and gloves against the cold; a skillet to cook in; a needle and thread for whoever tends
      wounds. 24 remain, each shelved with its reason (the catalog's `idle`), which its entry says. Of those, wanted
      still: a prisoner taken and a gaol that receives one, for manacles; fine clothes noticed by whoever cares for
      them (doublet, gown, robe); a mirror to see one's own face; a tent sewn of canvas
    When: M22-beta, World

  @OR-9864 @P2 @requirement
  Scenario: Every kind of thing defined is one a life can come by
    Wanted: Every kind of thing defined is one a life can come by: 21 of the catalog's kinds are named by no shop,
      kit, table or story (8 consumables, the elixirs and the physic of actaea; 6 valuables, the philosopher's stone
      and the diviner's eye among them; 7 wonders, the wand of wonder and the necromancer's staff among them): each
      placed by a table or a story, or shelved with its reason; held by item-pipeline.placed rising | the owner, 24
      December (asks/2026-12-17-gear.md)
    Spec: test/small/item-pipeline.test.ts
    In: the things of the catalog, defined to integrated
    Test: counts a room tier as placement without inventing a story or a use
    Status: closed (25 Dec). The missing kinds were in room loot. The census reads their tiers now.
    When: M22-beta, World

  Scenario: the spells' stages are each held at their count or above
    Spec: test/small/spell-pipeline.test.ts
    In: the spells of the catalog, defined to integrated
    Test: holds each stage at its count or above
    Sources: OR-9865 (the owner, 24 December); scripts/census/spell-pipeline.ts

  Scenario: a spell is read by an ability's place in the data, never by a word
    Spec: test/small/spell-pipeline.test.ts
    In: the spells of the catalog, defined to integrated
    Test: reads a spell where an ability stands, never where its name is a common word
    Sources: OR-9865; scripts/census/spell-ways.ts

  Scenario: the creatures' stages are each held at their count or above
    Spec: test/small/creature-pipeline.test.ts
    In: the kinds of creature of the catalog, defined to integrated
    Test: holds each stage at its count or above
    Sources: OR-9865 (the owner, 24 December); scripts/census/creature-pipeline.ts, over the likeness census (OR-9726)

  Scenario: a kind of creature is placed by a story or a table that fields it as a species
    Spec: test/small/creature-pipeline.test.ts
    In: the kinds of creature of the catalog, defined to integrated
    Test: reads a kind as placed where a story or a table fields it as a species
    Sources: OR-9865; scripts/census/creature-pipeline.ts

  Scenario: the kinds stuck before each stage are listed, each with its reason
    Spec: test/small/content-flow.test.ts
    In: the content flow's negative space
    Test: says each stage's count and the first kinds stuck before it, each with its reason
    Sources: OR-9865; the owner, 25 December ("bootstrap a content creation flow. But part of this has to be
      pipeline"); `scripts/support content`, doc/dev/content-flow.md

  @OR-9865 @P2 @direction
  Scenario: Spells, creatures and abilities read through the same pipeline
    Wanted: Spells, creatures and abilities read through the same pipeline as things (defined, usable, aligned,
      placed, useful, integrated), each stage a ratchet that only rises: a spell castable and cast somewhere it
      matters, a creature placed and met, an ability that changes a fight or a check; the encyclopedia's likeness
      census (OR-9726) is the creatures' first reading | the owner, 24 December (asks/2026-12-17-gear.md)
    Spec: test/small/spell-pipeline.test.ts
    In: the spells of the catalog, defined to integrated
    Test: holds each stage at its count or above
    Status: closed (31 Dec, register-1231): spells and creatures are read stage by stage, each a ratchet, and the led
      lives count what is met and cast each night. Abilities that are no spell, and the join of the two, are OR-14081
    When: M22-beta, Instruments

  @OR-14081 @P3 @requirement
  Scenario: Techniques, feats and traits are read by the pipeline, and what a night's lives met is joined
    Wanted: An ability that changes a fight or a check is read as a spell is: defined, usable, placed, useful. And the
      night's "met" and "cast" (scripts/census/met-night.ts) are totals, so no spell or kind can be asked whether a
      life ever came to it; 724 spells were known to none on 31 December | split from OR-9865 (31 Dec, register-1231)
    Status: open (31 Dec)
    When: M22-beta, Instruments

  Scenario: A room can yield a staff no shop or story names
    Spec: test/small/item-pipeline.test.ts
    In: the things of the catalog, defined to integrated
    Test: counts a room tier as placement without inventing a story or a use
    Sources: OR-11430, OR-9864

  Scenario: offers a card in no tier where it would do nothing
    Spec: test/features/character/the-book-tiers.pin.test.ts
    In: Character › A card in the book
    Test: offers a card in no tier where it would do nothing

  @OR-13055 @P2 @defect
  Scenario: "Gather up what lies here" takes the coin that lies there too
    Wanted: It took a key and a stone, and "A box: gather up the coins" was a second press | impatient-presser-v3-9,
      P57 and P58, 28 December
    Spec: test/small/coins-gathered-at-once.test.ts
    In: scattered coins
    Test: are gathered with what else lies there, by the one row that takes it all
    Status: closed (28 Dec, goldstops-1229): loose coin in a deep is taken by the pile's one act, how much told by it
    When: M22-beta, Game

  Scenario: A load that would slow the company is said on its row before it is taken up
    Spec: test/small/said-before-pressed.test.ts
    In: what follows from an act
    Test: is on the row of a pile that would slow the company, and on none of what it can carry
    Sources: impatient-presser-v3-11, P20, 28 December

  @OR-13429 @P2 @defect
  Scenario: What is gathered up at one press is shared among those with room for it
    Wanted: "Gather up what lies here" gave a crypt's silver and bells, five things, to the one who plays, who went at
      half their pace after it, with Giles beside them and room in his pack. A find taken by itself goes to whoever has
      room for it (Carriers); a pile goes whole to whoever leads (take_pile, gather_pile). The row says so now before it
      is pressed. How much a company brings up from its first crypt turns on this, so it is weighed with that |
      impatient-presser-v3-11, P20, 28 December
    Status: open (29 Dec)
    When: M22-beta, Game

  Scenario: the Fool: keeps a perilous place, and one the company was told of
    Spec: test/features/character/the-major-arcana.pin.test.ts
    In: Character › The Major Arcana
    Test: the Fool: keeps a perilous place, and one the company was told of

  Scenario: A piece of gear's entry says its use and what limits it, read from the rules that do it
    Spec: test/small/gear-entries.test.ts
    In: what the encyclopedia says a piece of gear is for
    Test: names a use and its limits for every kind, but those on a list that only gets shorter
    Sources: OR-13536 (the owner, 29 December: "spelled out and readable in the encyclopedia")

  Scenario: A camp slept in bedding or under a tent mends more than bare ground, and less than a bed
    Spec: test/small/gear-camp.test.ts
    In: a night in the open
    Test: mends more of all the company under a tent, once, and less than a bed does
    Sources: OR-9862, OR-13536 (the owner, 29 December: "they should each have some use in the game")

  Scenario: Firewood carried up to a pass is burned at the camp, and keeps the cold off
    Spec: test/small/gear-camp.test.ts
    In: a camp on a cold pass
    Test: burns the firewood carried up, once, and the cold does not come
    Sources: OR-9862 (the owner, 29 December: "they should each have some use in the game")

  Scenario: A whetstone puts an edge on the company's blades at a rest
    Spec: test/small/gear-camp.test.ts
    In: a night in the open
    Test: is time to whet what cuts or stabs, and no club, nor anything without a stone
    Sources: OR-9862 (the owner, 29 December: "they should each have some use in the game")

  Scenario: Water carried below puts off the meal of a descent
    Spec: test/small/gear-below.test.ts
    In: water carried below
    Test: puts the meal of a descent three hours in, and not one
    Sources: OR-9862; OR-5442 (the owner, 29 December: "they should each have some use in the game")

  Scenario: A lock or a chain keeps out what wanders while the company sleeps below
    Spec: test/small/gear-below.test.ts
    In: a door made fast
    Test: keeps out what wanders, for as long as the company sleeps behind it
    Sources: OR-9862 (the owner, 29 December: "they should each have some use in the game")

  Scenario: A whistle draws a creature out of a room come away from
    Spec: test/small/gear-below.test.ts
    In: a whistle
    Test: draws a savage creature out of a room the company has come away from, and tells of none it has not been in
    Sources: OR-9862 (the owner, 29 December: "they should each have some use in the game")

  Scenario: A net, or a hook and a line, has a day's food out of a ford
    Spec: test/small/gear-below.test.ts
    In: a net, or a hook and a line
    Test: has a day's food out of a ford by day, once a day
    Sources: OR-9862 (the owner, 29 December: "they should each have some use in the game")

  @OR-13536 @P1 @requirement
  Scenario: Every piece of gear says in the encyclopedia what it is for, and what limits it
    Wanted: "take a pass through the gear as well -- they should each have some use in the game, and some rules or
      limitations that govern them (which should be spelled out and readable in the encyclopedia)". For each of the
      catalog's kinds of gear: its use, as a player would act on it; what it needs, how long it lasts, what it is spent
      by and where it does not serve; both read from the rules that do it, never written beside them, so that the
      entry cannot say more than the game does. A kind with no use is given one or shelved with its reason (OR-9862)
      | the owner, 29 December (asks/2026-12-29-who-you-are-opens-words.md)
    How: an audit first, a table of every kind by use, rule, limit and what its entry says today
    Spec: test/small/gear-entries.test.ts
    In: what the encyclopedia says a piece of gear is for
    Test: names a use and its limits for every kind, but those on a list that only gets shorter
    Status: closed (29 Dec, gear-1229). Every kind's entry says its use and its limits, or why it has none; the audit is
      doc/design/2026-12-29-gear-audit.md, written by scripts/census/gear-audit.ts. The uses still wanted are OR-9862's.
    When: M22-gamma, Game

  Scenario: are said to keep off whoever has met the company and sees it there, and nobody else
    Spec: test/features/character/aphrodite-and-winter.pin.test.ts
    In: Character › Aphrodite and Winter
    Test: are said to keep off whoever has met the company and sees it there, and nobody else
