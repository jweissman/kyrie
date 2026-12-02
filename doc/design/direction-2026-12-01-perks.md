# Perks: the reverse map of the game (direction, gamma's groundwork)

The owner, 1 December (evening):

> Perks are a very important idea: granting skills, abilities, bonuses, from microperks to game-breaking changes. Since
> any feature can be intensified by a perk, perks are a reverse map of what's implemented; measure it.

This document designs the perks of Westernesse from what the game has today. Every perk names the engine element it
touches, so the perk-map builder (perkmap-1201) can count it, and a builder can make it. A perk the engine cannot hold
today is marked **seam**, and the seams worth filing are rows OR-6070 to OR-6087 (§11).

It joins and does not replace:

- OR-153 (perks at creation: CreationPerks, five, one per Atlas family);
- OR-1083 (a perk at every level);
- OR-1200 (fatigue) and OR-1202 (command points and declared budgets);
- the combination perks (doc/features/I-play/combination-perks.feature), the perks that make the impossible possible
  (perks-unlock.feature) and charm slots (charm-slots.feature): each is empty today, and this document gives them their
  first wanted scenarios;
- doc/design/direction-2026-11-29-standing.md, the paths (the owner, 29 November: a start perk, a quest chain to two or
  three more, an endless source, a legendary ability) and the Arcana's forbidden cards.

The tie-breaker is the doctrine. A perk earns its place when the player, having chosen it, sees the world answer:
a row that was not there, a check that now passes, a colour seen one place sooner. A perk that only moves a number
the player never sees is a microperk at most, and there should be few of those on offer at once (composition by
contrast: the first town is thin, so a perk that opens a way in it is felt).

**Grounding.** What exists, read from main on 1 December:

| what | where | count |
|---|---|---|
| creation perks, one per Atlas family | src/creation/creation-perks.ts; traits.json, category `perk` | 5 |
| traits (signs, natures, callings, perks, lineage, ways) | data/catalog/traits.json | 52 |
| Orsino traits (feats, specializations, party, affinity…) | data/catalog/orsino/traits.json | 100 (10 feats) |
| feats past the fifth level | `take_feat` (data/rules/care.kyr): at 5, 10 and 15 | |
| the six heroic attributes | `Attribute`; ancestries' and professions' scores | 6 |
| skills | data/catalog/skills.json | 24 |
| weapon kinds | data/catalog/items/arms.json, `weapon.kind` (54 arms) | 19, and unarmed |
| armour | data/catalog/items/armour.json, `armor.type` × `armor.weight` (18 pieces) | 4 types, 3 weights |
| arcane schools | spells' `school`; the schools emblem set | 8 |
| divine domains (the orders) | data/catalog/religion.json `domains` | 18 |
| professions (the portraits') | data/catalog/professions.json, 13 kinds | 383 |
| backgrounds (Orsino's) | data/catalog/backgrounds.json, 14 kinds | 215 |
| callings | data/catalog/classes.json | 8 heroic, commoner, noble |
| ancestries | data/catalog/ancestries.json | 22 (6 playable) |
| standings | data/standing/standings.json | commoner, hero, aristocrat, prince |
| Atlas aspects | data/rules/atlas.mercy | 5 toned, 2 iconed |
| region terrains | LandCover.profiles, regionPeoples | forest, marsh, mountain, frost, desert |
| fight grounds | Environment.of | the region's terrain, `urban`, `cave` |
| resources | gold, rations (data/rules/needs.kyr, care.kyr), light (torch, candle, lantern; `bonuses.light`) | 3 |
| deeds | src/presentation/deeds.ts | 7 |
| emblems (glyphs) | data/paintings/emblems.json | 12 sets |

**The engine's perk vocabulary today.** A perk is a trait (`category: perk`), and a trait carries:

- `modifiers` (src/rules/modifiers.ts): toHit, ac, evasion, hide, bonusDamage, bonusMeleeDamage, damageReduction,
  criticalRangeIncrease, initiative, allRolls, saveVersusAll, saves by kind, attributes, resistances, immune,
  bonusHealing, bonusSpellDC, bonusSpellDamage, tempHp, extraAttacksPerTurn, reflectDamagePercent, force,
  concealment, resist, seeInvisible;
- `skills` granted, `checks` (a bonus to a skill's checks), `automaticChecks` (a check that passes by proof: the
  Mathematician's);
- `grants.abilities` (an ability or spell known), `spellAccess` (a school or domain opened);
- `perks[]`, each with `bonuses` (spellDuration, goldMultiplier, loot, abilityDamage, search, light) and `triggers`
  (onKill, onLevelUp, onOffensiveCasting), held only `environment` (a terrain, `urban`, `cave`) or with a `weapon`
  (its weight, melee or missile) where it says so;
- `requires` (an ancestry, a calling, a level, a company's formation) and `excludes`;
- the Atlas's `Reach` (data/rules/atlas.mercy): how many places off an aspect is perceived, `by` a capability, which a
  perk can name.

And a Kyr act can require a capability (`capable(actor, perk)`), so a perk can open an act no one else has: the
strongest kind, and the one the doctrine likes best.

## 1. The taxonomy

### Tiers

| tier | what it changes | offered | at once on the sheet | glyph |
|---|---|---|---|---|
| **microperk** | one number in one place: +1 on one skill's checks somewhere, a tenth off a price, an hour more light | by profession, by charm, a few at a level | many (the owner's ten-by-ten of tiny badges) | none: a tally (§10) |
| **minor** | one element intensified everywhere: a skill's checks +2, an attribute +1, a weapon kind's focus | at every level, at creation | a column | none: a tally |
| **major** | a rule changed or a capability granted: an act only its holder has, an aspect seen sooner, a trade-off | at creation's last page; at the levels of an act's turn (3, 5, 7, 10…); by the second list | a handful | its own, unique |
| **legendary** | the end of a path: what nowhere else in the game gives | once, at a path's end (fully trained, paid or quested) | one or two in a life | its path's, in the legendary ring |
| **legend** | an ultra-perk unlocked by an achievement: the world remembers the deed and bends to it | never chosen: earned by a deed | as earned | its own, in the prismatic ring |

A tier is a budget, not a strength label. A microperk may be +1; a major must be *felt*: the acceptance for every major
perk is a spec where the perk's holder sees a row, a mark or an outcome that a life without it does not.

### Kinds

| kind | shape | engine | example |
|---|---|---|---|
| **boost** | more of what is already there | modifiers, checks, bonuses | *Strong Back*: strength +1 |
| **trade-off** | less of one thing for a larger change elsewhere | modifiers negative and a rule or a grant | *Lean Years*: strength −2; a gap too narrow for others (bars, a window, a crawl) is a way |
| **rule change** | a rule reads differently for its holder | a Kyr act's `Requires` with `capable`, automaticChecks, a trigger | *Howdy, Sheriff*: every townsperson in a desert town can be asked about strangers |
| **capability grant** | a skill, an ability, a spell, a slot | skills, grants.abilities, spellAccess, a sheet slot | *Second Satchel*: a charm slot |
| **lens or perception** | an aspect seen that was hidden, or seen sooner | Reach by the perk; a sense; a lens earned | *Far-seeing*: the aim's gold one place further, in act I |

A perk has exactly one kind, the one its acceptance proves. A trade-off is a kind of its own because its cost must be
shown before it is chosen (the row says both halves).

### The perk test

The owner's product brief (1 December) gives the acceptance for every major perk, and for every legend:

> What can this protagonist now perceive, attempt, produce or accomplish that they could not before?

A perk that answers only "the odds are better" is a microperk at most. A major is a **new verb, not better odds**: with
dexterity, catch a falling thing or slip under a closing gate; with a mace, break what bars a way. Where a major in this
document carries a number, the number is its lesser half and the verb is what it is offered for. The acceptance spec of
a major checks the verb: the holder is offered an act, sees a mark or reaches an outcome that a life without it is not.

### Depth of change

A major or a legend is graded by how deep its change goes (the brief's substrate and depth), so a level's offer and a
legend's place can be weighed:

| depth | what changes | examples here |
|---|---|---|
| **reveal** | the holder perceives what was there | the five colour majors; Leaf-Reader; Old Masons' Marks; Ear to the Wall; Omniscience |
| **enable** | the holder can attempt an act no one else can | Howdy, Sheriff; Lean Years; Reckless; Bone-Breaker; Fairy Ring; Ariadne's Thread |
| **transform** | the holder's act changes a thing or a place for a time | Stone to Mud; Call the Storm; Eclipse; Wild Shape; Thrall |
| **establish** | the holder's act writes a lasting fact to the world | The Law Is Written; Spring of Life; Sanctuary; Unbreakable Seal; Kingmaker (legend) |
| **transfigure** | the holder becomes another kind of being, or the world's rule for them changes for good | The Lich's Bargain; the Winter Queen; Thrice Raised; the Unborn King crowned |

A level's major offers are mostly reveal and enable; transform from the act-two levels; establish at a path's
legendary; transfigure only by a legend, a secret conjunction or a forbidden Arcanum. The census counts the depths, so
the map shows where the game is all reveal and no establish.

### One capability, many origins

A capability given by a teacher, a charm, a calling or a deed is **one thing in the engine**, not four
implementations. The engine already has the form: a capability is an id the world relates, `capable(company,
capability)` and `brings(member, capability)` (data/rules/core.kyr), written from what each member has
(CreatureFacts: skills from a calling, a background, an item worn), and read by every act's `Requires` and by Reach's
`by`. So:

- **A perk grants capabilities; it does not implement them.** The perk record's `grants` names capability ids
  (`beast_speech`, `lean`, `vault`, `howdy_sheriff`). The act the capability opens is written once, in the module that
  owns the place, requiring `capable(actor, beast_speech)`.
- **Every origin is a source of the same id:** a calling's `skills`; a background's; a charm's (an item's skills, so a
  carried card or trinket); a teacher (`learn_skill`, `train_member`); a perk (a trait's `skills`); a deed (a legend:
  OR-6080). The sheet says where each came from (capability-sources.feature), and losing one source (a charm put away)
  loses the capability only if no other source gives it.
- **Capabilities are catalog entries:** data/catalog/skills.json already holds capabilities that are not checks
  (`light`, `sunlight`, `knell`, `oath`, `reading_the_dead`: `rests` none). A new verb is a new entry there, with its
  description; a perk adds no new kind of thing.
- *Beast Speech* is the worked example: the nature domain's start, the druid's teaching, a fox charm and the deed of
  sparing a beast all assert `brings(member, beast_speech)`; the one act "Ask the {animal}" requires it.

### When perks are offered

- **At creation**, last, before the name (OR-153; CreationPerks today): one major from the first list. The constrained
  starts are perks here too (the Gladiator: review-1201-product).
- **At every level, at least one** (OR-1083): a minor, or three microperks; at the act turns (3, 5, 7, 10, 15) a major
  instead. Feats (`take_feat` at 5, 10, 15) become one source of that level's offer, not a separate track.
- **By profession:** the profession's microperk at creation, and its path (owner-paths-1129): a quest chain to two or
  three more, the endless source (plying the trade), and its legendary.
- **Found or earned:** a charm carries a perk and fits any slot (owner-book-and-charms-1127); a book read
  (`read_item`) can teach one; a deed earns a legend.
- **The second list.** Perks unlocked by a *conjunction* of the life's facts (start terrain, profession, calling,
  ancestry, sign, standing, a deed, a fact known). The second list is shown beneath the first only when it has a perk
  the life qualifies for, and each of its perks names its conjunction in the row's detail ("Desert, and the law").
  - Most conjunctions are visible once qualified. About one in fifty is **hidden**: offered only if the player *knows*
    of it (a book read, a rumour heard: §7), so knowing the world pays at creation (review-1201-product's hidden
    conjunctions).
  - The jackpot path (owner-planes-creation-death-1129) is a hidden conjunction whose second list holds several majors.

### A perk's record

Every perk, of every tier, is one entry with these fields (the perk-map builder's census reads them):

```
id, name, tier (micro|minor|major|legendary|legend), kind (boost|trade-off|rule|grant|lens),
depth (reveal|enable|transform|establish|transfigure: majors and above), grants: [capability ids],
elements: [the perk map's axes it touches, §2], engine: [the vocabulary above it uses],
offered: creation|level|profession|found|second-list|deed, requires: the conjunction, glyph (major and above),
line: what it changes in play, in one sentence
```

`elements` and `engine` are what make the map measurable: an element with no perk is a hole; an engine field no perk
uses is unexplored.

## 2. The perk map's axes: every perkable element today

Each element below exists in the code or the data. For each: what a **boost** is, what a **trade-off** is (what is
given up, what is gained), and what a **rule change** is. The named perks are those of §3 to §9 where one is designed;
the rest are the shapes a later wave fills. Each cell names its engine element.

### 2.1 The six heroic attributes

Fully designed in §4. The shape: a boost is `modifiers.attributes.<a>` +1 (minor) or +2 (major, with a cost); a trade-off
lowers the attribute and pays in a rule; a rule change makes the attribute stand in for another in one check
(`rests` read from the perk, a **seam**: OR-6075).

| attribute | boost | trade-off | rule change |
|---|---|---|---|
| strength | +1, carries the harvest home | −2 for narrow ways (*Lean Years*) | brawn rests on constitution (*Mule-stubborn*) |
| dexterity | +1, light fingers | −2 for holding a doorway no foe passes (*Heavy-Footed*) | lockwork rests on intelligence (*Theory of Locks*) |
| constitution | +1, iron gut | −2 for a fatigue point a day (*Burning Bright*) | death saves roll twice, keep the better (*Hard to Kill*) |
| intelligence | +1, quick study | −2 for deception +2 and insight that cannot be lied to (*Unlettered Cunning*) | lore rests on wisdom (*Old Wives' Lore*) |
| wisdom | +1, patient | −2 for striking first out of any talk (*Reckless*) | insight rests on charisma (*Warm Read*) |
| charisma | +1, bearing | −2 for going unseen alone (*Lone Wolf*) | intimidation rests on strength (*Big Shadow*) |

### 2.2 Skills (24)

`checks.<skill>` is the boost; `automaticChecks` the strongest rule change; a trade-off gives up a skill's checks
for another's automatic pass.

| skill | rests | boost | trade-off | rule change |
|---|---|---|---|---|
| mathematics | int | checks +2 | — (the Mathematician's own) | a proof stands for evidence once a day (*Lemma*) |
| woodcraft | wis | checks +2; in forest +3 | −2 persuasion: beasts never start a fight with you (*Feral*) | tracks read show the beast's lair as a place (*Spoor*) |
| lockwork | dex | checks +2 | −1 stealth: a lock opened leaves no trace, its keeper never knows (*Clean Pick*) | a lock read once opens again without a check |
| trapwork | dex | checks +2 | −2 initiative: a trap found is taken, carried, set elsewhere (*Trap-Taker*, seam OR-6077) | a trap seen marks danger one place sooner |
| mending | wis | checks +2, bonusHealing +1 | −1 toHit: a fallen companion mended is up with half health | `rest` mends poison too |
| wayfinding | wis | checks +2 | a road walked costs a watch more, but never loses the way | a region's roads known before walking them (the skill's meaning, made a lens) |
| digging | con | checks +2 | — | a cave-in dug through in half the time (act time: seam OR-6077) |
| climbing | str | checks +2 | — | climbs without the right equipment (Environment.heights) |
| reading_the_dead | — | — | — | consecrated light shows the names without a light carried |
| stealth | dex | checks +2; in town +3 | −1 ac: a slip past also takes from a pocket (*Brush Past*) | slipping past a guard leaves it unaware for the next visit |
| lore | int | checks +2 | −2 woodcraft: every book read teaches a second fact | an item's properties read without a check |
| astronomy | int | checks +2 | — | `watch_sky` tells the next day's weather and a sign's omen |
| rites | wis | checks +2 | — | a grave laid to rest gives back one thing of the dead's |
| brawn | str | checks +2 | — | a door held stays held for the company's retreat |
| light | — | `bonuses.light` +1 hour | — | a light that cannot be put out by wind or water |
| knell, oath | — | — | — | (the Stone-Singers' and the Water-Wardens': single-place skills, perked only by their adventures) |
| sunlight | — | `bonuses.light` | — | undead cannot close to melee while it burns |
| persuasion | cha | checks +2 | −2 intimidation: a refusal never closes the topic | a price talked down stays down for the day (seam OR-6076) |
| deception | cha | checks +2 | −2 insight: a lie that holds becomes a fact the town believes | a disguise is a held act (seam) |
| intimidation | cha | checks +2 | −2 persuasion: a foe faced down flees the fight (`flee`) | a band faced down before the fight never starts it |
| insight | wis | checks +2 | −1 deception: a lie told to you is marked deep blue (Shade `sure`) | what a speaker wants becomes a topic to ask |
| tumbling | dex | checks +2 | — | a fall of one storey takes no harm |
| performance | cha | checks +2 | — | `sing_supper` pays coin as well as supper |

### 2.3 Weapon kinds (19, and unarmed)

Boost: `perks[].weapon` holding `toHit` +1 with the kind (the **focus**, minor, §5.2). Trade-off: drop the off-kind's
proficiency for criticalRangeIncrease with this one. Rule change: an act the kind alone gives (a **mastery**, major,
§5.2). Kinds: axe, polearm, blade, club, bow, dart, whip, crossbow, flail, mace, pick, warhammer, morningstar, staff,
shuriken, sling, spear, trident, javelin; unarmed (the monk's fist).

`Perk.weapon` holds weight and melee or missile today, not kind: a **seam** (OR-6074), the first wave's commonest.

### 2.4 Armour (4 types, 3 weights)

Types: cloth, leather, metal, inherent (chitin, shell, crystal, feathers, fur, spine: a people's own). Weights: light,
medium, heavy. No shields are in the catalog. Boost: ac −1 in the type (a **focus**). Trade-off: a heavier type worn
without its stealth −2 or its evasion loss. Rule change: an act the armour gives (§5.3). Holding a perk by armour worn
is a **seam** like the weapon's (OR-6074).

### 2.5 Magic: the eight schools and the eighteen domains

Schools: abjuration, conjuration, divination, enchantment, evocation, illusion, necromancy, transmutation (the mage's,
the bard's). Domains: chaos, darkness, death, knowledge, life, light, love, magic, nature, oceans, order, poison,
storms, trickery, war, travel, hospitality, remembrance (the cleric's; a deity holds one to four).

- boost: `bonusSpellDC` or `bonusSpellDamage` with the school's spells, `spellDuration`; one more slot of the first
  level (*Mana Focusing* is Orsino's);
- trade-off: a school forsaken (no spells of it) for the path's spells a level early;
- rule change: a spell cast outside a fight writes to the world (OR-1097's world writes): the path's legendary.

Each has a path of four (§5.4, §5.5).

### 2.6 Professions and backgrounds

383 professions in 13 kinds (data/catalog/professions.json) and 215 backgrounds in 14 (backgrounds.json): wild, roads,
mechanisms, shadows, healing, faith, learning, earth, arms, water, stage, trade, court, margins. Boost: the kind's
skill checks +1 at its venue. Trade-off: the trade's coin given up for its contacts. Rule change: plying the trade (an
act only the profession has: the endless source). Every profession's microperk is in §5.1.

### 2.7 Callings (8 heroic, and the commoner's and the noble's)

| calling | boost | trade-off | rule change |
|---|---|---|---|
| warrior | a second blow on a kill (`onKill` trigger) | no spells ever, for extraAttacksPerTurn at level 4 | *taunt* also pulls a foe off a frail companion |
| mage | a slot of the first level | hitDie 4 → 3 for a slot of every level | a spell prepared at rest is cast once without a slot |
| thief | backstab ×1.5 (`abilityDamage`) | no metal armour ever, for evasion 2 | a pocket picked in talk (`steal_by` from the talk) |
| cleric | bonusHealing +1 | one domain forsaken, for a domain's legendary a level early | the shrine's god speaks once a day (an ask) |
| bard | status lasts +1 turn (`spellDuration`) | no heavy weapons, for inspire on the whole company | a song in an inn opens one topic in every listener |
| ranger | an animal companion stronger (Natural Bond) | no town lodging rest, for camp rest as good as an inn's | a quarry named is tracked across hexes |
| monk | evasion +1 | no armour or weapon ever, for damageReduction 2 | *meditate* restores a fatigue point |
| mystic | saves vs magic +1 | hitDie 6 → 4 for a power known | a thought read in talk (`read_feeling` without a check) |
| commoner | a living's coin +1 a day | — | hired by the day for any town's work |
| noble | known +1 | — | a creditor put off a day with a word |

### 2.8 Ancestries (22; 6 playable)

Boost: the people's best score +1. Trade-off: a people's lineage (Small, Large) given up or doubled. Rule change: the
people's homeland and plane (owner-planes-creation-death-1129) open a way: the dwarf's stone, the elf's Arcadia.

| ancestry | boost | trade-off | rule change |
|---|---|---|---|
| human | one more minor at level 1 | — | a second list from any two of your facts, not three |
| elf | dex +1 | con −1, sleep 4 hours (rest's time: seam OR-6077) | the forest's knowledge reach +1 |
| dwarf | con +1 | dex −1, poison immune | stone doors and walls read for hidden ways (search +2 in cave) |
| lizardfolk | str +1 | cold resist −0.25, a bite | holds breath: a flooded way is a way |
| catfolk | dex +1 | con −1, a hidden Tethys mathematics | violet reach +1 everywhere (time-displaced: the jackpot's seed) |
| birdfolk | dex +1 | str −1 more, glide | a fall is a glide; a high place's view sets far places |
| goblin, gnoll, glimmerkin, halfling, gnome, half-elf, half-orc, sylph, undine, fae, minotaur, ogre, merfolk, fishfolk, kobold, troll | the best score +1 | the people's weakness −1 for its gift doubled | the people's homeland's way (§2.10's terrains) |

### 2.9 Standings

| standing | boost | trade-off | rule change |
|---|---|---|---|
| commoner | the store-keeper vouches at 15 coin, not 20 | — | a day's work pays in a skill as well as coin |
| hero | — | — | (the default: no standing perk) |
| aristocrat | known +1 | the creditor's hundred due on the third day, for a second hireling free | a command point a day (§6) |
| prince | the claim's first witness won | the rival's band larger, for a retainer | the rival can be talked round |

### 2.10 Atlas colours, terrains

The Atlas's toned aspects (data/rules/atlas.mercy): gold `undertaking` (the aim), red `danger`, green `payoff`, blue
`knowledge`, violet `wonder`; and the iconed `companionship` and `exploration`.

- boost: a `Reach` by the perk, one place further;
- trade-off: one colour's reach given up for another's two;
- rule change: the colour's lens in act I (the owner: "see the lens even in act I"), and a resilience by the colour's
  stat challenge (red strength contests, blue intelligence: owner-planes-creation-death-1129).

Terrains: the regions' five (forest, marsh, mountain, frost, desert), and the fight grounds `urban` and `cave`
(Environment.of). Covers: meadow, wood, heath, fell, peak, fen, sea, lake. Boost: a perk held `environment` (exists).
Trade-off: a terrain's gift for another's penalty. Rule change: a way only the perk sees (a cover passable). The
colour × terrain table is §3.

### 2.11 Resources

| resource | boost | trade-off | rule change |
|---|---|---|---|
| gold | `goldMultiplier` 1.1 (*Provident*) | coin from fights none, from trade ×1.5 | a debt can be paid in work |
| rations | one ration feeds two meals (seam OR-6078) | rations carried halved, forage in wild | camp in wild costs no ration once a day |
| light | `bonuses.light` +1 hour (the Lantern's gift) | light carried none, darkvision a place | a light lit never gutters in wind |

### 2.12 Talk, travel, combat roles

- **Talk** (talk_to, ask, talk_round, read_feeling, pass_off, face_down, tell, sing_supper): boost a check; trade-off
  one talk act's check for another's pass; rule change a topic opened (a question grounded in the perk: the sheriff's
  "Seen any strangers?"). The owner's ruling holds: a question is offered only on grounds the character has, and a
  perk is grounds.
- **Travel** (go, journeys' legs, camp, wayfinding, the compass): boost a leg's time (seam OR-6077), trade-off speed
  for safety (fewer wandering foes), rule change a cover passable (fen, fell) or a way known unvisited.
- **Combat roles** (the front that guards and taunts; the striker; the back rank of bows and spells; the healer; the
  leader who inspires): boost the role's act; trade-off the role's weakness for its strength doubled; rule change a
  role's act given to another calling (a bard who guards).

## 3. The Atlas colours × the terrains

### The colour perks themselves (the first list, at creation)

The five creation perks of CreationPerks stay, and each becomes its colour's **major**: it shows its colour's lens in
act I, before compactification's surfaces are earned (the owner, 1 December: "see the lens even in act I"), and gives
a resilience by its colour's stat challenge (red strength, blue intelligence: owner-planes-creation-death-1129).

| perk (today's id) | colour | what changes in play | engine |
|---|---|---|---|
| Far-seeing (`far_seeing`) | gold | the aim's next way is marked one place further; insight; will +1 | `Reach undertaking places +1 by far_seeing`; skills; saves |
| Keen-eyed (`keen_eyed`) | blue | what is to be learned is marked one place further; lore; intelligence saves +1 (madness) | `Reach knowledge +1`; skills; saves.insanity |
| Tactician (`tactician`) | red | a danger is reckoned one place off, before it is met; initiative +2; strength contests +1 | `Reach danger +1`; initiative; checks.brawn |
| Haggler (`haggler`) | green | what is to be gained is marked one place further; persuasion | `Reach payoff +1`; skills |
| Mathematician (`mathematician`) | violet | the uncanny is marked one place further; proof passes mathematics | `Reach wonder +1`; automaticChecks |

A sixth colour for dexterity's challenges is a candidate the owner named (29 November); this document designs no
perk for it, so that the five stay whole until the owner decides.

### The forward-designed builds

Each cell is a build the world can grow into: an archetype, a **major** on the second list, and sometimes a second
perk (minor). The conjunction is always the start terrain (creation's `terrain`, the country the first town is in:
held as a fact of the life by OR-6071) and one more fact of the life. The model is the owner's own:

> desert + blue = a sheriff (cowboy-investigator), a perk "Howdy, Sheriff" on the second perk list if desert was rolled
> and a law profession chosen.

**The law professions** (the sheriff's conjunction, and others'): reeve, jurist, lawyer, lawgiver, advocate, official
(court); magistrate, judge, beadle, quaestor, tax_collector (backgrounds' court); jailer, gatekeeper, game_warden
(arms); warden, bounty_hunter, executioner (backgrounds' arms).

The two grounds beyond the regions are where the reference game is played: **town** (`urban`: the first town) and
**below** (`cave`: the first dungeon). They have no start terrain, so their conjunction is a profession or calling and
a fact earned (a descent made: the deed OR-6080 holds).

#### Gold: the aim (wisdom, insight, divination)

| ground | archetype | perk | conjunction | what changes in play |
|---|---|---|---|---|
| forest | the hermit-guide | **The Green Road** | forest, and a ranger or a wild or faith profession | in forest, the aim's way is gold two places off (Reach undertaking, `environment` forest), and wayfinding there passes without a roll (automaticChecks held by ground: seam OR-6081) |
| marsh | the fen-lantern seer | **Wisp-Wise** | marsh, and insight (a sign, a faith profession) | `wait_for_dark` in fen shows a way through it toward the aim: a fen cover is a way for the company (a Kyr act requiring `capable(wisp_wise)`) |
| mountain | the sky-augur | **Cairn Omen** | mountain, and astronomy | `watch_sky` at a fell or peak gives the aim's bearing for a day (the compass, held a day) and says the next fight's danger in words (the reckoning, told before it is met) |
| frost | the long-night skald | **Fireside Counsel** | frost, and a stage or faith profession | a camp in frost tells the aim's next step as a fact known (`knows`) and gives insight +2 until the next camp |
| desert | the star-pilot | **Night Caravan** | desert, and astronomy or a roads profession | journeys by night in desert lose no way and no one is weary of the heat; the aim's gold is seen across the hex at night (Reach by the hour: seam OR-6081) |
| town | the confessor | **Everyone's Confidant** | a faith or court profession | in a settlement, each townsperson's first talk has one question that leads toward the aim, grounded in the confession (a topic requiring the perk) |
| below | the thread-keeper | **Ariadne's Thread** | wisdom 13, and a descent made | below, "Follow the thread back" is one act to the surface from any room visited; the aim's way down is gold two rooms off |

#### Blue: what is to be learned (perception, knowledge, lore)

| ground | archetype | perk | conjunction | what changes in play |
|---|---|---|---|---|
| forest | the warden-naturalist | **Leaf-Reader** | forest, and woodcraft or a wild profession | search in forest +2 (`bonuses.search`, `environment` forest: today's vocabulary); a beast's lair is known as a place from its spoor |
| marsh | the bog-antiquary | **Peat-Reader** | marsh, and lore | a search of fen draws once a day from the drowned table (Deem): an old thing with the fact it teaches |
| mountain | the surveyor | **Lay of the Stone** | mountain, and an earth profession | a hidden way through stone is marked blue a place before it is reached (Reach knowledge for hidden passages); search +2 in cave |
| frost | the ice-reader | **Read the Ice** | frost, and wayfinding or a water profession | a frozen lake or sea is a way after a wayfinding check, and what the ice holds is seen (a find beneath, blue) |
| desert | the sheriff | **Howdy, Sheriff** | desert, and a law profession | in a desert settlement, every townsperson can be asked "Seen any strangers?" (a topic only the sheriff has): the answer names an outlaw or a stranger and where they were seen (`knows`); insight +2 against a lie where the place has a law (`Environment.laws`) |
| | | *Wanted Poster* (minor) | the sheriff's | a notice read names a foe and its lair: the lair is a place, and its danger is reckoned |
| town | the eavesdropper | **Ear to the Wall** | a shadows or court profession, and insight | `listen` in an inn tells once a day what the town knows and would not say (a fact no talk gives) |
| below | the delver-scholar | **Old Masons' Marks** | lore or a mechanisms or earth profession, and a descent made | below, the walls read: the next room's shape is known (Reach exploration +1), and a trap read once is never sprung (trapwork passes there) |

#### Red: a danger seen (tactics, logistics, strategy; strength contests)

| ground | archetype | perk | conjunction | what changes in play |
|---|---|---|---|---|
| forest | the ambusher | **Greenwood Ambush** | forest, and a bow focus or a ranger | a fight in forest the company saw coming: it acts first, and its first round's blows +2 to hit (the fight's `moment`; first-round modifiers: seam OR-6081) |
| marsh | the reed-stalker | **Sunk in the Reeds** | marsh, and stealth | concealment 20 in marsh (`modifiers.concealment`, `environment` marsh: today's vocabulary), and once a day `slip_past` a band there without a roll |
| mountain | the pass-holder | **Hold the Pass** | mountain, and a warrior or arms profession | at a narrow way (Environment.heights: stair, ladder, shaft, climb), damageReduction +2 and the holder's taunt draws every foe |
| frost | the winter wolf | **Winter's Teeth** | frost, and any weapon focus | hunts the snow by night: in frost at night, a band seen is the holder's to fight or to let pass (`slip_past` without a roll); cold resist 0.5; never weary in frost (Environment.weary reads the perk: seam OR-6081) |
| desert | the sand-raider | **Sandstorm Rider** | desert, and a mounted profession (spahi, charioteer, broncobuster, forerider, equestrian) | rides through a sandstorm: in desert weather the company would shelter from, a journey goes on, and a band met in it is charged before it forms (initiative +4, `abilityDamage.charge` 1.5; the weather's hold on travel read through the perk: seam OR-6077) |
| town | the watch-captain | **Know the Alleys** | an arms or shadows profession | loses a pursuer in the streets: a fight in a settlement can always be left by the alleys (the moment's retreat, PT-10, never held); initiative +2 there (`environment` urban) |
| below | the corridor sergeant | **Corridor Drill** | a warrior or arms profession, and a descent made | below, the guard covers two companions, and a retreat to the last room is never held (`held` stays 0) |

#### Green: what is to be gained (trade, barter, economics)

| ground | archetype | perk | conjunction | what changes in play |
|---|---|---|---|---|
| forest | the forager | **Woodland Larder** | forest, and a wild or trade profession | a camp in forest eats no ration once a day (seam OR-6078), and `gather` there yields one more (`bonuses.loot`, `environment` forest) |
| marsh | the eel-trader | **Fen Market** | marsh, and a water or trade profession | `gather` in fen yields a ration, and a search there finds one more valuable (`bonuses.loot`, `environment` marsh) |
| mountain | the prospector | **Colour in the Pan** | mountain, and an earth profession | once a day, digging at a stream or fell draws a gem from the gems table (a Kyr act requiring the perk) |
| frost | the fur-factor | **Pelt Price** | frost, and a wild or trade profession | a beast killed in frost leaves a pelt (`triggers.onKill.gold`), and furs sell for half again (seam OR-6076) |
| desert | the caravan-master | **Water Is Coin** | desert, and a roads or trade profession | coin a tenth more in desert (`goldMultiplier`, `environment` desert); rations bought in one town sell for twice in the next (seam OR-6076) |
| town | the fence | **No Questions Asked** | a shadows or trade profession | a valuable from below sells at its full appraisal once a visit (seam OR-6076), and `appraise` needs no roll |
| below | the treasure-hunter | **Nose for Gold** | an earth or shadows profession (treasure_hunter, dungeon_delver, scavenger…) | below, `bonuses.loot` +1 (`environment` cave), and a cache's green is seen a room further (Reach payoff) |

#### Violet: the uncanny (wonder, magic, mathematics)

| ground | archetype | perk | conjunction | what changes in play |
|---|---|---|---|---|
| forest | the grove-geometer | **Fairy Ring** | forest, and mathematics, or an elf or fae | a ring of stones or mushrooms in forest is a way to Arcadia's edge (`plane_shift` without a spell, requiring the perk); violet reach +1 in forest |
| marsh | the drowned-bell diviner | **Bells Under Water** | marsh, and astronomy or a learning profession | `listen` at a fen hears a sunk relic: violet reach +2 in marsh, and the relic's place is known |
| mountain | the stone-singer | **Harmonic Stone** | mountain, and performance or the knell | a singing hall's door opens to a sung interval (an act requiring the perk); violet reach +1 in cave |
| frost | the crystal-counter | **Snowflake Symmetry** | frost, and mathematics | mathematics passes without a roll in frost (seam OR-6081), and `watch_sky` under the aurora gives a wonder's bearing |
| desert | the sand-reckoner | **Sand Tables** | desert, and mathematics or a catfolk | a proof worked at camp (`experiment`) is a *Lemma*: one mathematics check the next day passes; the desert's ruins' violet is seen a place further |
| town | the market algebraist | **Sharp Accounts** | a learning or trade profession and intelligence 13 | every price is shown with its margin, and a ledger read (`read_item`) teaches where an ancient coin came from |
| below | the engine-delver | **Clockwork Sympathy** | a mechanisms profession or mathematics, and a descent made | a device of the Mathematical Age (data/catalog/devices.json) works once without its key, and lockwork passes on devices |

## 4. Attribute perks

Each heroic attribute has a boost (minor, at any level) and two trade-offs. The first trade-off is a **major** (it
changes a rule); the second a minor. A trade-off's row says both halves before it is taken, and the cost is never
hidden in a detail.

| attribute | perk | tier, kind | cost | gain | engine |
|---|---|---|---|---|---|
| strength | **Ox-Shouldered** | minor, boost | — | strength +1 | `modifiers.attributes` |
| | **Lean Years** | major, trade-off | strength −2 | a way too narrow for others (bars, a window, a crawl, a gap under a gate) is a way for the holder alone, and initiative +3 | attributes; a passage's requirement read as `capable(lean)` |
| | *Bookish Frame* | minor, trade-off | strength −1 | one more skill learnt at each level (`learn_skill`) | attributes; a skill slot |
| dexterity | **Light Fingers** | minor, boost | — | dexterity +1 | attributes |
| | **Heavy-Footed** | major, trade-off | dexterity −2 | holds a doorway: while the holder stands in a narrow way, no foe passes to the back rank; never knocked down (`immune` prone) | attributes; immune; a guard that holds the way (seam OR-6081) |
| | *Steady Rest* | minor, trade-off | dexterity −1 | +1 to hit with a heavy weapon | attributes; `perks[].weapon.weight` heavy |
| constitution | **Iron Gut** | minor, boost | — | constitution +1; saves against poison +1 | attributes; saves |
| | **Burning Bright** | major, trade-off | constitution −2 | a fatigue point more each day (§6) | attributes; the day's budget (OR-1200) |
| | *Hollow Frame* | minor, trade-off | constitution −1 | a spell slot of the first level | attributes; spellcasting slots (seam OR-6075) |
| intelligence | **Quick Study** | minor, boost | — | intelligence +1 | attributes |
| | **Unlettered Cunning** | major, trade-off | intelligence −2 | deception +2, and a lie told to you is always known for one (`automaticChecks` insight against a lie) | attributes; checks; automaticChecks |
| | *Single Mind* | minor, trade-off | intelligence −1 | saves against magic and madness +2 | attributes; saves |
| wisdom | **Patient** (the sign's gift, now chosen) | minor, boost | — | wisdom +1 | attributes |
| | **Reckless** | major, trade-off | wisdom −2 | "Strike first": an act in any talk with someone hostile that begins the fight with the holder's blow, before the other side acts | attributes; a talk act requiring the perk; the fight's moment |
| | *Head in the Clouds* | minor, trade-off | wisdom −1 | violet reach +1, mathematics +2 | attributes; Reach wonder; checks |
| charisma | **Bearing** (the sign's gift, now chosen) | minor, boost | — | charisma +1 | attributes |
| | **Lone Wolf** | major, trade-off | charisma −2, and no one recruited while it is held | alone, `slip_past` needs no roll and a road's wandering bands do not find the holder; every save +2 | attributes; saveVersusAll; a check passed when the company is one (seam OR-6081); recruit refused |
| | *Ugly Truth* | minor, trade-off | charisma −1 | `face_down` passes against a band weaker than the company (the reckoning's slight or fair) | attributes; automaticChecks by danger |

The rule changes in §2.1 (an attribute standing for another in one skill: *Mule-Stubborn*, *Theory of Locks*, *Hard to
Kill*, *Old Wives' Lore*, *Warm Read*, *Big Shadow*) are minors of a later wave; they need a skill's `rests` read from
the holder (OR-6075).

### New verbs (the brief's examples, made capabilities)

The brief names verbs a perk should give. Each is a capability (one id, many origins: §1), so each is offered as a
major by its first origin listed and reachable by the others.

| perk (capability) | the verb: what the holder can now do | origins | engine | depth |
|---|---|---|---|---|
| **Surefooted** (`surefooted`) | slip under a closing gate; cross a ledge, a beam or ice where others need a rope (dexterity's verb) | dexterity 15 at a level; the tumbler's teaching; the Fool card carried | a passage's or a trap's requirement read as `capable`; the closing gate a timed way (seam OR-6081) | enable |
| **Quick Hands** (`quick_hands`) | catch what falls (a thrown flask, a dropped key, a companion at a ledge's edge); take a thing off a table mid-talk | dexterity 15; the thief's calling at level 3; the juggler's background | an act on a falling or offered thing requiring the capability; a fall's harm averted for a companion | enable |
| **Beast Speech** (`beast_speech`) | ask an animal one question, and be answered | the nature domain's start; a druid's teaching; a fox charm; the deed of a beast spared | an act "Ask the {animal}" requiring the capability; the answer a fact known (`knows`) | enable |
| **Celestial Navigation** (`celestial_navigation`) | find the way by the stars: a journey by night loses no way, and `watch_sky` gives a bearing to a place known | astronomy at a level; a navigator's background; the Star-Pilot's build (Night Caravan) | Reach undertaking by night (seam OR-6081); `watch_sky`'s result | reveal |
| **Architectural Insight** (`architectural_insight`) | read a building: its hidden room, its weak wall, the way its builders meant it to be entered | an architect's or mason's path; the Old Masons' Marks build; a book of the builders read | a hidden passage revealed by `examine` requiring the capability; Reach exploration +1 within a site | reveal |
| **Ritual Literacy** (`ritual_literacy`) | read and perform a rite found written: a ward, a burial, a summoning in an old hand | rites at a level; a faith profession's path; a liturgy read (`read_item`) | a rite written in the world (an item that teaches) performed as an act requiring the capability | enable |
| **Inspired Leadership** (`inspired_leadership`) | rally a breaking company: a companion who would flee stands; a hireling follows into the dark | charisma 15; the bard's `inspire`; a captain's background; the deed *Fellowship* | morale (`flee`) refused while the leader stands; a command point a day (§6) | enable |
| **Master Artificer** (`master_artificer`) | make a thing that was not: a lock, a lamp that never gutters, a device of the Mathematical Age repaired | a mechanisms profession's legendary; the Clockwork Sympathy build | an act of making (`making.kyr`, `raise_quality`) requiring the capability; a new item kind written | establish |
| **Dream Walker** (`dream_walker`) | at a rest, walk into a sleeper's dream nearby and ask one thing they would not say awake | the oneiromancer's path; the Dreambound start (§8); the mystic's telepath way | an act at `rest` requiring the capability; the answer a fact known | reveal |

## 5. Professions, arms and armour, schools and domains

### 5.1 Profession microperks

Every profession and background has one **microperk**, its start on the path (owner-paths-1129). It is built from one
of its kind's three **shapes**, each a single engine change; the profession names it and sets its parameter. A
profession takes another kind's shape where its portrait says so (the monkey-trainer is filed under faith and takes the
wild's). The shapes are what a builder makes (14 kinds × 3 = 42 shapes); the names below are data.

| kind | shape 1 | shape 2 | shape 3 |
|---|---|---|---|
| wild (W) | W1 woodcraft +1 [in a terrain] (`checks`, `environment`) | W2 initiative +1 against beasts (by foe kind: seam OR-6081) | W3 `gather` in the wild yields one more (`bonuses.loot`, `environment`) |
| roads (R) | R1 wayfinding +1 | R2 a journey's leg a watch shorter (seam OR-6077) | R3 at an inn, one more piece of news told (a news topic) |
| mechanisms (M) | M1 lockwork +1 | M2 trapwork +1 | M3 a device's purpose read without a roll (`examine`) |
| shadows (S) | S1 stealth +1 in town (`environment` urban) | S2 deception +1 | S3 a valuable sells a twentieth dearer (seam OR-6076) |
| healing (H) | H1 mending +1 | H2 `bonusHealing` +1 | H3 `make_remedy` makes two doses |
| faith (F) | F1 rites +1 | F2 insight +1 | F3 a shrine's blessing (`make_offering`) lasts a watch longer (`spellDuration`) |
| learning (L) | L1 lore +1 | L2 a book read (`read_item`) teaches its second fact | L3 astronomy or mathematics +1 |
| earth (E) | E1 digging +1 | E2 search +1 in cave (`bonuses.search`, `environment` cave) | E3 climbing +1 |
| arms (A) | A1 +1 to hit with one weapon kind (seam OR-6074) | A2 intimidation +1 | A3 initiative +1 |
| water (Wa) | Wa1 climbing +1 | Wa2 saves against stun +1 and cold resist 0.1 | Wa3 `gather` at water yields a ration (seam OR-6078) |
| stage (St) | St1 performance +1 | St2 `sing_supper` pays a coin besides | St3 deception +1 |
| trade (T) | T1 the trade's own wares a twentieth cheaper (seam OR-6076) | T2 `appraise` of the trade's own wares without a roll | T3 persuasion +1 |
| court (C) | C1 persuasion +1 | C2 insight +1 | C3 known +1 where the town has a court (the standing's `known`) |
| margins (Mg) | Mg1 stealth +1 in town | Mg2 saves against fear +1 | Mg3 a search in town finds one more (`bonuses.loot`, `environment` urban) |

#### The portraits' professions (383)

**Faith (41).** abbess *Cloister Keys* F3 · apostle *Sent Word* R3 · archimandrite *Icon-Keeper* F1 · augur *Bird-Omen*
F2 · believer *Simple Faith* Mg2 · bishop *Crozier* C3 · cardinal *Red Hat* C1 · celebrant *Feast-Day* St1 · convert
*Fresh Eyes* F2 · deacon *Alms-Bag* F3 · disciple *Learnt at the Feet* L2 · druid *Oak-Rite* W1 forest · exorcist *Bell
and Book* F1 · friar *Begging Bowl* R3 · hierophant *Mysteries* L1 · homilist *Pulpit Voice* St1 · hospitaller *Hospice*
H2 · hymnist *Plainsong* St1 · martyr *Unafraid* Mg2 · monk *Cell-Quiet* F2 · monkey_trainer *Tumbler's Friend* W2 ·
mother_superior *House Rules* C2 · novice *First Vows* F1 · nun *Infirmarian* H1 · oracle *Smoke-Reading* F2 · penitent
*Hair Shirt* Mg2 · pope *Keys of Heaven* C3 · priest_king *Throne-Altar* C1 · priestess *Temple Lamp* F3 · prior *Chapter
House* C2 · prioress *Rule of Hours* F3 · prophet *Burning Word* St3 · psalmist *Psalter* L1 · pythoness *Vapours* F2 ·
saint *Miracle-Touch* H2 · seer *Second Sight* F2 · sibyl *Leaf-Verses* L3 astronomy · soothsayer *Entrails* F2 ·
theologian *Disputation* L1 · theurge *God-Working* F3 · vigil_keeper *Night Watch* A3

**Learning (63).** academician *Lecture Hall* L1 · algebraist *Unknowns* L3 mathematics · amanuensis *Fair Copy* L2 ·
annalist *Year-Roll* L1 · antiquarian *Old Coin* T2 · astrologer *Natal Chart* L3 astronomy · atomist *Smallest Parts*
L3 mathematics · bibliophile *First Editions* L2 · biologist *Dissection* W1 · calligrapher *Steady Hand* L2 ·
cartomancer *Card-Read* F2 · chemist *Reagents* H3 · classicist *Dead Tongues* L1 · collector *Cabinet* T2 · conjuror
*Sleight* St3 · copyist *Second Copy* L2 · demonologist *True Names* L1 · dialectician *Thesis* C1 · diviner *Rod and
Pendulum* F2 · enchanter *Glamour* St3 · enchantress *Glance* C1 · encyclopedist *Cross-Reference* L1 · esotericist
*Hidden Meaning* L2 · ethicist *Casuistry* C2 · fortune_teller *Palm-Read* F2 · ghostwriter *Other Hand* St3 ·
hermeticist *As Above* L3 astronomy · humanist *Letters* L1 · illusionist *Misdirection* St3 · kabbalist *Letter-Numbers*
L3 mathematics · lector *Reading Aloud* L2 · linguist *Tongues* C1 · logician *Syllogism* L3 mathematics · magician
*Patter* St1 · magus *Old Learning* L1 · mathematician *Rigour* L3 mathematics · medical_scholar *Anatomy* H1 · medium
*Séance* F1 · metaphysician *First Causes* L1 · monist *One Substance* Mg2 · naturalist *Specimen* W1 · necromancer
*Grave-Lore* F1 · oneiromancer *Dream-Read* F2 · ornithologist *Birdsong* W1 · philologist *Word-Roots* L2 · physicist
*Lever and Weight* E3 · polymath *Jack of Arts* L1 · professor *Chair* C3 · reader *Quick Eye* L2 · researcher
*Footnotes* L2 · savant *Prodigy* L3 mathematics · scholarch *School-Head* C3 · scientist *Experiment* M3 · scrivener
*Contracts* T3 · songwriter *Hook* St1 · sorceress *Wild Gift* F2 · spiritualist *Table-Rapping* F1 · summoner *Circle*
L1 · teacher *Patience* C2 · thinker *Long Thought* Mg2 · translator *Both Tongues* C1 · wizard *Spellbook* L2 ·
writer *Ear for Talk* C2

**Trade (68).** accountant *Ledger* T2 · alnager *Cloth-Seal* T2 · arborist *Graft* W3 · arms_dealer *Arsenal* T1 ·
art_dealer *Provenance* T2 · assessor *Valuation* T2 · auctioneer *Gavel* T3 · banker *Interest* T1 · barber *Razor*
H1 · bookkeeper *Columns* T2 · breeder *Bloodline* W2 · broker *Commission* T3 · builder *Plumb Line* E1 · businessman
*Handshake* T3 · butcher *Cleaver* A1 axe · candlemaker *Long Wick* T1 · caretaker *Keys and Rounds* M1 · carpenter
*Joinery* M3 · carpetmonger *Bale-Price* T1 · charm_seller *Trinket Tray* T2 · chocolatier *Sweet Talk* T3 · cook
*Stockpot* Wa3 · dancing_master *Light Step* St1 · drawing_master *Line* L2 · embroiderer *Fine Stitch* H1 · engraver
*Burin* M1 · financier *Credit* T1 · florist *Posy* T3 · fruit_seller *Ripe Pick* W3 · furrier *Pelts* T1 ·
gamemaster *House Odds* St3 · gleaner *Last Sheaf* Mg3 · groundskeeper *Grounds* W1 · harvester *Scythe-Swing* A1
polearm · horticulturist *Hothouse* W3 · jeweler *Loupe* T2 · keymaster *Ring of Keys* M1 · kitchenmaid *Scullery
Ears* Mg3 · laundress *Wash-Day Gossip* R3 · luthier *True Pitch* St1 · mason *Mortar* E1 · master *Guild Mark* T3 ·
milkmaid *Early Riser* A3 · money_changer *Rates* T1 · needleworker *Needle* H1 · nourisher *Broth* H2 · nurseryman
*Seedlings* W3 · painting_master *Studio* L2 · peasant *Furrow* E1 · peddler *Pack* R1 · picker *Quick Hands* W3 ·
printer *Press* L2 · reckoner *Tally* L3 mathematics · riddlemaster *Riddle* L3 mathematics · rosarian *Thorns* W3 ·
seamstress *Mending Cloth* H1 · shipowner *Bottoms* T1 · shoemaker *Last* R2 · shopkeeper *Counter* T2 · silversmith
*Hallmark* T2 · smelter *Slag-Read* E2 · sower *Broadcast* W3 · speculator *Futures* T1 · spymaster *Network* C2 ·
tavernkeeper *Tap-Room* R3 · vintner *Vintage* T2 · wordsmith *Turn of Phrase* T3 · writing_master *Copperplate* L2

**Stage (59).** actress *Stage Face* St3 · aesthete *Taste* T2 · animator *Puppetry* St1 · announcer *Carrying Voice*
St1 · aphorist *Last Word* C1 · ballerina *Pointe* Mg1 · bard *Old Songs* L1 · belletrist *Polish* C1 · bugler *Call*
A3 · card_player *Tells* C2 · caricaturist *Likeness* C2 · character_actor *Many Faces* St3 · clown *Pratfall* St1 ·
comedy *Timing* St1 · composer *Score* St1 · con_artist *Mark* St3 · conductor *Baton* C1 · dramaturge *Plot* C2 ·
dream_conductor *Dream-Walk* F2 · drummer *Beat* A3 · epic_poet *Long Lay* L1 · epistler *Letters Sent* R3 ·
epistolographer *Seal and Hand* L2 · fiddler *Reel* St2 · fifer *March* R2 · fool *Licence* St3 · golden_voice *Golden
Voice* St2 · guitarist *Strum* St2 · illuminator *Gilt* L2 · illustrator *Sketch* L2 · impressionist *Mimicry* St3 ·
jester *Jest* St3 · limner *Miniature* L2 · lutenist *Lute* St2 · lyricist *Couplet* St1 · memoirist *Recollection*
L1 · mime *Silence* Mg1 · miniaturist *Fine Detail* L2 · muralist *Wall* E3 · musician *Busking* St2 · musicologist
*Old Modes* L1 · novelist *Character* C2 · operagoer *Box Seat* C3 · organist *Stops* St1 · painter *Eye for Light*
L2 · pianist *Keys* St2 · player *Strolling* St2 · portraitist *Sitter* C2 · prima_donna *Diva* C1 · printmaker
*Woodcut* L2 · realist *Plain Eye* F2 · rhapsode *Recitation* L1 · satirist *Barb* C1 · scenewright *Flats and
Ropes* E3 · scenographer *Perspective* L3 mathematics · sculptor *Chisel* E1 · skald *Saga* L1 · thespian *Projection*
St1 · trumpeter *Fanfare* A3

**Court (37).** admiral *Flagship* Wa2 · advocate *Brief* C1 · ambassador *Credentials* C3 · ambassadress *Salon* C1 ·
benefactor *Purse-Strings* C3 · chancellor *Seal* C3 · condesa *Estate* C3 · dictator *Decree* A2 · doge *Republic's
Ring* C3 · duke *Ducal Name* C3 · emissary *Safe-Conduct* R1 · emperor *Purple* C3 · empress *Throne-Room* C1 ·
foundress *Charter* C3 · gentleman *Manners* C1 · governess *Schoolroom* C2 · governor *Province* C3 · jurist *Precedent*
C2 · king *Crown and Sceptre* C3 · lady *Bearing* C1 · lawgiver *Tablets* C2 · lawyer *Loophole* C1 · legate *Mandate* C3 · lord *Manor* C3 · marquesa
*Marches* C3 · minister *Portfolio* C2 · official *Stamp* C3 · patron *Commission* C3 · prince *Heir* C3 · princess
*Court Eyes* C2 · queen *Crown* C3 · reeve *Shire-Law* C2 · secretary_general *Agenda* C2 · secretary *Minutes* L2 ·
statesman *Treaty* C1 · tyrant *Fear of Me* A2 · viscount *Lesser Title* C3

**Roads (14).** adventurer *Old Hand* R1 · charioteer *Reins* R2 · courier *Relay* R2 · expediter *Shortcut* R2 ·
flaneur *Stroll* R3 · fugitive *Doubled Back* Mg1 · grail_seeker *Quest-Sense* R1 · guide *Waymarks* R1 · pioneer
*Blaze* R1 · quester *Errantry* R1 · seeker *Asking After* R3 · vedette *Outrider* A3 · visitor *Guest-Right* R3 ·
wanderer *Footloose* R2

**Healing (9).** alienist *Mad-Doctor* F2 · convalescent *Slow Mend* Mg2 · dietitian *Diet* H2 · healer *Laying On* H2
· midwife *Birthing* H1 · psychoanalyst *Couch* F2 · psychologist *Read the Mind* F2 · purifier *Cleansing* H3 ·
receptary *Receipt-Book* H3

**Water (9).** angler *Patience of the Line* Wa3 · beachcomber *Wrack* Mg3 · buccaneer *Boarding* A1 blade · corsair
*Prize* T1 · harpooner *Harpoon* A1 spear · ice_cutter *Saw and Tongs* E1 · lifeboatman *Rescue* H1 · lobster_man
*Pots* Wa3 · whaler *Long Voyage* Wa2

**Shadows (16).** arsonist *Kindling* M2 · art_thief *Frame-Cut* M1 · bookie *Odds* S3 · conspirator *Whisper* S2 ·
fixer *Arrangement* S3 · informant *Tip* C2 · libertine *Charm* S2 · procuress *Introductions* S2 · pusher *Supply* S3
· robber *Stand and Deliver* A2 · rogue *Shadow* S1 · seditionist *Pamphlet* S2 · street_rat *Gutter* Mg1 · thief
*Pocket* S1 · traitor *Turncoat* S2 · vandal *Breakage* E1

**Arms (29).** avenger *Grudge* A2 · berserker *Red Mist* A3 · brandisher *Flourish* A2 · captain *Company* A3 ·
commander *Orders* A3 · conqueror *Banner* A2 · crusader *Cross* F1 · defender *Shield-Wall* A1 blade · dragonslayer
*Wyrm-Lore* L1 · ensign *Colours* A3 · far_shooter *Long Shot* A1 bow · fencing_master *Riposte* A1 blade · fighter
*Scrapper* A1 blade · game_warden *Poacher's Bane* W1 forest · gatekeeper *Who Goes There* C2 · general *Campaign*
A3 · guardian *Watchful* A3 · halberdier *Halberd* A1 polearm · hero *Name in Songs* C3 · heroine *Name in Songs*
C3 · jailer *Keys and Cells* M1 · knight *Lance* A1 polearm · paladin *Oath* F1 · protector *Interpose* A3 · samurai
*Draw-Cut* A1 blade · spahi *Saddle-Bow* A1 bow · standard_bearer *Rally* A2 · swordsman *Blade-Work* A1 blade ·
warrior *Battle-Hard* A3

**Wild (19).** birdkeeper *Mews* W2 · broncobuster *Breaking* W2 · cowherd *Drove* W3 · equestrian *Seat* R2 ·
falconer *Hood and Jess* W2 · feller *Notch* A1 axe · flying_squirrel_trainer *Glider* E3 · forerider *Point* A3 ·
gamekeeper *Coverts* W1 forest · gatherer *Basket* W3 · goose_girl *Flock* W2 · gooseherd *Gaggle* W2 · huntress *Still
Hunt* W1 forest · poacher *Snare* W3 · ranger *Wild Ways* W1 · shepherd *Crook* W2 · snake_charmer *Charmed* W2 ·
trapper *Trapline* M2 · woodsman *Axe-Craft* W1 forest

**Margins (14).** bystander *Unnoticed* Mg1 · chatterer *Gossip* R3 · degenerate *Low Haunts* Mg3 · drunkard *Tap-Room
Friend* R3 · egoist *Thick Skin* Mg2 · heckler *Catcall* St3 · indolence *Idle Ears* R3 · lunatic *Moon-Touched* Mg2 ·
madrileña *Paseo* C2 · miser *Hoard* S3 · nobody *No One* Mg1 · opium_eater *Visions* F2 · pauper *Scraps* Mg3 ·
witness *Saw It* C2

**Earth (5).** collier *Firedamp* E2 · draftsman *Elevation* L3 mathematics · draughtswoman *Plan* L3 mathematics ·
quarrier *Bed and Cleft* E1 · surveyor *Chain and Level* R1

#### The backgrounds (215)

Each takes its kind's first shape unless named here; a background's name is its microperk's name with "'s" (the
hunter's, the tracker's). Named exceptions:

- **wild:** hunter W3 · tracker W1 · forester W1 forest · woodcutter A1 axe · gameskeeper W1 · skinner W3 ·
  animal_handler W2 · horsebreaker W2 · herdsman W2 · zoologist L1 · badger W3 · archer A1 bow · sharpshooter A1 bow ·
  scout A3 · monster_hunter W2 · tribesman W1 · botanist H3.
- **roads:** explorer R1 · caravaner R2 · pathfinder R1 · cartographer L2 · messenger R2 · runner R2 · wayfarer R1 ·
  nomad R1 desert · outlander R1 · drifter Mg1 · vagabond R3 · cart_driver R2 · trader T3 · herald C3.
- **mechanisms:** locksmith M1 · artificer M3 · tinker M3 · inventor M3 · engineer M2 · toymaker M3 · bellwright St1.
- **shadows:** burglar M1 · cutpurse S1 · pickpocket S1 · spy C2 · assassin A1 blade · smuggler S3 · saboteur M2 ·
  cardsharp St3 · gambler S3 · poisoner H3 · thug A2 · bandit A2 · outlaw Mg1 · raider A3 · criminal S2.
- **healing:** medic H1 · nurse H1 · doctor H2 · physician H2 · apothecary H3 · herbalist H3 · pharmacist H3 ·
  plague_doctor Mg2 · alchemist L3 mathematics.
- **faith:** acolyte F1 · priest F3 · abbot F3 · missionary R3 · templar A1 blade · witch_hunter F2 · inquisitor F2 ·
  cultist S2 · archon C3 · vampire_hunter F1 · hermit Mg2 · mendicant R3 · ascetic Mg2.
- **learning:** scholar L1 · sage L1 · archivist L2 · historian L1 · librarian L2 · scribe L2 · philosopher L1 ·
  astronomer L3 astronomy · arcanist L1 · mystic F2 · invoker F1 · witch H3 · rhetorician C1 · secretkeeper S2 ·
  parchment_maker T2 · fortuneteller F2 · apprentice L2 · advisor C2 · vizier C3 · archaeologist E2 · architect L3
  mathematics.
- **earth:** miner E1 · prospector E2 · geologist E2 · dungeon_delver E2 · treasure_hunter Mg3 · scavenger Mg3 ·
  bricklayer E1 · stone_mason E1 · stonecarver E1 · gardener W3 · laborer E1 · peon E1.
- **arms:** soldier A3 · guard A3 · mercenary A1 blade · sellsword A1 blade · champion A2 · errant R1 · praetor C3 ·
  warlord A2 · squire A3 · swashbuckler A1 blade · gladiator A2 · juggernaut A2 · athlete E3 · blacksmith A1 warhammer
  · smith A1 warhammer · coppersmith T2 · roustabout E3 · deserter Mg1 · bounty_hunter W1 · executioner A1 axe · warden
  C2 · dragon_slayer L1 · yeoman A1 bow · folk_hero C3.
- **water:** sailor Wa1 · boatman R2 · fisherman Wa3 · shipwright M3 · ship_captain A3 · pirate A1 blade · navigator L3
  astronomy.
- **stage:** minstrel St2 · comedian St1 · dancer St1 · entertainer St2 · fabulist St3 · harlequin St3 · orator C1 ·
  performer St2 · playwright C2 · poet L1 · singer St2 · storyteller R3 · tragedian St1 · troubadour St2 · virtuoso St1
  · juggler St1 · jacanape St3 · town_crier R3 · courtesan C1.
- **trade:** baker Wa3 · brewer T1 · chef H2 · mealman T1 · miller T1 · mill_worker E1 · potter T2 · weaver T2 ·
  thatcher E3 · wheelwright M3 · woodworker M3 · glassblower T2 · jewelcrafter T2 · diamantaire T2 · appraiser T2 ·
  artisan T2 · artist L2 · craftsman M3 · fletcher A1 bow · winemaker T2 · street_vendor T3 · lamp_lighter (light +1
  hour, `bonuses.light`) · waterbearer R2 · innkeeper R3 · merchant T3 · factotum T3 · servant Mg3 · hireling E1 ·
  farmer W3 · orchardist W3 · quartermaster T1.
- **court:** courtier C1 · diplomat C1 · judge C2 · magistrate C2 · politician C1 · quaestor T2 · tax_collector C3 ·
  tribune C1 · beadle C2 · noble C3 · aristocrat C3 · royalty C3 · demagogue St1 · revolutionary S2.
- **margins:** caitiff Mg2 · escaped_slave Mg1 · exile R1 · experimental_subject (saves against magic +1) · mutant Mg2
  · outcast Mg1 · prisoner M1 · wretch Mg3 · drone E1 · refugee R2 · plague_survivor (saves against disease +1) ·
  thrall Mg2.

### 5.2 Weapon focus and mastery

Every weapon kind has a **focus** (minor: +1 to hit with the kind) and a **mastery** (major: an act or a rule the kind
gives its master). The focus needs `Perk.weapon.kind` (seam OR-6074); a mastery that grants an ability while the kind
is wielded needs a grant held by weapon (the same seam).

| kind | focus | mastery | what changes in play | engine |
|---|---|---|---|---|
| axe | *Axe Focus* | **Cleaving Habit** | `cleave` is known to any calling while an axe is in hand | grants.abilities by weapon |
| polearm | *Polearm Focus* | **Long Guard** | strikes over the front to the foe behind (the Large lineage's `reach`), and `set_spear` against a charge | reach; grants |
| blade | *Blade Focus* | **Riposte** | the bard's `riposte` is known with a blade | grants |
| club | *Club Focus* | **Knock Senseless** | a foe brought to nothing by a club is taken alive, to be asked or ransomed | the fight's outcome (seam OR-6081) |
| bow | *Bow Focus* | **Marked Quarry** | the ranger's `hunters_mark` is known with a bow | grants |
| dart | *Dart Focus* | **Rain of Darts** | a second throw each turn while darts are wielded | `extraAttacksPerTurn` by weapon |
| whip | *Whip Focus* | **Disarm** | `dirty_trick` is known with a whip; the foe struck is −2 to hit for the fight | grants; a status laid |
| crossbow | *Crossbow Focus* | **Braced Shot** | shoots through a gap: a foe behind the front rank or behind cover can be the target | the fight's targeting (seam OR-6081) |
| flail | *Flail Focus* | **Around the Guard** | strikes past a guard: a foe guarding another cannot shield it from the flail's blow | the guard's interception (seam OR-6081) |
| mace | *Mace Focus* | **Bone-Breaker** | breaks what bars: a barred door, a coffin's lid, a construct's joint broken with the mace, without brawn | a passage's or a thing's requirement read as `capable(bone_breaker)` |
| pick | *Pick Focus* | **Armour-Splitter** | a hit lays *sundered* on the foe: its ac 1 worse for the fight | a status laid on hit |
| warhammer | *Hammer Focus* | **Ringing Blow** | a critical stuns for a turn (`stun`) | a status on a critical (seam OR-6081) |
| morningstar | *Morningstar Focus* | **Spiked Momentum** | a critical lays `bleed` | a status on a critical |
| staff | *Staff Focus* | **Staff of the Road** | vaults with the staff: a gap or a low wall is a way; a spell cast with a staff in hand has its DC +1 | a passage's requirement read as `capable(vault)`; bonusSpellDC by weapon |
| shuriken | *Shuriken Focus* | **Three Stars** | one throw strikes three foes, each at half | an attack of three targets (seam OR-6081) |
| sling | *Sling Focus* | **The Shepherd's Stone** | brings down a flier: a foe in the air struck by the sling falls to the ground (`prone`) | a status laid by foe kind (seam OR-6081) |
| spear | *Spear Focus* | **Set Against the Charge** | `set_spear` known; a foe closing on the holder is struck first | grants |
| trident | *Trident Focus* | **Netman** | the ranger's `ensnare` known with a trident | grants |
| javelin | *Javelin Focus* | **Opening Throw** | the first round's throw spends no action | first-round actions (seam OR-6081) |
| unarmed | *Open Hand Focus* | **Flurry** | `flurry_of_blows` known to any calling fighting unarmed; bonusMeleeDamage +1d4 | grants; bonusMeleeDamage |

### 5.3 Armour focus and mastery

| armour | focus (minor) | mastery (major) | what changes in play | engine |
|---|---|---|---|---|
| cloth | *Cloth Focus*: evasion +1 in cloth | **Robes of Office** | concealment 10, and faith and learning folk know your office (known +1 among them) | concealment; known (seam OR-6074) |
| leather | *Leather Focus*: ac −1 in leather | **Second Skin** | the thief's `dodge` is known in leather, and stealth carries no armour's cost | grants by armour |
| metal | *Mail Focus*: ac −1 in metal | **Iron Wall** | damageReduction +1 in heavy metal, and the guard covers the companion beside | damageReduction by armour weight |
| inherent | *Hide Focus*: `hide` +1 | **Grown Plate** | the people's own armour hardens: `hide` +2, and a resistance of its plane | hide; resistances |

By weight, three minors: *Light Armour Focus* (evasion +1 in light armour), *Medium Armour Focus* (ac −1, no stealth cost
in medium), *Heavy Armour Focus* (damageReduction +1 in heavy).

### 5.4 The schools' paths

Each school has a path of the owner's pattern: a start perk, two perks along a quest chain (the second a **major**), an
endless source (plying the art for coin or for what the world gives), and a **legendary**. The start comes with the
mage's specialization (the Orsino traits `abjurer`, `conjurer`…); the rest are offered at the levels and by quests.

| school | start (minor) | along the chain (minor) | major | endless source | legendary |
|---|---|---|---|---|---|
| abjuration | *Warding Habit*: a ward lasts a turn longer (`spellDuration`) | *Counter-Sign*: saves against magic +2 | **Circle of Salt**: a camp warded is never surprised (the rest's ambush roll skipped) | wards set on the town's houses, paid by the day | **Unbreakable Seal**: a way warded stays shut to all but the company: written to the world |
| conjuration | *Quick Summons*: a summoned thing stays a turn longer | *Fetch*: once a day, a thing left at the inn is in hand | **Calling Circle**: summon a creature of a kind the company has met | carting by conjured hands, paid by the load | **The Open Door**: a way between two places visited, opened as an act |
| divination | *Augury*: the next fight's reckoning is told before it is met | *Scry the Room*: below, knowledge reach +1 | **Foretelling**: once a day, a roll thrown twice and the better kept (seam OR-6081) | fortunes told in town, for coin and a topic | **The Whole Board**: for a day, every aspect in the hex is marked |
| enchantment | *Soft Word*: a charm's DC +1 | *Befriend*: a foe charmed leaves the fight (`flee`) | **Thrall**: a foe charmed when the fight ends follows as a hireling for a day | crowds swayed: a performance pays twice | **The Whisperer's Crown**: a townsperson's allegiance changed, written to the world |
| evocation | *Hot Hand*: `bonusSpellDamage` +1 | *Shaped Blast*: an area spell spares the company (seam OR-6081) | **Overchannel**: a fatigue point spent doubles a spell's harm (§6) | places cleared for bounty | **Signature Storm**: a spell of the caster's own, named, kept in the book |
| illusion | *Mirror Twin*: `images` +1 | *Hush*: stealth +2 under an illusion | **False Wall**: a retreat behind a seeming wall is never held | shows and cons, for coin | **The Unseen House**: a safe house in town only the company can find |
| necromancy | *Grave-Chill*: a drain heals its caster 1 | *Speak With the Dead*: a corpse answers one question | **Bone Servant**: a fallen foe raised to serve until dawn | the dead's last words, carried to their kin for coin | **The Lich's Bargain** (a forbidden Arcanum): the caster's death becomes undeath; play goes on, the sheet changed for good. Death is not fudged: the bargain is made in life, at a cost the world remembers |
| transmutation | *Keen Edge*: the `keen` craft on a weapon lasts the day | *Feather Step*: no harm from a fall; a climb without its gear | **Stone to Mud**: a wall or a door made a way, written to the world | goods improved (`raise_quality`) for coin | **The Philosopher's Work**: once a week, a base thing made precious (the economy's cap holds) |

### 5.5 The domains' paths

The cleric's path through the domain of their god, after the same pattern. A deity of several domains gives the cleric
the choice of path.

| domain | start | along the chain | major | endless source | legendary |
|---|---|---|---|---|---|
| chaos | *Wild Surge*: once a day, a spell's effect thrown again | *Lucky Fool*: allRolls +1 below half health | **Coin-Toss Fate**: the first round of a fight, foes act at random (`randomActions`) | the gambling hall's house odds | **Unwritten**: the next place generated is chosen from two of Deem's draws |
| darkness | *Night-Eyed*: no light needed for one place | *Shroud*: concealment 20 unlit | **Eclipse**: darkness laid on a fight: foes without sight fight `dark` | the night roads' smugglers | **The Lightless Road**: no wandering fight by night on any road |
| death | *Last Rites*: rites +2; a foe laid to rest does not rise | *Death's Door*: a fallen companion's death save +2 | **Reaper's Count**: a foe under a quarter of its health is killed by a touch (`kill`) | burials, for coin | **Psychopomp**: each dead companion can be spoken with once (death stays death) |
| knowledge | *Well-Read*: lore +2 | *Answering Prayer*: once a day, the god answers one question (`knows`) | **Library of the God**: a book read teaches all it holds | pupils taught, for coin | **Omniscient Hour**: for an hour, every blue mark in the hex is shown |
| life | *Healer's Grace*: Orsino's Piety, +1d4 healing | *Second Breath*: a mend in a fight cures poison | **Mass Mending**: one act heals the whole company | the infirmary's beds | **Spring of Life**: a well in the town that heals all who drink, written to the world |
| light | *Lantern-Bearer*: `bonuses.light` +2 | *Searing*: +2 damage against the undead | **Dawn-Call**: the `sunlight` skill: daylight carried below | the town's lamps kept | **Unsetting Sun**: a place made lit for good; the undead cannot enter it |
| love | *Warm Welcome*: persuasion +2 in a first talk | *Heart's Ward*: the company cannot be charmed | **Reconciliation**: two enemies in town made friends, written to the world | matches made | **Beloved**: every town's people know the name |
| magic | *Spell-Sense*: violet reach +1 | *Siphon*: a spell countered returns a slot | **Unravel**: any status laid is lifted | things identified for coin | **The Weave Answers**: one spell of any list known |
| nature | *Beast-Speech*: an animal answers one question | *Thornwall*: `ensnare` known | **Wild Shape**: the shape of a beast met taken (`polymorphed`) | herds and crops blessed | **Green Man**: in forest, a grove's guardian fights beside the company |
| oceans | *Sea-Born*: holds breath; cold resist 0.25 | *Calm Waters*: a water way is safe | **Tide-Call**: a coastal way opened by the tide for a day | the fishing fleet blessed | **Lir's Road**: water walked as ground |
| order | *Oath-Bound*: saves against charm +2 | *Witness*: a lie told in a town with a law is known | **Judgement**: an oath-breaker can neither flee the holder nor lie to them | disputes settled for a fee | **The Law Is Written**: a law made in a town (a toll lifted, a ban laid), written to the world |
| poison | *Antivenom*: immune to poison | *Venomed Edge*: `poison_weapon` known | **Plague-Ward**: the company immune to disease and poison | remedies sold | **Airmid's Garden**: every herb known; any draught brewed |
| storms | *Weather-Sense*: `watch_sky` tells tomorrow's weather | *Thunder Voice*: intimidation +2 in a storm | **Call the Storm**: the weather changed for a day, written to the world | rain made for farms | **Taranis's Wheel**: a lightning stroke once a fight, at no cost |
| trickery | *Light Touch*: `steal_by` +2 | *Two Faces*: once a day, a lie passes without a roll | **Switcheroo**: places swapped with a companion in a fight | cons run | **Gwydion's Mask**: for a day, the town takes the holder for another (seam OR-6081) |
| war | *Battle-Prayer*: +1 to hit in a fight's first round | *Rally*: `inspire` known | **Warbringer's Call**: in the day's first fight, the company acts first every round | mercenary contracts | **Unbroken Line**: while one of the company stands, the fallen's death saves +5 |
| travel | *Road-Blessed*: wayfinding +2 | *Fleet of Foot*: a leg a watch shorter (seam OR-6077) | **Waystone**: a stone set at a place; one act returns to it once a day | pilgrims guided | **Veyra's Gate**: from any shrine of Veyra to any other |
| hospitality | *Welcome Guest*: lodging at half price (seam OR-6076) | *Hearth-Ward*: a rest at an inn restores a fatigue point | **Open House**: any house in town gives a bed and a ration | the inn kept | **Sanctuary**: a place where no fight can begin, written to the world |
| remembrance | *Long Memory*: news heard is never lost from the journal | *Elegy*: a song of the dead makes the singer known | **Name the Dead**: a grave read gives its story and a thing kept with it | the town's annals written | **Nothing Forgotten**: a dead companion's perk passes to the next to join (an inheritance) |

## 6. The points ladder: story → command → action → fatigue

Four budgets, from the rarest and widest to the commonest and narrowest. Each is spent, never shown as a counter on a
row (the owner's no-counts ruling): a row that spends one says so in its words ("Spend a story point: …"), and the
sheet shows what is held.

| rung | what it is | earned | spent on | refreshes | engine today |
|---|---|---|---|---|---|
| **story** | a near-wish: the story bends once | an undertaking seen through (the deed *Seen through*), a legend earned, an act's turn (levels 3, 5, 7, 10…) | below; and broken into three command points | never: kept until spent | none (seam OR-6079) |
| **command** | the company directed: others act on the holder's word | one a day by standing (the aristocrat, the prince) or by a perk (a captain's *Company*), Tethys's captain's day | a hireling's errand; a companion's extra act in a fight; a formation; a hand set to work (`train_member`, `work_keep`); one becomes an action | each day | OR-1202 (declared budgets), not built |
| **action** | the fight's turn: what one fighter does in a round | each round (`Battle.actions`, `extraAttacksPerTurn`) | a blow, a spell, an ability, a defend | each round | built |
| **fatigue** | the day's few enervating acts: a transformation, an *Explore…* draw, a held act | a night's rest (OR-1200); *Burning Bright* gives one more | the enervating acts (held, long-pressed); *Overchannel*; a craft | each day | OR-1200, not built |

**The ladder runs down, never up.** A story point breaks into three command points; a command point buys one action
in a fight (a companion's or the holder's) or restores a fatigue point. Nothing climbs: no amount of actions makes a
story point. So a story point stays rare, and the player who hoards them is choosing.

**How they meet the action economy and fatigue.** The action rung is the fight's own (Battle's actions per turn,
unchanged). Fatigue is OR-1200's daily budget: perks touch it (*Burning Bright*, *Hearth-Ward*, the monk's
*meditate*), and its enervating acts are where the magic and the economy are spent. Command points are OR-1202's
second budget on the same kernel mechanism, so a setting may rename them (Tethys's command, Westernesse's
retinue). Story points are new.

### Story points: the near-wish

Spent at the sheet (the backstage) or at the moment named, each one of:

- **Replay a battle.** Declared when the fight begins ("this one will be told twice") or after a fight won, never to
  undo a death once its save is rolled. "Don't fudge system shock: if death isn't real, nothing else is" (the owner,
  29 November): a story point cannot buy back a life. The replay starts from the fight's cold capture (replays go by
  semantic id; the capture is immutable) and the second telling is the one kept.
- **Boost an attribute:** +1, permanently, once per attribute per act.
- **Learn an ability:** any ability of the catalog the company has *seen used* (it must have been met), known for good.
- **Expand the sheet:** one more slot (a perk, a charm, a skill: the book's columns, owner-book-and-charms-1127).
- **Change the world:** one fact of the present written to the world, within the hex and within reason: a debt
  forgiven, a road reopened, a feud ended, a shop that stocks what the company needs. The rule of what the world
  keeps holds: it is a write, never prose alone. The change is told as the company's doing (a favour called in),
  never as a miracle.

What a story point makes is **unique**: a spell named for its maker, a law, a stocked shop, a slot. It is the only
thing
drawn prismatic.

### The prismatic exception, and how it stays apart from the Atlas

The Atlas's colours mean an opportunity in the current scene, and nothing else may wear them. The story's prism is the
one sanctioned exception (the owner, 1 December), held apart by four rules:

1. **Never on an action row's indicator.** The left indicator belongs to the Atlas alone. A row that spends a story
   point keeps its neutral label and its Atlas indicator (if any), and says "a story point" in words.
2. **A full spectrum, not Atlas tones.** The Atlas's several-aspect gradient (Emphasis.prism) runs through two or three
   of the five tones in OKLab. The story's prism is the whole hue circle, at low chroma, as a conic ring: a thing no
   Atlas mark can ever be, because the Atlas has five tones and never more than its act's aspects.
3. **On glyphs and their rings only, on the sheet and in the book.** It rims a legend's glyph, a story-made thing's
   glyph, the story point held. Never narration, never a label, never a word (the colour grammar: words are never in
   a hue).
4. **Still.** It does not shimmer, cycle or flash (test/small/no-flash). Its sheen is in its stops, not in motion.

The colour-grammar spec (test/small/colour-grammar) is taught the one token (`--prism-story`) and the places it may
appear: seam OR-6082.

## 7. Legends, and the literature that hints at conjunctions

### Legends

A **legend** is an ultra-perk unlocked by an achievement. It is never chosen, never on a list: the deed is done, the
world remembers, the legend is held. Each needs the deed to be a fact of the world (today's deeds are read by the
presentation, src/presentation/deeds.ts: seam OR-6080), and each changes how the world treats its holder, so it
is felt in play.

| legend | the deed | what changes in play | engine |
|---|---|---|---|
| **The Fifth Expedition** | returned from the first dungeon five times | its first level's bands flee the company (`flee` at the fight's start), and the dungeon's deepest known level is reached in one act | morale; a way |
| **Dragonslayer** | a foe of the Dragon order slain | fear immune; every dragon met parleys before it fights | immune; a talk opened |
| **Hundred Fights** | a hundred fights won (*Blooded* × 20) | the company's reckoning of any fight is exact (the odds in words, always right) | DangerSense certain |
| **Kingmaker** | a reeve or lord set in office by the company's doing | the town's law answers to the company: a toll waived, a gate opened | `Environment.laws` read for the company |
| **Deathless Name** | a companion buried by the company, and the undertaking they died for seen through | their name is known in every town; a stranger joins for their sake once | known; recruit |
| **Walked Every Hex** | every hex of a country visited | the map's unknown country is told as rumour before it is walked | the map's rumours |
| **The Golden Path** | every aim followed to its end without leaving one | *Knight of faith*: the golden path always visible, without a current quest (the owner's hidden perk) | Reach undertaking, unconditioned |
| **Omniscience** | (the owner's hidden creation perk: the jackpot's) | every lens revealed and the compass always available | every Reach; the compass |
| **Thrice Raised** | brought back from death three times by the rules | the death save is the player's to roll, with the act's choice of how it goes (heroic sacrifice, a blind attack, a fall) | the death edifice (owner-planes-creation-death-1129) |
| **Hoard** | a thousand coin held at once | a bank in town lends at no interest; a creditor waits a season | a debt's term |
| **The Library** | every book of a library read | the encyclopedia opens wholly, and its pages answer one question a day | the book; `knows` |
| **Breaker of Seals** | a forbidden Arcanum slotted (review-1201-product) | the Arcanum's dark price is the holder's, never the company's | the Arcana's price |

### The literature that hints

Hidden conjunctions (about one in fifty, §1) are made findable by the world's literature: books, songs, inscriptions,
a tavern's tale. Each is a thing that teaches a fact (`read_item` with `kindTeaches`, or a topic told), and the fact,
once known, makes its conjunction visible at the next second list (at creation of a later life in the same world, or
at the next level's offer). Knowing is never enough to *hold* the perk; it shows the way to it.

- **A book** in a library (the first library visited earns the encyclopedia: compactification) names a past figure
  whose life was the conjunction: *The Annals of the Sand Reeves* tells of a sheriff of the southern wells, his star
  and his question ("Seen any strangers?"). Read, it teaches `knows(company, conjunction:howdy_sheriff)`.
- **A song** (a skald's, a bard's) tells of a legend's deed as a feat that can be done again: *The Lay of the Fifth
  Descent*.
- **An inscription** below (the Old Masons' marks, a delving's wall) names a conjunction of the people who built it:
  *the stone-singer who was also a mathematician*.
- **A rumour** in an inn, heard by `listen` (and better heard with *Ear to the Wall*), names a jackpot's first piece.

The intelligent books, refugees of the Mathematical Age (review-1201-product), are the natural keepers of the hidden
conjunctions: a book that speaks knows which lives it was written for.

## 8. Constrained starts, secret conjunctions, the Tarot, standings

### Constrained starts

A constrained start is a **major perk taken at creation** that binds the whole life to one constraint, and pays for it
with one exceptional possibility (the owner, 1 December: the Gladiator is an optional constrained start and the
encounter laboratory's first fixture; the reference game stays the default). Each is built as a standing is
(data/standing/*: a module of its own, with its clocks and its work in Kyr), installed at creation beside the standing
(seam OR-6084). Its constraint is a set of acts refused or forced and a clock; agency grows until the constraint itself
can be changed by an act, never by waiting. Each also exposes a part of the engine to a test no ordinary life gives it.

| start | the governing constraint | the exceptional possibility | what it exposes about the engine | how agency grows to change the constraint |
|---|---|---|---|---|
| **Gladiator** | a fight in the arena each day, compulsory (a scheduled fight); the town's other doors shut while the contract stands | rapid levels (experience doubled in the arena); the crowd's favour, a resource spent on a reprieve or a patron | the encounter laboratory: combat grammar, a fight's cost, death in a fixture, a hundred battles headless | the crowd's favour buys a patron who buys the contract; ten wins earn the thumb; at the end, the arena itself bought (establish) |
| **Condemned** | a sentence: the gallows in seven days (a clock); the watch knows the face | nothing to lose: fear immune; a law broken adds nothing to the sentence | clocks and deadlines; the death edifice; investigation as a race | the true culprit established as a fact (the sentence overturned); a pardon bought from a lord; or flight, and life as an outlaw |
| **Anchorite** | walled in a cell at a shrine: no `go`, the world seen through one window | the town comes to the cell: every visitor asks counsel; Dream Walker and Ritual Literacy from the start | conversation as encounter (people who ask); knowledge without movement; facts reported against facts observed | counsel given that changes the town (establish); released by the bishop's word, or the vow broken (a mark the world keeps) |
| **Royal Hostage** | held at a foreign court as surety: the city is the whole map, a guard at the gate | the court's doors open as an aristocrat's (known +2 there); its secrets within reach | bonds, law and allegiance; a city as one hex of depth | the court's trust earned to the freedom of the city; ransomed by the house; or escape, which writes a war between the two |
| **Accursed** | a named curse: coin held rots, or a light never stays lit, or beasts flee the holder | the cursed see the uncanny: violet reach +2, and a curse's maker can be traced | conditions as world facts; bargains with a price (OR-3177) | the curse's origin found and lifted, turned on its maker, or embraced (transfigure) |
| **Dreambound** | sleeps twelve hours, and half lives in dreams: a rest is longer, a night watch never kept | Dream Walker from the start; dreams tell true things, held as believed until seen | rest, time and the provenance of knowledge (believed, observed) | the binder found: woken for good (the dreams lost), or made the dream's master |
| **Last Survivor** | no kin, no contacts, no standing: the home is ash | the last of a people's lore (a skill no one else has, as the knell or the oath); the killers' trail known | history and the world that lives where unvisited | vengeance; the home refounded as a settlement (establish); or the lore carried to a new people |
| **Unborn King** | a prophecy names the life heir to a crown that does not yet exist; those who fear it hunt the holder | the signs answer: the sky's signs speak at `watch_sky`, and the golden path is glimpsed | sagas, the long campaign, the central drama made personal | the kingdom founded (establish), the crown refused, or the prophecy fulfilled (transfigure) |

**Standings as relationships to the central drama.** The brief reads the four standings (commoner, adventurer, the
game's `hero`; aristocrat; prince) not as difficulty alone but as where the life stands to what the world is about:
the commoner beneath it (the drama happens to them), the adventurer hired into it, the aristocrat invested in it (a
stake and a debt), the prince at its centre (the claim). A constrained start combines with a standing, and the pair is
its own story:

| start | as a commoner | as a prince |
|---|---|---|
| Gladiator | sold to the arena for a debt: wins buy freedom, the crowd is the only friend | a hostage made a spectacle: each win shifts the court; the rival bets against the holder |
| Condemned | hanged for a lord's crime: no one will hear it | condemned by the usurper: the claim is the crime |
| Anchorite | a village's holy fool, walled in for their own good | a prince walled in to keep them from the throne, counselling the kingdom from a cell |
| Royal Hostage | a servant taken with the house's child, forgotten in the exchange | the house's heir, the treaty's whole surety |
| Accursed | cursed by a witch for a debt | cursed in the cradle by the rival's mother |
| Dreambound | dreams of a palace never seen | dreams the reign the prince would have had |
| Last Survivor | the last of a burnt village | the last of a fallen house, its claim alone |
| Unborn King | the prophecy's heir born in a ditch | the prophecy is the rival's |

A constrained start is a difficult choice (the Major Arcana, below): taking one opens the forbidden cards to the
creation draw, so the Condemned may begin with the Unsheathed Sword and the Accursed with the Closed Eye, each a
deeper bind. A constrained start is offered at creation the same way, as an engine question on its own step (after
the standing, since the pair is the story): each start shown large with its painting, its constraint and its
possibility said plainly, and "No such start" first among the options, the reference game being the default.

Each combination is a creation fact, so it can be a conjunction (§1): the commoner Gladiator's second list holds
*Crowd's Darling*; the prince Anchorite's, *The Voice in the Wall*.

### Secret conjunctions

About one valid build in fifty holds a secret conjunction. They follow three rules from the brief:

- **Some arise from apparently disadvantageous choices.** The trade-off taken, the weak ancestry, the poor standing:
  the player who chose badly by the numbers is the one the world surprises.
- **Qualitative powers, not bigger numbers.** Each is transfigure or establish in depth: a sovereignty, a sense, a rule
  of the world bent.
- **Hinted by the world's literature and its intelligent books** (§7): never offered unknown, never explained in the
  interface.

| secret | the conjunction | the power | engine | glyph |
|---|---|---|---|---|
| **The Winter Queen** | frost start; Lone Wolf (charisma given up); Winter, the black card, carried at creation's end | sovereignty over winter: in frost the weather is hers to set (snow called or stilled, written to the world); creatures of cold parley before they fight; cold never harms the company | the weather as a world fact set by an act; a talk opened with cold kinds; immune cold | **new: winter_crown** |
| **The Sightless Astronomer** | *Sightless* (a trade-off: no sight; sound perceived a place further) and astronomy | hears the stars: Celestial Navigation; by night, the hex's wonders heard wherever they are; illusions and blindness have no hold | the senses (screen-economy's Sense) read per member (seam OR-6085); Reach wonder by night; immune to sight effects | spells.spark |
| **The Holy Fool** | Unlettered Cunning and Reckless (wisdom and intelligence given up) and a faith profession | the fool's truth: no talk ever closes against the holder, no one strikes first at them in a settlement, and the golden path is glimpsed in dreams | talk's refusals read through the capability; a town's bands' intent; Reach undertaking at rest | signs.sign_sower |
| **The Gentle Ogre** | an ogre (intelligence −2) with Bookish Frame (strength given up) and a learning profession | the intelligent books speak to the holder first: a book read becomes a companion that answers one question a day | a book as a member-like voice (seam OR-6085); `knows` | peoples.half_orc |
| **The Debtor Saint** | an aristocrat who leaves the creditor's hundred unpaid, with the hospitality domain | every debt owed in the town is forgiven at the holder's word, and returned as loyalty: a command point a day per house forgiven | debts as world facts (the standing's creditor); command points (§6) | reasons.courier |

The jackpot (the owner's catfolk path to *Omniscience*) is the sixth, and the deepest hidden.

### The Tarot

The arcana are cards that are charms (data/rules/arcana.kyr; data/catalog/items/arcana.json): learnt, a small lasting
gift; carried, a larger one; set in a tier of the character's book, what that tier is for (a skill, a knack, a price
held off, a name in legend, a pledge). In the perk map:

- **An ordinary Major Arcanum** (the Fool, the Magician, the High Priestess… the faces arcana.kyr numbers) is a charm:
  its learnt gift a microperk, and carried or set in the book, a major: a gift that is a new verb and a drawback that
  binds the life (the Major Arcana, below). Each grants capabilities by the one machinery (§1).
- **A forbidden Arcanum** is a black card (today's five: the Masked Heart, the Horned Bride, the Bonfire, Aphrodite,
  Winter, each an attribute +2 with a price) taken further: its **restriction reshapes the whole life**, and its gift is
  transfigure in depth. While it is slotted the restriction holds; it is taken by theft or gift only, and putting it
  down has a price the world keeps.

| forbidden Arcanum | the restriction | the gift | what it makes precious |
|---|---|---|---|
| **The Unsheathed Sword** | a foe seen is a fight: no parley, no flight, no `slip_past` once a band is in sight | the holder's blow is never turned (no guard, no concealment, no images) | scouting and divination: seeing the band before it sees you (red reach, Augury) |
| **The Closed Eye** | no sight: the Look lens closed, the painting dimmed to what is heard | what is hidden from eyes is not hidden from the holder: illusions fail, the invisible is sensed | the companions' eyes, the other senses, a guide |
| **The Empty Purse** | never more than ten coin held: the rest is given where the holder stands | gratitude: every gift returns as a command point (§6) and a name known | barter, favours and the company's own purse |
| **The Burnt Bridge** | a place left is never re-entered | every first entry finds the place's best (`loot` +2, a cache shown) | maps, wayfinding, choosing the way |
| **The Silent Tongue** | no speech: talk only by gesture or by writing | what is written by the holder is believed (deception passes in writing) | the book, a scribe in the company, a companion who speaks |

Each restriction is a set of acts refused while the card is slotted, and each gift a capability: seam OR-6086.

### The Major Arcana

The ordinary Major Arcana, each matched to an old master's painting the corpus already holds (data/paintings/
registry.json ids), from the owner's and the lead's draft (1 December). Each card is a charm (above): carried or set in
the book, it gives a **gift that is a new verb or a perception** and binds its holder with a **drawback that is a
constitutional constraint**, a rule of the life while the card is held, never a number. The gift and the drawback come
together: no card is all gift. Each gift is a capability (one machinery, §1); each drawback is acts refused, forced or
changed while the card is held (the forbidden Arcana's machinery, seam OR-6086, at a gentler price).

| | card | painting | gift | drawback | engine | glyph |
|---|---|---|---|---|---|---|
| 0 | the Fool | `jester` | *Blessed Beginnings*: a first visit to a place offers one more chance-encounter row | can never learn a place's map: every return is told as new, and the gold is seen one step ahead only | an Explore… draw on a first visit (OR-1200's lottery); `visited` not kept for the map; Reach undertaking held to 1 | peoples.sylph |
| I | the Magician | `alchemist` | any mundane thing carried stands in for a spell's component or a device's part | each casting consumes a carried thing | a component's requirement read through the capability; a casting's cost an item (seam OR-6087) | spells.summon |
| II | the High Priestess | `aspirant` | the blue lens from act I; a secret withheld is shown greyed, "something is withheld here" | cannot lie: rows of deceit and bluff are never offered | Reach knowledge (OR-6073); the grey shade (an Atlas Shade, as deep blue: seam OR-6087); `pass_off` and deception refused | callings.mystic |
| III | the Empress | `empress` | gardens, herds and stores she tends yield double; the company's rations last a day longer | what she makes flourish withers if she is gone more than a few days | `gather` and a holding's yield doubled; rations (OR-6078); a clock on what she tends (seam OR-6087) | signs.sign_sheaf |
| IV | the Emperor | `king` | one order a day to anyone of lesser station present, obeyed | can neither take a commoner's work nor ask a favour | an act requiring the capability, compared by station (data/rules/station.kyr); a command point (§6); `work_keep` and the asks of favour refused | **new: orb_sceptre** |
| V | the Hierophant | `hierophant` | knows every shrine's observance, and is received at any temple as kin | bound by one order's vows: the acts its vows forbid are shown black | `make_offering` and a shrine's welcome through the capability; the black shade for an act forbidden (the brief's shades: seam OR-6082's family) | callings.cleric |
| VI | the Lovers | `hero` (Telemachus and Eucharis) | one companion shares hit points and knowledge with the holder | that companion's death is the holder's, unless a deed breaks the bond | shared hit points between two members (**seam OR-6087**); `knows` shared; death bound to death | spells.charm |
| VII | the Chariot | `chariot` | each day travelled without turning back adds 1 to every check, up to 3 | a retreat costs the bonus and a day's fatigue | a journey's direction kept as a fact; `allRolls` by it; fatigue (OR-1200) | spells.move |
| VIII | Strength | `lion` | calms a beast and bargains with it instead of fighting | may never strike first at a beast | a talk opened with beasts (Beast Speech's act); the first blow refused against a beast | **new: lion** |
| IX | the Hermit | `hermit` | alone, sees the hidden, and studies at double speed | companions leave past two | Reach exploration and knowledge +1 when the company is one (OR-6081); `learn_skill` time halved (OR-6077); a third companion refused | **new: hermit_lamp** |
| X | the Wheel of Fortune | `mystic` (enthroned before a great wheel) | reroll any roll once a day | the world rerolls one of the holder's rolls once a day, unasked | a reroll (seam OR-6081, as Foretelling); the **world's unasked reroll** a seam of its own (OR-6087) | **new: wheel** |
| XI | Justice | `justice` | knows a lie when told one, and courts heed her | each wrong witnessed is an obligation, or standing is lost | insight against a lie passes (`automaticChecks`); a court's ruling through the capability; an obligation as an undertaking forced, standing's `known` lost (seam OR-6087) | **new: sword_scales** |
| XII | the Hanged Man | none: **a commission** | sees the reverse of a situation: the second answer to a question, the hidden way out of a place | rewards are delayed to the next return | a talk's second topic and a site's hidden way through the capability; **rewards held until the next return** (seam OR-6087) | **new: hanged_man** |
| XIII | Death | `death` | speaks with the newly dead, and walks among the dead unmolested | healed only at a death, a burial or a rite | a talk with the newly dead (Psychopomp's act); the undead's intent toward the holder; healing refused but by `bury_companion`, rites or a death | signs.sign_scythe |
| XIV | Temperance | `scene-nymphaeum` | combines two potions, spells or plans into one act | never more than one of anything at a time | an act composed of two (seam OR-6087); a carry rule of one per kind | lives.life_healing |
| XV | the Devil | `demon` | a binding pact with anyone: any wish, for any price | each pact a black chain; three unpaid claim the soul | a pact as an undertaking with its price (OR-3177's bargains); the chain a mark kept; the third a death the world keeps | spells.fear |
| XVI | the Tower | `bolt` | breaks a structure, an oath or an institution outright | what the holder founds falls within a season | a world write that removes (a wall, a bond, a guild); a clock on what is founded | spells.thunder |
| XVII | the Star | `firmament` (Schinkel's vault for the Magic Flute) | at night under an open sky, the gold always knows the way | by day, indoors or underground, the gold is dimmed | Reach undertaking by the hour and the sky (OR-6081); the dimming a shade of gold (OR-6082's family) | **new: star_water** |
| XVIII | the Moon | `coven` | sleep shows one true omen of the next day's danger | a moonlit night brings one false row | a danger reckoned at rest, said as a believed fact; a false row offered (seam OR-6087) | **new: moon_towers** |
| XIX | the Sun | `dawn` | never benighted; lights a room and lifts fear | stealth is never offered | `capable(sunlight)`; fear lifted from the company; `slip_past` and stealth refused | **new: sun_rays** |
| XX | Judgement | `judgment` | once a life, calls back the dead: a companion, an enemy or a lost truth | every deed is told aloud at the next settlement | a raising by the rules (never a death unmade unasked: it is the card's one call, chosen); a fact restored; deeds told (OR-6080) | **new: trumpet** |
| XXI | the World | `astrolabe` | finishing any undertaking grants a new verb from it, for good | can never abandon an undertaking once begun | a capability granted on an undertaking seen through; abandoning refused | reasons.map |

**Who is offered a card, and how it is drawn** (the owner, 1 December):

- **The ordinary Major Arcana are offered only to a mystical life, and may be declined.** A life is mystical when its
  calling is an arcane caster (mage, bard, mystic) or its profession or background is magical. "Magical" is an explicit
  flag on the catalog entry (`mystical: true` in professions.json and backgrounds.json), never inferred from a name:
  - professions: astrologer, cartomancer, conjuror, demonologist, diviner, enchanter, enchantress, esotericist,
    fortune_teller, hermeticist, illusionist, kabbalist, magician, magus, medium, necromancer, oneiromancer, sorceress,
    spiritualist, summoner, wizard (learning); augur, druid, oracle, pythoness, seer, sibyl, soothsayer, theurge
    (faith); dream_conductor (stage);
  - backgrounds: arcanist, mystic, invoker, witch, fortuneteller, secretkeeper (learning); alchemist (healing); cultist
    (faith).

  Any other life is not offered the step at all: no row, no shut card. A mystical life may answer "Set the cards
  aside", and begins with none.
- **A forbidden card is offered only after a difficult choice**, by an explicit, predictable list, never a hidden
  score. A choice is **difficult** when the catalog entry says so (`difficult: "<why>"`, shown on the entry so the
  player knows before choosing):
  1. necromancy: the necromancy school, the death domain, or the necromancer's profession;
  2. the dark domains: darkness, chaos, poison;
  3. a trade-off major taken at creation (§4: Lean Years, Heavy-Footed, Burning Bright, Unlettered Cunning, Reckless,
     Lone Wolf);
  4. a constrained start (above);
  5. the commoner's standing;
  6. a people with two or more scores lowered in the catalog: goblin, gnoll, glimmerkin, catfolk, sylph, undine,
     birdfolk, fae, minotaur, ogre, kobold, troll (listed by id, so the list changes only when the flag is set, not
     when a number moves; catfolk's place here is the jackpot's door);
  7. the margins' kind of life (any profession or background of it).

  One difficult choice opens the forbidden cards to the draw; it is said on the step ("Your necromancy has drawn a darker
  card"), so the player knows why. A forbidden card is never offered to a life with none of them, and it can always be
  declined.
- **How the creation step knows.** The card step comes after the perk, so every fact it reads is already chosen:
  the calling, the school or domain, the ancestry, the standing, the background and its kind, the profession, the perk
  and the constrained start (CreationFlow's member). The step is built only when the life is mystical or difficult, by
  the catalog flags above; nothing is computed in a client.
- **The picker is a draw, unmistakable.** Today's step (CreationFlow.card(): "Before all this, a card came into your
  hands. Which?") offers the three black cards to everyone, the gift and the price muted as small facts beneath. The
  owner wants instead that the player is plainly drawing a card. As an engine question:
  - `ask`: "You draw a card." (or, after a difficult choice, the step says which choice drew the darker one);
  - `cards`: three dealt from the deck the life may draw from (the Major Arcana for a mystical life, the forbidden
    Arcana besides after a difficult choice), dealt by a draw keyed by the life's stable identity, so the same life
    is dealt the same three; and "Set the cards aside";
  - each card's own `painting` (the registry id above), its numeral and name, and two plain lines labelled by the
    engine, **Gift** and **Bound** (or **Price**, for a forbidden card), the same weight as the name: never muted
    facts beneath;
  - `present: 'draw'`, a new presentation hint (seam OR-6087): the frame draws the dealt cards large, side by side
    at 1280 and one at a time at 390, as it draws any hinted step. The page invents nothing: no flip animation, no
    deck widget beyond what the hint says; a held press takes the card, as every consequential creation choice is
    taken (CreationReview.press).

**What needs new engine work** (filed as OR-6087): the Lovers' shared hit points; the Hanged Man's rewards delayed to
the next return; the Wheel's unasked reroll by the world; the Magician's casting cost in things; Temperance's composed
act; the Moon's false row; Justice's forced obligation; the grey "withheld" shade and the Empress's withering clock.

**Paintings:** every card but one has its painting. **The Hanged Man has none and needs a commission.** And a data
defect found on the way: the `docent` painting's registry entry carries a raw XMP blob in its `artist` and `credit`
fields (`</rdf:Seq> </dc:creator> <dc:rights>…`), not a name; the registry's reader should take the creator and
rights values, not the markup.

## 9. The first wave: 59 perks where play is

Play today is the reference game: the first town, the old woods beside it, the first dungeon below; creation; fights;
talk and trade. The first wave moves the perk map's coverage most there, and it is ordered so that what today's
vocabulary holds lands first, and each seam it needs is one row, not many.

**Before the wave:** OR-6070 (the perk record and a perk at every level), OR-6074 (perks held by weapon kind and
armour), OR-6071 (the start terrain held as a fact of the life). Without OR-6070, a perk has no place to be offered
after creation; the other two each open a dozen perks.

| # | group | perks | count | needs |
|---|---|---|---|---|
| A | the colour majors, their reach in act I | Far-seeing, Keen-eyed, Tactician, Haggler, Mathematician | 5 | OR-6073 (a Reach for each toned aspect, by the perk: the mechanism is today's) |
| B | attributes | Ox-Shouldered, Light Fingers, Iron Gut, Quick Study, Patient, Bearing; Heavy-Footed, Unlettered Cunning, Head in the Clouds | 9 | today's vocabulary |
| C | the town and below | Everyone's Confidant, Ariadne's Thread, Ear to the Wall, Old Masons' Marks, Know the Alleys, Corridor Drill, No Questions Asked, Nose for Gold, Sharp Accounts, Clockwork Sympathy | 10 | Know the Alleys and Nose for Gold today; the rest an act each requiring the perk; No Questions Asked OR-6076 |
| D | the old woods | Leaf-Reader, Woodland Larder, Greenwood Ambush | 3 | Leaf-Reader today; OR-6078; OR-6081 |
| E | the second list's proof | Howdy, Sheriff; Wanted Poster | 2 | OR-6071, OR-6072 (and a desert start, the owner's own example) |
| F | weapon focus for the callings' arms | blade, axe, staff, mace, warhammer, spear, bow, crossbow, unarmed | 9 | OR-6074 |
| G | masteries that grant an ability | Riposte, Cleaving Habit, Marked Quarry, Flurry | 4 | OR-6074 (grant by weapon) |
| H | armour focus | cloth, leather, metal | 3 | OR-6074 |
| I | profession microperks: each kind's first shape | W1, R1, M1, S1, H1, F1, L1, E1, A1, Wa1, St1, T1, C1, Mg1 | 14 | today's `checks` (A1: OR-6074) |

The new verbs (§4) follow the wave by origin: *Beast Speech* and *Surefooted* are its first capabilities given by more
than one source, and prove the one machinery (§1) once OR-6070 lands. The constrained starts wait on the encounter
laboratory and the content push (the owner's order), the Gladiator first.

Group I alone gives every one of the 598 professions and backgrounds a held microperk, since a profession whose shape
is not yet built takes its kind's first until it is. That is the cheapest coverage on the map.

**The acceptance for the wave:** each perk a spec on a fragment (pay only for the semantics under test): the holder
sees the row, the mark or the outcome another does not. Howdy, Sheriff is the wave's experience pin: a desert life
begun with a reeve's profession is offered the perk on the second list, and in the first town every townsperson's talk
has "Seen any strangers?" with an answer the journal keeps.

## 10. Glyphs

The owner, through the lead (1 December): every major perk has a glyph, unique among the perks. It need not be unique in
the interface; better if it already appears in play as a small element, so that the player who attends to it is
rewarded when the perk is offered ("that is the warrant I came to town with"). Glyphs are emblems
(data/paintings/emblems.json, 124 across 12 sets today), drawn neutral like every emblem: an Atlas colour never fills a
perk's glyph.

### The rules

- **A major perk's glyph is unique among all perks** (majors, legendaries, legends). An emblem's id may be used by
  one perk at most; its text fallback (a unicode character) may repeat.
- **Its link is apt and visible.** Every glyph below names where it already lives in play: an act on the rail, a
  sign in the sky at creation, a people's or a calling's card, a place's mark, a spell's effect, a reason for coming.
- **A legendary is its path's glyph in the legendary ring**: a plain neutral double ring drawn by the frame, not a new
  asset. The school's or domain's glyph alone is its major; ringed, its legendary. So each composite is unique.
- **A legend is its glyph in the prismatic ring** (§6: the story's one exception), and so is a thing made by a story
  point.
- **The five creation perks keep their emblems** (CreationPerks.emblems): `ways.wise`, `spells.sight`,
  `ways.discipline`, `lives.life_trade`, `spells.craft`.

### Smaller perks and charms: the tally

Microperks and minors have no glyph of their own. They are identified by a **tally**: their element's name in the
sheet's small type, with one dot for a microperk and two for a minor, grouped under the glyph of the element they
intensify where it has one (a profession's microperk under its kind's `lives` glyph; a weapon focus under the weapon's
mastery glyph, drawn dim until the mastery is held; an attribute's boost under nothing, the attribute's name being
enough). The owner's ten-by-ten of tiny badges is the tally at its densest: dots, not pictures.

A **charm's ability** is identified by the charm itself (its item's portrait, as any carried thing) and the **shape of
the slot it sits in**: a circle in a skill's slot, a diamond in an ability's, a square in a perk's. The same charm reads
differently in each slot (charm-slots.feature), and its shape says which.

### The major perks' glyphs

Existing emblems are named `set.id`; a new one is **new: id** (listed after).

| perk | glyph | where it already lives in play | why the link is apt |
|---|---|---|---|
| Far-seeing | ways.wise | the warrior's and monk's way of wisdom | (today's) |
| Keen-eyed | spells.sight | a divination spell's effect | (today's) |
| Tactician | ways.discipline | the monk's way of discipline | (today's) |
| Haggler | lives.life_trade | the scales of a trade's life at creation | (today's) |
| Mathematician | spells.craft | a crafting spell's effect | (today's) |
| The Green Road | signs.sign_hart | the Hart in the sky at birth | the hart leads the hunter through the wood |
| Wisp-Wise | signs.sign_lantern | the Lantern in the sky; the Lamplit eye's sign | a lantern over the fen is a wisp |
| Cairn Omen | signs.sign_crown | the Crown in the sky | the crown of stars, read from a peak |
| Fireside Counsel | signs.sign_hearth | the Hearth in the sky | counsel given at the hearth through the long night |
| Night Caravan | signs.sign_ship | the Ship in the sky | the caravan is the desert's ship, steered by stars |
| Everyone's Confidant | ways.compassion | the monk's way of compassion | the confessor listens with compassion |
| Ariadne's Thread | acts.back | the way back, on every scene's rail | the thread is the way back, always |
| Leaf-Reader | places.place_wild | the open country's place-mark | the wood is read like a page |
| Peat-Reader | reasons.lost | the reason for coming "lost" | what the bog took, found |
| Lay of the Stone | peoples.dwarf | the dwarf's people card (a mountain) | the dwarves emerged from the plane of rock |
| Read the Ice | lives.life_water | the water's life at creation (the waves) | the water under the ice |
| Howdy, Sheriff | reasons.order | the reason for coming "under orders" (a written order) | a sheriff's warrant: a life that came to town under orders sees its paper again |
| Ear to the Wall | figures.someone | the hooded head of anyone unpainted | the listener no one notices |
| Old Masons' Marks | acts.search | Search on the rail | the marks are found by searching the walls |
| Greenwood Ambush | signs.sign_fox | the Fox in the sky | the fox waits in cover |
| Sunk in the Reeds | peoples.lizardfolk | the lizardfolk's card (a reptile's eye) | the eye just above the water, in the causeways |
| Hold the Pass | places.place_road | the road's place-mark | the pass is the road, held |
| Winter's Teeth | signs.sign_wolf | the Wolf in the sky | the winter wolf |
| Sandstorm Rider | **new: rider** | the mounted professions' life (to be drawn for spahi, charioteer) | a rider bent into the wind |
| Know the Alleys | places.place_town | the town's place-mark | the town is the ground |
| Corridor Drill | acts.companion | a companion's icon on rows | the guard covers the companions |
| Woodland Larder | reasons.herbs | the reason for coming "for herbs" | the forager's basket |
| Fen Market | signs.sign_swan | the Swan in the sky | the swan of the fens |
| Colour in the Pan | **new: gold_pan** | the gems' finds, when a gem is drawn (to be drawn there too) | the prospector's pan with its flecks |
| Pelt Price | signs.sign_bear | the Bear in the sky | the bear's fur |
| Water Is Coin | lives.life_roads | the roads' life (a road and its stones) | the caravan road |
| No Questions Asked | lives.life_shadows | the shadows' life (a mask) | the fence's trade is the shadows' |
| Nose for Gold | places.place_cave | the cave's place-mark | the gold is below |
| Fairy Ring | peoples.fae | the fae's card (a flower) | the ring is the fae's door |
| Bells Under Water | peoples.undine | the undine's card (a drop) | the springs' people hear the bells |
| Harmonic Stone | callings.bard | the bard's calling (a lyre) | the stone is sung open |
| Snowflake Symmetry | spells.frost | a frost spell's effect (a snowflake) | the snowflake is the symmetry |
| Sand Tables | peoples.catfolk | the catfolk's card | the time-displaced mathematicians of Tethys |
| Sharp Accounts | lives.life_learning | the learning's life (a pen) | the ledger kept in a fair hand |
| Clockwork Sympathy | lives.life_mechanisms | the mechanisms' life (a gear) | the Mathematical Age's works |
| Lean Years | acts.go_on | Go on, on the rail | the first to move |
| Heavy-Footed | ways.toughness | the warrior's way of toughness | the body as wall |
| Burning Bright | spells.fire | a fire spell's effect | the candle burnt at both ends |
| Unlettered Cunning | lives.life_margins | the margins' life (a beggar's bowl) | the street's learning |
| Reckless | ways.brave | the warrior's way of bravery | courage without its counsel |
| Lone Wolf | reasons.wanderer | the reason for coming "a wanderer" | the one who goes alone |
| Cleaving Habit (axe) | **new: axe** | the axes' rows in a fight (to be drawn beside them) | the axe |
| Long Guard (polearm) | **new: polearm** | as the axe | the halberd's head |
| Riposte (blade) | callings.warrior | the warrior's calling (a sword) | the sword |
| Knock Senseless (club) | **new: club** | as the axe | the club |
| Marked Quarry (bow) | callings.ranger | the ranger's calling (a bow) | the bow |
| Rain of Darts (dart) | **new: dart** | as the axe | three darts |
| Disarm (whip) | **new: whip** | as the axe | the coiled whip |
| Braced Shot (crossbow) | **new: crossbow** | as the axe | the crossbow |
| Around the Guard (flail) | **new: flail** | as the axe | the flail's swinging head |
| Bone-Breaker (mace) | **new: mace** | as the axe | the flanged mace |
| Armour-Splitter (pick) | lives.life_earth | the earth's life (a pick) | the pick |
| Ringing Blow (warhammer) | acts.the_tools | Options on the title's rail (a hammer) | the hammer |
| Spiked Momentum (morningstar) | **new: morningstar** | as the axe | the spiked ball |
| Staff of the Road (staff) | callings.mage | the mage's calling (a staff and its light) | the staff |
| Three Stars (shuriken) | **new: shuriken** | as the axe | the throwing star |
| The Shepherd's Stone (sling) | **new: sling** | as the axe | the sling and its stone |
| Set Against the Charge (spear) | **new: spear** | as the axe | the spear set in the ground |
| Netman (trident) | **new: trident** | as the axe | the trident |
| Opening Throw (javelin) | **new: javelin** | as the axe | the javelin in flight |
| Flurry (unarmed) | callings.monk | the monk's calling (the turning way) | the open hand's art |
| Robes of Office (cloth) | **new: robe** | the cloth armours' rows (to be drawn beside them) | a robe |
| Second Skin (leather) | **new: jerkin** | as the robe | a leather jerkin |
| Iron Wall (metal) | lives.life_arms | the arms' life (a shield) | the iron wall |
| Grown Plate (inherent) | **new: scales** | as the robe; a people's own armour | overlapping scales |
| the eight schools' majors | schools.* | the mage's school at creation; the school's spells | the school itself |
| the twelve domains' majors | domains.* | the cleric's domain at creation | the domain itself |
| the six other domains' majors | **new: knowledge, magic, trickery, travel, hospitality, remembrance** | the cleric's domain at creation (the set grown to eighteen) | the domain itself |
| every school's and domain's legendary | its major's glyph in the legendary ring | as its major | the path's end |
| The Fifth Expedition | acts.another | Another… (another try) | again, and again |
| Dragonslayer | **new: dragon** | the Dragon order (assets/emblems-monsters.png, made a set) | the order slain |
| Hundred Fights | spells.harm | a harming spell's effect (a strike) | the strike, a hundred times |
| Kingmaker | lives.life_court | the court's life (a crown) | the crown given |
| Deathless Name | places.place_shrine | the shrine's place-mark | where the name is kept |
| Walked Every Hex | acts.the_map | the map (a folded sheet) | the map walked whole |
| The Golden Path | acts.the_compass | the compass | the way always known |
| Omniscience | acts.look_about | Look, on the rail (an open eye) | everything seen |
| Thrice Raised | spells.heal | a healing spell's effect | brought back |
| Hoard | reasons.debt | the reason for coming "a debt" (a coin) | the debt become a hoard |
| The Library | acts.the_book | the book | every page read |
| Breaker of Seals | spells.curse | a curse's effect | the forbidden price |
| Surefooted | peoples.halfling | the halfling's card (an acorn) | the nimble, lucky people |
| Quick Hands | callings.thief | the thief's calling (a key) | the thief's hands |
| Beast Speech | figures.animal | the paw drawn for an animal with no likeness | the animal answers |
| Celestial Navigation | acts.journey | the journey's way on the rail | the way found by the stars |
| Architectural Insight | places.place_ruin | the ruin's place-mark (a tower) | the building read |
| Ritual Literacy | lives.life_faith | the faith's life (a candle) | the rite read and kept |
| Inspired Leadership | ways.strong_willed | the warrior's way of the strong will | the will that holds the company |
| Master Artificer | peoples.gnome | the gnome's card (a pointed cap), the inventive people | the maker |
| Dream Walker | ways.telepath | the mystic's telepath way (two minds met) | two minds meeting in a dream |
| Gladiator (constrained start) | **new: laurel** | the arena's victor (to be drawn on the encounter laboratory's fixture) | the victor's wreath |
| Condemned | acts.wait | Wait (an hourglass) | the sand running out |
| Anchorite | ways.seer | the seer's eye | the one who sees from the cell |
| Royal Hostage | callings.noble | the noble's signet ring | the house's ring, held as surety |
| Accursed | spells.drain | a draining spell's effect | what the curse takes |
| Dreambound | spells.sleep | a sleep spell's effect (a moon) | bound in sleep |
| Last Survivor | reasons.kin | the reason for coming "kin" (a house) | the kin and the house lost |
| Unborn King | spells.light | a light spell's effect (a sun) | the sun not yet risen |
| 0 the Fool (Arcanum) | peoples.sylph | the sylph's card (the wind) | the traveller blown on, one foot over the edge |
| I the Magician (Arcanum) | spells.summon | a summoning spell's effect | the hand that conjures from what is carried |
| II the High Priestess (Arcanum) | callings.mystic | the mystic's calling (an open eye) | the eye that sees what is withheld |
| III the Empress (Arcanum) | signs.sign_sheaf | the Sheaf in the sky | plenty |
| IV the Emperor (Arcanum) | **new: orb_sceptre** | the card's face | the rule kept |
| V the Hierophant (Arcanum) | callings.cleric | the cleric's calling (the sun) | the old way, taught |
| VI the Lovers (Arcanum) | spells.charm | a charm's effect (a heart) | two hearts |
| VII the Chariot (Arcanum) | spells.move | a moving spell's effect | going on |
| VIII Strength (Arcanum) | **new: lion** | the card's face | the lion held gently |
| IX the Hermit (Arcanum) | **new: hermit_lamp** | the card's face | a lamp carried alone |
| X the Wheel of Fortune (Arcanum) | **new: wheel** | the card's face | the turn of the wheel |
| XI Justice (Arcanum) | **new: sword_scales** | the card's face | the scales level |
| XII the Hanged Man (Arcanum) | **new: hanged_man** | the card's face, when commissioned | the world seen upside down |
| XIII Death (Arcanum) | signs.sign_scythe | the Scythe in the sky | the reaper's scythe |
| XIV Temperance (Arcanum) | lives.life_healing | the healing's life (a mortar) | two things mixed into one |
| XV the Devil (Arcanum) | spells.fear | a fear spell's effect | the dread of the price |
| XVI the Tower (Arcanum) | spells.thunder | a thunder spell's effect | the bolt that breaks the tower |
| XVII the Star (Arcanum) | **new: star_water** | the card's face | the star over the water |
| XVIII the Moon (Arcanum) | **new: moon_towers** | the card's face | the moon between two towers |
| XIX the Sun (Arcanum) | **new: sun_rays** | the card's face | the sun |
| XX Judgement (Arcanum) | **new: trumpet** | the card's face | the call that wakes the dead |
| XXI the World (Arcanum) | reasons.map | the reason for coming "a map" | the world as a map completed |
| The Winter Queen (secret) | **new: winter_crown** | the corner of Winter, the black card (to be drawn there) | the crown of frost |
| The Sightless Astronomer (secret) | spells.spark | a lightning spell's effect (a four-pointed star) | the star heard, not seen |
| The Holy Fool (secret) | signs.sign_sower | the Sower in the sky | the fool sows without looking |
| The Gentle Ogre (secret) | peoples.half_orc | the half-orc's card (tusks) | the tusked reader |
| The Debtor Saint (secret) | reasons.courier | the reason for coming "a courier" (a letter) | the creditor's letter, answered |

The table is checked for uniqueness (each `set.id` once), and the perk-map census should hold it so (OR-6083).

### Spell sub-schools

Today a spell's row draws what it is *for* (SpellKinds: eighteen effects, read from its first effect), and its school's
glyph is drawn at the school (creation, the encyclopedia). The proposal: a **sub-school**, read the same way from what
the spell does, chooses the spell's glyph within its school; where no sub-school fits, the school's own glyph is the
fallback. So a conjurer's summoning and its teleport no longer look alike.

| school | sub-school (read from) | glyph |
|---|---|---|
| abjuration | warding (a ward laid on a friend) | spells.ward |
| | dispelling (a status removed from a foe or a friend) | **new: unbind**: a ring broken open |
| | banishment (a summoned foe sent away, `flee` on the summoned) | **new: banish**: an arrow leaving a circle |
| | resistance (`resist`, `resistances` laid) | spells.ward |
| conjuration | summoning (`summon`) | spells.summon |
| | calling (a summons of a particular creature: the animal companion, a familiar) | **new: beckon**: a hand beckoning from a circle |
| | creation (a thing made: `craft`) | spells.craft |
| | healing (`heal`, `gain`) | spells.heal |
| | teleportation (the caster or a friend moved to a place) | **new: blink**: two rings joined by a dotted arc |
| divination | scrying (`sight`) | spells.sight |
| | augury (`augured`, the reckoning told) | ways.seer |
| | detection (`remove` on a foe: revealing) | acts.search |
| enchantment | charm (`charmed`, `distracted`, `mocked`) | spells.charm |
| | compulsion (`confused`, `dominated`, controlledActions) | **new: strings**: a puppet's crossbar |
| | sleep (`asleep`, `calm`, `paralyzed`) | spells.sleep |
| | fear (`fear`, `fleeing`, `despair`) | spells.fear |
| | inspiration (a boon to friends by the mind: the bard's) | schools.enchanter (fallback) |
| evocation | by element: fire, cold, lightning, thunder | spells.fire, spells.frost, spells.spark, spells.thunder |
| | force (harm of no element) | spells.harm |
| | light (`lit`) | spells.light |
| illusion | figment (an image seen by all) | schools.illusionist (fallback) |
| | glamer (invisibility, `invisible`, `concealment`) | **new: fade**: a figure in a dotted outline |
| | images (`images`: Mirror Image) | **new: twin**: two outlines, one behind the other |
| necromancy | draining (`drain`, necrotic harm) | spells.drain |
| | curse (a foe weakened: `weakened`, `fatigued`) | spells.curse |
| | animation (`revive` of the undead) | **new: risen**: a hand from the ground |
| | the dead spoken to (rites, reading_the_dead) | schools.necromancer (fallback) |
| transmutation | movement (`flight`, haste, `move`) | spells.move |
| | enhancement of a thing (`keen`, `unbarring`, `luminous_blade`) | spells.craft |
| | polymorph (`polymorphed`) | **new: change**: two shapes, the one becoming the other |
| | enhancement of a body (attributes laid) | schools.transmuter (fallback) |

Sub-schools needing new glyphs: abjuration's dispelling and banishment; conjuration's calling and teleportation;
enchantment's compulsion; illusion's glamer and images; necromancy's animation; transmutation's polymorph (nine).

### New glyphs, in all

| set | new glyph | what it depicts |
|---|---|---|
| arms (a new set: what is wielded) | axe, polearm, club, dart, whip, crossbow, flail, mace, morningstar, shuriken, sling, spear, trident, javelin | each the weapon's head or whole silhouette, one line weight with the callings' sword, bow and staff (which stand for blade, bow and staff) |
| armour (a new set) | robe, jerkin, scales | a robe's fall; a laced leather jerkin; overlapping scales |
| domains (grown to eighteen) | knowledge | a lamp above an open book |
| | magic | a knot of three loops (the weave) |
| | trickery | a key with a crooked bit |
| | travel | a pilgrim's staff and a scallop shell |
| | hospitality | a loaf beside an open door |
| | remembrance | a knotted cord |
| perks | rider | a rider bent forward over a horse's neck |
| | gold_pan | a shallow pan with flecks |
| | laurel | a victor's wreath |
| | winter_crown | a crown of frost points |
| the Major Arcana | orb_sceptre, lion, hermit_lamp, wheel, sword_scales, hanged_man, star_water, moon_towers, sun_rays, trumpet | an orb and a sceptre; a lion's head; a lamp on a staff; an eight-spoked wheel; a sword upright through scales; a figure hung by one foot; an eight-pointed star over water; a crescent between two towers; a sun of straight and wavy rays; a trumpet with its banner |
| | dragon | the Dragon order's head (the monster orders made a set) |
| spells (sub-schools) | unbind, banish, beckon, blink, strings, fade, twin, risen, change | as in the sub-school table |
| frame (not assets) | the legendary ring; the prismatic ring | a neutral double ring; a still, low-chroma hue circle (§6) |

Forty-seven new glyphs, and two rings the frame draws. A glyph made for a perk should also be drawn where its link says
(the rider beside the mounted professions, the axe beside the axe's rows), so that the link exists before the perk is
offered.

## 11. Seams, filed

Each is a wanted scenario in its capability's file, tagged with its id.

| row | what the engine lacks | perks waiting on it | filed in |
|---|---|---|---|
| OR-6070 | the perk record (tier, kind, elements, glyph) and a perk offered at every level | every perk past creation | I-play/perks-unlock |
| OR-6071 | the start terrain held as a fact of the life | the 25 regional colour by terrain majors | I-play/combination-perks |
| OR-6072 | the second list and hidden conjunctions | Howdy, Sheriff and every conjunction | I-play/combination-perks |
| OR-6073 | a Reach for each toned aspect, by the colour perks | the five colour majors in act I | I-play/perks-unlock |
| OR-6074 | perks held by weapon kind and armour worn; a grant while wielded | 20 focuses, 20 masteries, 7 armour perks, A1 | I-play/perks-unlock |
| OR-6075 | a skill's resting attribute and spell slots set by a perk | six rule-change attribute perks, Hollow Frame | I-play/perks-unlock |
| OR-6076 | prices changed by a perk | T1, S3, No Questions Asked, Pelt Price, Water Is Coin, Welcome Guest | I-play/perks-unlock |
| OR-6077 | act times changed by a perk | R2, Fleet of Foot, Trap-Taker, the elf's rest | I-play/perks-unlock |
| OR-6078 | rations kept by a perk | Woodland Larder, Wa3 | I-play/perks-unlock |
| OR-6079 | story points (the ladder's top) | the near-wish; Overchannel's and Burning Bright's rungs below it wait on OR-1200 | I-play/progression |
| OR-6080 | deeds as world facts; legends | every legend | I-play/deeds |
| OR-6081 | perk conditions beyond ground and weapon (first round, foe kind, size or status, hour, alone, a critical's status) | Lean Years, Reckless, Lone Wolf, Greenwood Ambush, Night Caravan, a third of the masteries | I-play/perks-unlock |
| OR-6082 | the story's prism, the colour grammar's one exception | legends, story-made things | IV-experience/narration |
| OR-6083 | glyphs for the majors (47 new) and spells by sub-school | every major's glyph | IV-experience/paintings |
| OR-6084 | constrained starts as creation modules (a standing's form: acts refused or forced, a clock, a way out by an act) | the eight constrained starts, and their pairings with the standings | IV-experience/creation |
| OR-6085 | the secret conjunctions' qualitative powers: senses per member (Sightless), a book as a voice, weather set by an act | the five secrets | I-play/combination-perks |
| OR-6086 | forbidden Arcana: acts refused while a card is slotted, and its gift a capability | the five forbidden Arcana; the Major Arcana's drawbacks | I-play/charms |
| OR-6087 | the Major Arcana's new engine work (and the creation draw: the `mystical` and `difficult` catalog flags, the `draw` presentation): shared hit points, rewards delayed to the next return, the world's unasked reroll, a casting paid in things, a composed act, a false row, a forced obligation, the withheld shade, a withering clock | the Lovers, the Hanged Man, the Wheel, the Magician, Temperance, the Moon, Justice, the High Priestess, the Empress | I-play/charms |

Rows OR-6088 and OR-6089 are left for the perk-map builder's findings.

Perks that use Kyr acts requiring the perk (`capable`) need no seam: an act's `Requires` can name a capability today.
They want only their act written, in the module that owns the place (the first town's, the dungeon's).
