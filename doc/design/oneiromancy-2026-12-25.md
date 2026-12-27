# Oneiromancy: the night's sleep as a clock, and Wish at the summit (25 December)

The owner, 23 December (OR-9691): "Explore Wish as a possible summit of oneiromancy, with an initial cantrip concerning
attention or consciousness, then dream-divination, shared dreams, dreamwalking, dream voyages and the eventual
navigation of possibility." And on 25 December: Wish as the capstone of an oneiromancy micro-tradition "with
dreamwalking and 'whims' -- tiny limited wishes -- as early capabilities". The family's ladder is kept as data in
[data/sources/families.json](../../data/sources/families.json) and read by `bun scripts/census/families.ts --family
oneiromancy`; this page gives the reasons.

## Dreams in this game

Sleep is already a rule here. A company grows weary eighteen hours after it last slept and fights the worse for it
(data/rules/needs.kyr). A bed at an inn and a camp are nights; six hours' rest and a healer's hour are not
(vocabulary.json, `recharge.nights`). An ability may say that only a night gives its uses back (`recharges: night`),
and before this family no ability in the catalog said so. In a fight, `asleep` takes a creature's turns until a blow
wakes it, and Sleep and Deep Slumber may be cast at a band before a fight begins. Two trades of dreams can be chosen at
creation, the oneiromancer and the dream conductor; they gave a life its scores and its purse and nothing of dreams.

## The law

**The night's sleep is the family's clock.** Two rules follow from it, and every rung keeps one or both:

1. **A power spent comes back with a night slept, and with no shorter rest.** The family's own spells take no slot.
   Each is cast once and is gone until its caster sleeps a night, so a dreamer of any calling can hold them. In the
   rules a spell without a slot is a cantrip, so the family's own first rungs are cantrips with one use a night; a
   levelled spell paid by the night is the fifth of the engine's lacks below.
2. **A dream is laid on one awake and comes in their next night's sleep.** Nothing happens at the casting. The effect
   arrives at the bed or the camp, and the day after is the day it serves.

The first rule runs on `recharges: night`. The second needs one seam: a condition's effects at its bearer's night
(`onSleep`), beside the moments a condition already has (attacked, expired, the fight beginning).

## Wishes: one mechanism at rising reach

The SRD's Wish duplicates any spell of the eighth level or lower and Limited Wish any of the sixth. Read down the
ladder, a whim duplicates a cantrip. The three are one mechanism: **a wish casts a spell its caster need not have
learned**, of either tradition, at a reach that rises with the rung.

The engine can cast a named spell from inside another (`cast`) and can draw one of several effects (`random`). It
cannot let the caster choose among spells not known: a fight's rows are the abilities a fighter holds, and a page
holds four rows (DR-267). So the ladder divides at the choosing. **A whim is drawn; a wish is chosen.** The drawn
whim runs today. The choosing is the summit's gift and waits on an effect whose options the engine asks (DR-006).

A Limited Wish drawn at random among sixth-level spells would run today and is not written: a wish that cannot choose
is a whim, and the family has one.

The owner's last step, the navigation of possibility, has an exact meaning in this engine: every random draw is keyed
by a stable identity (DR-013). A Wish that turned one keyed draw again would be the dreamer walking to the night's
other outcome. That is noted here and not designed.

## The ladder

| Level | Rung | The owner's step | In play |
|---|---|---|---|
| 0 | Daze (the SRD's) | attention | written: a humanoid of four Hit Dice or fewer loses its next turn |
| 0 | **Whim** | whims | written: a cantrip never learned falls on a foe, drawn by the cast; one a night |
| 0 | **Telling Dream** | dream-divination | not written |
| 1 | Sleep (the SRD's) | sleep | written: four Hit Dice asleep, the least first; a blow wakes a sleeper |
| 2 | Daze Monster (the SRD's) | attention | not written; the rules carry it (Daze on any living mind of six Hit Dice) |
| 3 | Deep Slumber (the SRD's) | sleep | written: ten Hit Dice asleep |
| 5 | Nightmare | shared dreams | written as Orsino's waking terror in a fight; the SRD's is sent to a sleeper far off |
| 5 | Dream (the SRD's) | shared dreams | lacking: no spell carries a word to one who is not in the room |
| 6 | Dreamwalk | dreamwalking | lacking: no rule keeps the places a company has slept in |
| 7 | Limited Wish (the SRD's) | whims | lacking: the choosing |
| 8 | Dream Voyage | dream voyages | lacking: nothing moves a company during its night |
| 9 | Wish (the SRD's) | the navigation of possibility | lacking: the choosing |

The two in bold are the family's own and its first slice.

**Whim** (cantrip, Kyr's own). One of six cantrips falls on one foe, drawn by the cast: Ray of Frost, Flare, Gust,
Thorn Whip, Curse or Minor Drain, two arcane and four divine. A warrior who holds it dazzles or curses, which no
warrior's training gives. One a night.

**Telling Dream** (cantrip, Kyr's own). Laid on a companion who is awake, outside a fight, by the act that already
casts a ward or a cure on one of the company. In their next night's sleep the dream comes, and for the day after they
read motives, lies and fears as one trained in Insight does: the places that ask for Insight open to the company. It
is not Comprehend Languages under another name. That spell gives lore for the hour it is cast in; this one gives
insight for a day, and gives nothing unless a night is slept between the casting and the need. Its price is the plan
made the evening before.

## The way in

The family's own spells are **secret**: in no spellbook of their tradition, so no draw, creation pick, level's choice
or foe's preparation takes them. They are had from the family.

| Perk | Offered | Gives |
|---|---|---|
| Whims | second level, to a life whose trade is dreams (oneiromancer, dream conductor) | Whim |
| Dream Reading | third level, to one who holds Whims | Telling Dream |

A trade's perk and not a creation perk: a perk offered at creation enters every life's dealt perk and moves every
pinned world, and a family of two trades does not earn that. A teacher or a scroll of the family is the next way in.
The towns' teachers are drawn from fixed lists, and a new one moves every town; that is a landing of its own.

## The engine's lacks, in the order they unlock rungs

1. **A choice among spells not known** (Limited Wish, Wish): an effect whose options the engine asks, a level and then
   a spell, four rows a page. The summit waits on this alone.
2. **A word carried to one absent** (Dream, the SRD's Nightmare): a spell whose target is a person the caster knows
   and is not with, arriving at that person's night.
3. **The places a company has slept in, kept** (Dreamwalk): `lastSlept` keeps the hour and not the place. With the
   place kept, a dreamwalk is Plane Shift's travel to a bed the dreamer has known.
4. **An act during the night** (Dream Voyage): a night's resolution is recovery alone; a voyage is a journey whose
   time is the night's.

5. **A levelled spell paid by the night**: a spell of the first level or higher takes a slot of a caster's table and
   is prepared into one. The family's higher rungs need a spell that says its own uses, takes no slot and is not
   prepared, so that the dreamer who is no mage still climbs.

Daze Monster needs none of these and is the SRD lane's to land.

## Recalling an opponent

A report can give a company enough of a creature to dream it. At the inn, a drover’s scorched sheep bell brings a red
dragon to mind. A fight also leaves a memory. Win or lose, the first full rehearsal of each opponent gives the company
one dream XP. One, three and six distinct lessons bring the first three ranks of Oneiromancy. A rehearsal is fought as a
fight in the world is, on the same page and by the same orders (DR-482), where every foe’s intention is already shown:
the ranks no longer reveal any. Bodies, kit, the waking clock and ordinary experience stay as they stood when the
company gathered, won, lost or fled.

A silvered glass stands in the far room of the first depth beneath the woods or the town. Lowmouth’s undercroft holds it where the workings end. The company has to meet its own doubles there and win before it can call
them back in rehearsal. With three dream XP, a return to the beaten glass lets one waking member learn Whims.
The player chooses the recipient. Whim follows its own limit of one cast between nights of sleep.
