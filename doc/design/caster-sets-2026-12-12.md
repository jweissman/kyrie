# Caster survivability by items: worn things, starting gifts, and four sets (12 December)

The owner, 12 December (asks/2026-12-12-caster-sets.md): casters kept alive at early levels by magic items (rings,
belts, boots), sets as a cycle of full suits a mage may mix and match, true uniques authored and everything else
procedural, a perk or gift that rolls two or three starting items, and four starting sets: Ranging Days, Arms of
Elvenkind, the Blacksuit and Modern Medium.

## Why now

The SRD arithmetic round (srd-b-1224, parked) measured the problem. Under the SRD's hit points:
- a first-level mage's median is 3 hit points before her Constitution placement was raised, and 4 after;
- she stays at depth 0 on all five careful expeditions;
- with Lambert, the SRD wolves fell her in 10 trials of 12.

The SRD's own answer for a caster is not more hit points but things worn and spells prepared. Items are that answer,
and they give the build a shape, as the perks do.

## What the engine already carries

The item catalogue (data/catalog/items/) holds a worn thing well:
- a slot (ring, neck, waist, feet, cloak, body, head, hands, charm, focus);
- modifiers (AC, saves, attributes, resistances, spell DC);
- hooks (a status applied when a fight starts, or when struck);
- `grants` (a skill or an ability);
- charges and a use;
- `unsupported`, which says honestly what the engine does not execute yet.

**One convention to keep straight:** a worn thing's `modifiers.ac` is better when lower (a ring of protection is −2),
while body armour's own `armor.ac` is an ascending bonus (chain mail 5, banded 6).

A wonder already exists for a caster's first ring: `ring_of_minor_protection` (AC −1).

## What it lacks, for these sets

1. **Who may wear what by its make, not its id.** A calling's armour list names ids (the mage's is `cloth` alone), so
   "elven chain, usable by wizards or thieves" cannot be said. Wanted: an armour's own `wornBy` (callings or
   traditions) that overrides the calling's list.
2. **A save against one kind of thing.** Saves are by kind (will, reflex, magic), not against a condition. The Cape of
   Good Hope's "+4 against fear" needs it, and the conditions' ladders (doc/design/conditions-2026-12-12.md) give fear
   its family.
3. **A power a day.** "Silence once a day", "one command a day", "a wall of force twice a day": charges that return at
   dawn. Charges exist; their return by the world's clock does not.
4. **A set.** Pieces that name their set, a bonus for two or more worn together, and the set drawn whole in the book.
5. **What the world does around a thing:** lycanthropes forced to their animal form, game drawn to a hunter, a pouch
   that teleports to another hoard. Each is a world rule a thing wakes, written in Kyr, never a flag.

## The four sets, mapped

Each piece says what it can do today and what waits on which lack. A piece is real once its "today" column is in the
catalogue; the rest stays in its `unsupported` field, said honestly.

### Ranging Days (the ranger's and the hunter's; rare)

| Piece | Slot | Today | Waits on |
|---|---|---|---|
| Lunar Brooch | neck | none | the lights family (OR-8334), lycanthropy as a world rule |
| Eastern Wooden Armor | body | chain's protection +1, AC 4 by the old count (`armor.ac` 6), light, silent | concealed under clothing (a seen-or-not state) |
| Cape of Disguise | cloak | none | a shape taken (the conditions' `shapechanged`, a world rule) |
| Charm of Hunting | charm | none | game drawn to the bearer (a draw the hunt reads) |

### Arms of Elvenkind (the elven make; rare)

| Piece | Slot | Today | Waits on |
|---|---|---|---|
| Bow of Elvenkind | weapon | a longbow +2 to hit and damage | |
| Dagger of Silence | weapon | a dagger +1 | silence once a day (a power a day; silence as a condition) |
| Elven Chain Mail | body | chain's protection, light | worn by mages and thieves (`wornBy`) |
| Boots of Elvenkind | feet | grants stealth | silent on 9 in 10, 19 in 20 hiding (a check's own die) |
| Cape of Good Hope | cloak | will +2 (adapted) | +4 against fear, and a save where none is allowed |

### The Blacksuit (the courtier's and the thief's; mythic)

| Piece | Slot | Today | Waits on |
|---|---|---|---|
| Armor of Command | body | charisma +2 (adapted) | charisma as 18 in encounters; a command a day |
| Belt of the Golden Serpent | waist | none | an antimagic shell; summoned beings dispelled by caster level |
| Boots of Gentle Thievery | feet | AC −2 | "flip", a tactic in a fight (−4 AC that round) |

### Modern Medium (the arcane wanderer's; mythic)

| Piece | Slot | Today | Waits on |
|---|---|---|---|
| Armor of the Arcane | body | a mage's body armour of AC 3 by the old count (`armor.ac` 7, cloth, light) | infravision; low spells absorbed until 1d20+12 is spent |
| Arcane Belt | waist | grants the light skill | darkness, levitation, a wall of force twice a day |
| Pouch of Marvels | charm | none | a procedural treasure-maker: 1d20+10 draws from twelve kinds (each 1d6), empty a day, then gone to another hoard |

The **Pouch of Marvels** is the best seam for procedural generation in the list: a Deem table of twelve kinds and their
six each, a pouch that moves between hoards (the world places it again), and a diviner who can track it. It is worth
a design of its own once the deep's hoards are realised lazily.

## Authored and generated

The owner's rule, kept:
- **True uniques are authored:** a named set, a relic, a thing with a history.
- **Everything else is procedural:** a ring of protection, boots of striding, a cloak of resistance. These are drawn
  from Deem tables of bases × enchantments × makes (elven, dwarven, eastern, arcane), each make giving its pieces a
  look and a word.

A set is authored; its pieces' minor cousins ("elven boots" without the set's name) are generated from the make.

## Starting gifts

- **A caster's kit:** at creation, a mage (and later every arcane caster) takes one worn minor item, drawn by the
  life's seed from a short table: a ring of minor protection, a cloak of resistance, boots of striding, a belt of the
  steady hand. This is a balance change to every mage's first hour, so it lands in its own round with the world gate
  read before and after.
- **The Heirlooms perk (a gift):** roll two or three starting items on a richer table, one of them possibly a set's
  piece. A build start, in the owner's sense of 11 December: it tests the items part of the game.

## Order

1. **The caster's kit** (OR-8361): one worn minor item for a mage at creation, from the existing wonders, measured by
   the world gate. This is the survivability lever, and it needs no new mechanics.
2. **Worn by make** (OR-8362): an armour's `wornBy`. Then Elven Chain Mail and the Armor of the Arcane become a
   mage's real choices.
3. **The four sets in the catalogue** (OR-8363): each piece with its "today" effects and its `unsupported` said, a
   `set` named, and the sets drawn in the Keeper's Book; uniques authored.
4. **A power a day, a save against a kind, set bonuses** (OR-8364), each proved by one piece.
5. **The Heirlooms gift and generated items by make** (OR-8365), with the Pouch of Marvels as its showcase.
