# II. World › Creatures and peoples.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Creatures with lore

  Scenario: A guard loses its printed weapon attack when disarmed
    Spec: test/fell-owlbear.test.ts
    In: armed opponents of a people
    Test: keeps the printed strike on the carried weapon through a save and lets it go when disarmed

  Scenario: A gnoll can offer terms in the room its band occupied
    Spec: test/fell-owlbear.test.ts
    In: armed opponents of a people
    Test: puts axe-bearing gnolls into emptied cisterns and singing halls with their offer to bargain

  Scenario: The jaws of a chimera skeleton deal different damage
    Spec: test/skeletal-defenses.test.ts
    In: the dead keep their shapes
    Test: keeps the two jaws of a chimera distinct in the forecast and on the blow

  Scenario: The terrain selects a new ally from either spellbook
    Spec: test/summoning.test.ts
    Test: calls baboons, apes and monitor lizards with their own attacks from both books

  Scenario: A fixed creature resists a hold at its own strength
    Spec: test/fell-owlbear.test.ts
    Test: defends a grapple with the same Hit Dice at every rank and counts a strength perk

  Scenario: A companion can fight in darkness while the rest still need light
    Spec: test/long-centipede.test.ts
    Test: darkvision spares its bearer alone when the company has no light

  Scenario: Foes and summons fight in the same darkness as the company
    Spec: test/long-centipede.test.ts
    Test: darkness reaches both sides and creatures called into the fight

  Scenario: An ooze can find an invisible foe on its own plane
    Spec: test/long-centipede.test.ts
    Test: blindsight finds invisible foes on the same plane and bypasses visual concealment

  Scenario: A venomous bite calls for separate saves on injury and one watch later
    Spec: test/long-centipede.test.ts
    In: venomous breeds
    Test: carries each breed’s own venom through the bite and the next watch

  Scenario: A summoned viper can fight for the company
    Spec: test/summoning.test.ts
    In: summoning
    Test: calls venomous allies with their own bite and a finite service in a cave

  Scenario: A clay golem needs both the right material and the right kind of blow
    Spec: test/srd-slices.test.ts
    In: the SRD golems and elementals
    Test: requires both tags on one blow to pass the clay golem’s guard

  Scenario: Fire elementals have a physical slam and fire damage
    Spec: test/srd-slices.test.ts
    In: the SRD golems and elementals
    Test: deals fire separately on a landed slam and takes extra cold

  Scenario: Named breeds keep their SRD numbers across ranks
    Spec: test/srd-fidelity.test.ts
    In: SRD fidelity rows
    Test: keeps the newly measured breeds fixed when encountered above their usual rank

  Scenario: A claw or bite can start an opposed check
    Spec: test/fell-owlbear.test.ts
    In: the fell owlbear by the SRD's numbers
    Test: contests a hold or trip only on contact and applies the result only on winning

  Scenario: A foe's lore told by one who knows its kind
    Spec: test/small/foe-lore.test.ts
    In: what a skill tells of the foe
    Test: is told at the start by one who knows the kind: the dead by their rites

  Scenario: The base rat has its SRD quarter Hit Die and signed bite
    Spec: test/fixed-stat-block.test.ts
    In: the SRD rat, a fixed stat block
    Test: gives the base rat the SRD quarter Hit Die, one hit point and signed bite

  Scenario: Great Rat has the SRD Dire Rat's Hit Dice, bite and Filth Fever
    Spec: test/midden-rat.test.ts
    In: the midden rat by the SRD's numbers
    Test: proves both Great and Midden Rats by the Dire Rat profile and Filth Fever

  Scenario: Great Rat carries Filth Fever on its bite
    Spec: test/midden-rat.test.ts
    In: the midden rat by the SRD's numbers
    Test: the Great Rat carries Filth Fever on its bite

  Scenario: a creature met has an entry with its habits, its weakness and its place in the world
    Wanted: a creature met has an entry with its habits, its weakness and its place in the world
    Toward: test/features/conflict/combat-and-stakes.pin.test.ts (Conflict › Creatures with lore: it.todo)

  @OR-1421 @P2 @requirement
  Scenario: The skill catalogue is thin (22 skills), and most are used in only one of combat, exploration…
    Wanted: The skill catalogue is thin (22 skills), and most are used in only one of combat, exploration and
      conversation: each skill wants a use in each where it makes sense (lore read in a fight against a known kind,
      intimidation in exploration, woodcraft in talk with a forester), held by a census of skills by where they are
      used; new skills are taken in and given something to do, not removed | The owner, 27 November (the orrery spike)
    Status: open (27 Nov)
    When: M22-beta, World

  @OR-1231 @P3 @requirement
  Scenario: Kinds of the bestiary no generated placement can field
    Wanted: Kinds of the bestiary no generated placement can field: 36 of 135, the tame (placed with people, rightly),
      the celestials and giants (an angel, a titan: beyond every danger generation composes), and the kinds whose
      records say nowhere they live (the three-horn, the fern-runner, the bone-kite and the other beasts of a lost
      country; the marilith, the balor): each wants a habitat and an abundance in its record, or a site or setting of
      its own | the bestiary deployment census (OR-1230), 26 November
    Status: open (26 Nov)
    How: a requirement; acceptance: the census's placed kinds rise past 99, each new one from its record's habitat, or
      the kind is named as a setting's own with why
    When: M22-beta, World

  @OR-1422 @P3 @requirement
  Scenario: The old orrery grants Astronomy to the company, where knowledge belongs to characters
    Wanted: The old orrery grants Astronomy to the company, where knowledge belongs to characters: the grant should be
      whoever turned it, or whoever has the learning to take it in, so that a company's members know differently | The
      owner, 27 November (the orrery spike)
    Status: open (27 Nov)
    When: M22-beta, World

  @OR-526 @P3 @direction
  Scenario: SRD proving case 66, the spiders' mother as the SRD Large monstrous spider, deferred at…
    Wanted: SRD proving case 66, the spiders' mother as the SRD Large monstrous spider, deferred at alpha's close
      (doc/architecture/mission-22/handoff-beta.md (archived: docs-archive-2026-12-28)) and never filed | doc/architecture/mission-22/handoff-beta.md (archived: docs-archive-2026-12-28); srd-proving-cases.md
    Status: open (25 Nov)
    When: rules

  @OR-8638 @P2 @requirement
  Scenario: A dragon's breath as the SRD models it, and each shortfall a row
    Wanted: "Do we even model breath weapons faithfully? Aren't there dragon families?": breath weapons read against
      the SRD (shape, damage by age, save, recharge), each place the engine falls short filed as a row of its own
      (OR-8604 asks for the page; this asks for the rules beneath it) | the owner, 15 December (asks/2026-12-15-encyclopedia-browse.md (archived: docs-decisions-2026-12-28)); found unticketed by the lead's sweep of the encyclopedia asks
    Status: open (15 Dec)
    When: M22-beta, Game

  @OR-8656 @P2 @requirement
  Scenario: Creatures with no clear concept cut or reconceived
    Wanted: "there's some creatures we should just remove (what is the 'Tide-Caller' supposed to be anyway?). We could
      reconceptualize as a plesiosaur perhaps": a pass over the bestiary for creatures no one could picture, each cut
      or given a body and a place (the Tide-caller, "a thing that lives in the sea … and calls, in the voices of the
      drowned", as a plesiosaur that hunts by mimicry), the encyclopedia's pages and the corpus's uses kept true | the owner, 15 December, evening (asks/2026-12-15-pages-creatures-compactification.md (archived: docs-decisions-2026-12-28))
    Status: open (15 Dec). 24 December, asked again ("Can we please get rid of the tide-caller _everywhere_? … The
      tide-caller is just weird and not even in a fun pulpy way"; asks/2026-12-24-crunch-dungeons-active-fights.md): it is gone from the
      catalogue, the summoning spells, the deep's tables and the paintings; a plesiosaur of the SRD's numbers (its
      elasmosaurus) leads the sunk halls in its place; and the slump is the mud elemental, a variation of the Elemental
      like every other, slow and heavy, under its own painting. Left: the pass over the rest ("a lot of these custom
      creatures are a mess"), each of Kyr's own kinds pictured in a line or cut, and more of the SRD's dinosaurs
    When: M22-beta, World

  @OR-9724 @P2 @requirement
  Scenario: A creature's page cross-links its common spells
    Wanted: A creature's page cross-links its common spells and says how often it casts each (at will, so many a day,
      once a long rest), never spelling a common spell out; only an ability truly its own is written out, and the room
      freed goes to the creature: its habitat, behaviour and society | The owner, 24 December
      (asks/2026-12-17-encyclopedia-notes.md)
    Spec: test/features/world/bestiary-pages.pin.test.ts
    In: World › The bestiary read as a design instrument
    Test: links a creature's spells to Magic with how often it casts them, never defining them again (OR-9724)
    Status: closed (24 Dec, books-1224): a creature's spells are one line, "Spells a day: 2 + its level, back after a
      night's rest, from among" each spell a link to its entry in Magic (EncyclopediaSpells), its own uses a day said
      where it names fewer; the "Spells a day" fact folded into it; what is its own (a bite, a breath, a scream) still
      told whole. 5,502 words freed across the 140 creature pages (26,430 to 20,928). How often is the game's: a
      calling-less creature spends a casting on every spell, its cantrips too (OR-9727)
    When: M22-beta, World

  @OR-9725 @P2 @requirement
  Scenario: A creature's feats are headed Feats
    Wanted: The creature page's section listing its feats is headed "Feats", not "See also", its wikilinks to the
      traits kept | The owner, 24 December (asks/2026-12-17-encyclopedia-notes.md)
    Spec: test/features/world/bestiary-pages.pin.test.ts
    In: World › The bestiary read as a design instrument
    Test: heads a creature's traits "Feats", each still a link, in the book apart and in the frame (OR-9725)
    Status: closed (24 Dec, books-1224): a creature's traits stand under "Feats", each a link to its entry; its kin
      (the kinds altered from it, the kind it is altered from) under "See also"; the same heads for the frame's rows
      (BookFeats), never its cards
    When: M22-beta, World

  @OR-9726 @P2 @direction
  Scenario: Creatures differ from one another
    Wanted: Creatures want more unique behaviour, profile and abilities, differentiated more broadly: some will come
      with the SRD made accurate; the encyclopedia is read as the design instrument that shows where kinds blur | The
      owner, 24 December (asks/2026-12-17-encyclopedia-notes.md)
    How: an instrument first (books-1224): bun scripts/creature-likeness.ts reads the bestiary as its pages read and
      marks each kind alike (the same abilities and traits as another's), bare (none of its own), without a habitat,
      without a bearing (no temperament) or templated (its description the generator's). Its first reading, 24
      December: 134 kinds; alike 15, bare 72, no habitat 44, no bearing 91, templated 37. Shared signatures: the drake,
      wyrm and wyvern; the angel and deva; the dryad and nymph; the elemental and mephit; the centipede and snake; the
      wolf and hook-claw; the rhinoceros and three-horn. Blurred most: the angel, deva and mephit (four marks each); the
      archon, automaton, balor, clockwork soldier, colossus, fiend, ifrit and marilith (no habitat, no bearing, templated)
    Status: open (24 Dec)
    When: M22-beta, World

  @OR-9727 @P2 @requirement
  Scenario: A creature casts its cantrips at will
    Wanted: The SRD's innate spellcasting gives a monster's cantrips and lesser powers at will and the rest so many a day
      each; here a calling-less creature spends one of its castings a day on every spell of its kind, its cantrips too
      (DailyUses.innate), while the cantrip's own entry in Magic says "cast at will". Wanted: a creature's cantrips at
      will, its page saying so beside its castings a day (OR-9724's line), SRD-accurate | books-1224, read from the
      creatures' pages (24 December)
    Status: open (24 Dec)
    When: M22-beta, World

  @OR-13226 @P2 @requirement
  Scenario: The zombies, spiders and rats a company meets are the ones whose rules are proved
    Wanted: Nineteen SRD records are met by the company in a form that does not fight as its record says, while another
      form of the same record does and is met by nobody (scripts/srd-creature-manifest.ts, "Placement review"): the
      zombie before zombie/mound (12 openings, 34 dens), spider/great/cave before spider/medium_spider (3 and 35), the
      rat before rat/cellar (5 and 29). Each pair is weighed against the same low company before a place is changed: a
      warning, an answer or a way round, and a loss that can be come back from. Where the proved form would make a fight
      nobody can decline unfair, the old one stays. The sample of encounters it reads (`bun scripts/srd-fidelity.ts
      --encounters`) is read again in CI, not here | the SRD branch's closeout
      (doc/architecture/mission-22/beta/srd-path.md), as it was brought in (28 December)
    Status: open (28 Dec)
    When: M22-beta, World

  @OR-13229 @P3 @requirement
  Scenario: The next monsters come in by the rule they share
    Wanted: 153 of the SRD's 445 monster records have a counterpart. By the rule each waits on: 55 with no special
      attack, 51 with spell-like powers (the pool the dretch and the mephits have now), 45 with an improved grab (a hold
      kept up and broken out of), 21 with a poison (Venoms compiles one from a line). Also a hydra's heads cut off and
      grown again, a creature with no score in a quality, darkvision at its distance, and made creatures that keep an
      identity of their own (Clone, Simulacrum, Create Greater Undead) | the SRD branch's closeout, as it was brought
      in (28 December)
    Status: open (28 Dec)
    When: M22-beta, World

  @OR-9729 @P2 @requirement
  Scenario: The xill carry their extraplanar powers
    Wanted: The xill are filed among the peoples (OR-9722), but of the SRD xill's extraplanar powers only the spell
      resistance is in the record: no planewalk (Su), no implanting of eggs, no four-armed grapple. Wanted: those
      written as abilities, SRD-accurate, so that the people's page tells them | books-1224 (24 December)
    Status: open (24 Dec)
    When: M22-beta, World

  Scenario: links a creature's spells to Magic with how often it casts them, never defining them again (OR-9724)
    Spec: test/features/world/bestiary-pages.pin.test.ts
    In: World › The bestiary read as a design instrument
    Test: links a creature's spells to Magic with how often it casts them, never defining them again (OR-9724)

  Scenario: heads a creature's traits "Feats", each still a link, in the book apart and in the frame (OR-9725)
    Spec: test/features/world/bestiary-pages.pin.test.ts
    In: World › The bestiary read as a design instrument
    Test: heads a creature's traits "Feats", each still a link, in the book apart and in the frame (OR-9725)

  Scenario: gathers what an entrance holds and invites a reader in, from the book's own entries (OR-9723)
    Spec: test/features/world/bestiary-pages.pin.test.ts
    In: World › The bestiary read as a design instrument
    Test: gathers what an entrance holds and invites a reader in, from the book's own entries (OR-9723)

  @OR-10790 @P3 @direction
  Scenario: A colour is one thing, whatever creature has it
    Wanted: Fire affinity and fire lineage are one trait, not two, and a colour variation gives its breath and
      its ward to any kind it is laid on: a red hyena-folk breathes fire. Today each lineage is a trait beside
      its affinity, and the red variation is for dragons alone | the owner, 29 November: "there's no separate
      'lineage' concept"; found in the transcripts and never filed (asks/2026-12-23-found-in-transcripts.md)
    Status: open (28 Dec)
    When: M23, Game

  @OR-11105 @P2 @requirement
  Scenario: Every kind of creature, and the dungeon's traps, are placed where a life may meet them
    Wanted: Of the creatures in the catalogue thirty-six kinds are placed nowhere, and a led life of a hundred moves
      meets two; Orsino's hundred traps and hundred furnishings of rooms are in our sources and none is in play. Each
      kind stands in some ground's table by what lives there; the traps come in by one form (what springs it, what it
      does, how it is seen, turned or used) drawn by the deep's own tables. Acceptance: no kind unplaced; the median led
      life meets five kinds; forty traps drawn, each seen, passed and sprung in a spec over the table | the owner, 28
      December (asks/2026-12-24-content-push.md)
    Status: open (28 Dec). 25 December (content/place): thirteen kinds given ground by their records. Seen in the open:
      the pass-marmot, the ridge-goat and the bone-kite on the heights; the fern-runner, the glide-lizard, the
      stilt-runner, the dawn-piper and the mud-skimmer in the woods, on the meadows and by the sea
      (test/small/open-country-kinds). Holding open ground, which no den could give them (test/small/holding-ground):
      the three-horn, the plate-back and the lantern-neck on the meadows, the shore-brooder and the sail-wings on the
      shore. The census had not read what a settlement keeps or what the country gives its deep (the dog, the cat, the
      cow), and reads them. Unplaced 33 to 17 of 134. What remains of the creatures: the hen, the horse, the pig, the
      sheep and the salt-ox (OR-11420); the bone-scuttler (OR-11421); the tyrant, the unicorn and the pegasus
      (OR-11422); and eight powers (the angel, the archon, the deva, the solar, the balor, the marilith, the colossus,
      the titan), which the summoning spells of the fifth circle and above call (two adventures show a deva and a
      titan), and which this pass left in no ground's table. And the meeting: a led life's line now says which kinds stood beside it
      (scripts/census/met.ts, `beside`), and the acceptance's five kinds is not yet read over lives. The traps are
      untouched.
    When: M22-beta, World

  Scenario: Every kind of harm is read for the placed kinds the worse for it, and each spell for its critical use
    Spec: test/small/weakness-census.test.ts
    In: the kinds of harm, each with a kind the worse for it
    Test: holds each count at what is kept or below

  Scenario: The dead of mist are the worse for force, and a Magic Missile out-damages a staff on them
    Spec: test/small/force-on-mist.test.ts
    In: the dead of mist, and force
    Test: a first-level mage's Magic Missile out-damages their staff and their fist on the barrow's spirits

  Scenario: What a thing is made of says what breaks it: metal and lightning, glass and sound, wood and fire, living wood and blight
    Spec: test/small/made-of.test.ts
    In: what a thing is made of, and the harm that breaks it
    Test: metal takes half again of lightning; clay and stone take it as it comes

  Scenario: A beast's body says what it is the worse for: the cold-blooded, the shelled, the sound-sighted, the rat
    Spec: test/small/by-its-body.test.ts
    In: a beast's body, and the harm it is the worse for
    Test: a first-level caster's least spell of the kind does more than their weapon or fist to the kind it answers

  Scenario: What a placed kind is the worse for is told in the first frame, on the spell's row and on its page
    Spec: test/small/weakness-told.test.ts
    In: what a foe is the worse for, told
    Test: is said on its page in the book: its own and its nature's in one line, its material's among its kinds

  @OR-11420 @P2 @requirement
  Scenario: The animals people keep stand where people keep them
    Wanted: The hen, the horse, the pig, the sheep and the salt-ox are placed nowhere. The dog, the cat and the cow are,
      by a settlement's own line (Communities.animals: every inn's dog, a household's cat, the animal an occupation
      names in data/generation/scenes/occupations.json), and the same line can field the rest: a carter's horse and a
      farmer's pig (their names are in folk.json already), a farm's hens, a shepherd's sheep beside the dog (an
      occupation keeps one animal today), a salter's ox. It changes the first town of every life, so it lands with a
      green full-lane run and the first hour's specs brought to the new truth. Acceptance: none of the five unplaced;
      a led life stands beside two kept animals in its first town (scripts/census/met.ts, `beside`) | a builder's
      reading for OR-11105, 25 December (content/place)
    Status: open (25 Dec)
    When: M23, World

  @OR-11421 @P3 @requirement
  Scenario: A kind added to a ground of the deep moves no other room
    Wanted: The deep composes a room's party by one weighted draw over every kind of its grounds (Parties.compose,
      src/world/parties.ts), so a kind given a habitat the deep reads (cave, barrow, ruin, fen, fells, heath, snow,
      desert, lake, river) draws again the rooms below the first level of every such deep: the ridge-goat written for
      the fells moved 100 of 1,161 sampled rooms under mountain countries, and was kept to the heights for it. Each
      kind by a key of its own (Draw.race, as the open country's animals are), so that one added takes the rooms it wins
      and moves no other. The bone-scuttler, a carrion-eater of the desert's bone-beds, waits on it. Acceptance: a
      kind added to a ground of the deep changes only the rooms it takes, in a spec over a sample; the one drawing
      again that the change costs lands with its world's pins; the bone-scuttler placed | a builder's reading for
      OR-11105, 25 December (content/place)
    Status: open (25 Dec)
    When: M23, World

  @OR-11422 @P3 @requirement
  Scenario: The tyrant, the unicorn and the pegasus are given the numbers and the temper their records speak of
    Wanted: Three kinds no ground can take as they are written. The tyrant, "a bulk-headed killer as long as a barn",
      falls alone to a first-level warrior 11 times in 12 in under three rounds, where a pair of wolves falls 9 in 12:
      it wants the SRD tyrannosaurus's numbers, and it lies in wait, so it is a keeper's or a den's and never the open
      country's (a danger there warns first). The unicorn is the SRD's and measures 18 with no temper written: with
      "defensive" and a grove it dens as a danger to go round, alone and rare (RegionEcology.recorded). The pegasus
      measures a third of a warrior with no temper written, and is a monster, so it is not among the animals seen:
      with "wary" and the heights it would be, were the open country's sightings to take a wary kind that is no animal
      | a builder's reading for OR-11105, 25 December (content/place)
    Status: open (25 Dec)
    When: M23, World

  Scenario: the pass-marmot, the ridge-goat and the bone-kite are seen on the heights, and nowhere else
    Spec: test/small/open-country-kinds.test.ts
    In: kinds placed in the open country by their records
    Test: the pass-marmot, the ridge-goat and the bone-kite are seen on the heights, and nowhere else
    Sources: OR-11105

  Scenario: an animal added to the records is seen where it wins a stretch, and moves no other sighting
    Spec: test/small/open-country-kinds.test.ts
    In: kinds placed in the open country by their records
    Test: an animal added to the records is seen where it wins a stretch, and moves no other sighting
    Sources: OR-11105

  Scenario: the small beasts of the lost country are seen in the woods, on the meadows and by the sea
    Spec: test/small/open-country-kinds.test.ts
    In: kinds placed in the open country by their records
    Test: the small beasts of the lost country are seen in the woods, on the meadows and by the sea
    Sources: OR-11105

  Scenario: a beast that holds its ground is one that warns first, on ground that is no site's and no country's own
    Spec: test/small/holding-ground.test.ts
    In: a beast that holds its ground in the open
    Test: is one that warns first, on ground that is no site's and no country's own
    Sources: OR-11105

  Scenario: a beast that holds its ground stands in a few stretches of its ground, away from every road and town, and moves no sighting
    Spec: test/small/holding-ground.test.ts
    In: a beast that holds its ground in the open
    Test: stands in a few stretches of its ground, away from every road and town, and moves no sighting
    Sources: OR-11105

  Scenario: a beast that holds its ground warns a company that comes on it, in its temper's plain words, and lets go one that goes on
    Spec: test/small/holding-ground.test.ts
    In: a beast that holds its ground in the open
    Test: warns a company that comes on it, in its temper's plain words, and lets go one that goes on
    Sources: OR-11105

  Scenario: the three-horn, the plate-back and the lantern-neck hold the meadows, each alone
    Spec: test/small/holding-ground.test.ts
    In: a beast that holds its ground in the open
    Test: the three-horn, the plate-back and the lantern-neck hold the meadows, each alone
    Sources: OR-11105

  Scenario: the shore-brooder holds the sea's shore alone, and the sail-wings by the pair
    Spec: test/small/holding-ground.test.ts
    In: a beast that holds its ground in the open
    Test: the shore-brooder holds the sea's shore alone, and the sail-wings by the pair
    Sources: OR-11105

  Scenario: what led lives meet reads the kinds that stand where a life stands, a group by its members, people apart
    Spec: test/met-night.test.ts
    In: what led lives meet, read every night
    Test: reads the kinds that stand where a life stands, a group by its members, people apart
    Sources: OR-11105

  Scenario: the bestiary census counts what a settlement keeps and what the country gives its deep
    Spec: test/small/deep-bestiary.test.ts
    In: the bestiary the world fields
    Test: what a settlement keeps and what the country gives its deep are placed
    Sources: OR-11105

  Scenario: A sign before the dragon gives a reason to take the long way
    Spec: test/features/world/the-big-dungeon.pin.test.ts
    In: World › The Big Dungeon under the old woods
    Test: offers a detour for the ring against the dragon drawn below the works
    Sources: OR-11451

  Scenario: Taking the ring retires the warning
    Spec: test/small/gear-worn.test.ts
    In: a ring against the dragon
    Test: points the way until the ring is taken and lets the finder wear it
    Sources: OR-11451

  Scenario: A dretch recovers its two spells after a night
    Spec: test/daily-uses.test.ts
    In: spell-like powers
    Test: keeps separate powers through fights and restores each once per day

  Scenario: Each hydra heals before biting
    Spec: test/srd-defenses.test.ts
    In: hydras
    Test: heals before acting and rolls one bite per head at any rank

  Scenario: The flooded halls can have a hydra at the hoard
    Spec: test/srd-defenses.test.ts
    In: hydras
    Test: draws the five-headed hydra as a warden in the flooded halls

  Scenario: A departing creature lets go of its victim
    Spec: test/fell-owlbear.test.ts
    In: a departing grappler
    Test: releases only its own physical holds on flight, expiry, dismissal or replacement

  Scenario: Two yielding guards leave two axes the company can take
    Spec: test/deep-leaves.test.ts
    In: what a band of the deep leaves where it was
    Test: leaves a recoverable battleaxe for each yielding gnoll guard

  Scenario: Fire elementals ignite foes according to size
    Spec: test/srd-slices.test.ts
    In: the SRD golems and elementals
    Test: checks the size of a fire elemental for each slam that can set a foe alight

  @OR-13914 @P2 @direction
  Scenario: A badger met in the wild may be watched, scared off, hunted, fed, befriended, taken along and taught
    Wanted: "Encounters must not be synonymous with combat." The badger is the test of it, and no pet quest is written
      for one: each of those is a general act upon any beast, by the dispositions, ties and spells there are. One that
      comes along is of the company, and what was done with it is seen in later meetings | the owner, 30 December
      (asks/2026-12-30-territory-and-drama.md, DR-638)
    How: first a reading: which of the seven acts a badger answers to today, by what machinery, and what is missing;
      then the general pieces, one at a time. Acceptance: the same acts work upon a second beast with nothing written
      for it; a spell for beasts changes one of them. Beside OR-6100, OR-8054, OR-1126
    Status: open (30 Dec)
    When: M22-gamma, World
