# The SRD's conditions: one vocabulary, graded against the SRD (12 December)

The owner, 12 December (asks/2026-12-12-conditions-sonic.md): "I'm surprised we're able to model any of the SRD at all
without conditions."

## A correction

The lights design said the SRD's conditions were missing. That was wrong: it counted only the 62 written by hand in
data/catalog/conditions.json. Orsino's generated catalogue (data/catalog/orsino/conditions.json) holds 162 more, among
them blinded, confused, fear, stun, paralyzed, prone, deafened, insane, charmed, fatigue and entangled. Both catalogues
share one schema:
- modifiers, from a vocabulary of about forty (to-hit, AC, evasion, saves, attributes, no actions, random actions,
  concealment, immunities, damage each turn);
- hooks (woken by a blow), stacking, per-amount effects, a save;
- the words said when it begins and ends;
- a lifetime.

What is true is narrower, and more useful to know.

## What is actually wrong

1. **The SRD is not the measure.** Orsino's conditions are graded "faithful" (137) or "adapted" (25) against Orsino,
   not the SRD. Several differ from the SRD where it matters:
   - *prone* is no actions at all. The SRD gives −4 on melee attacks, +4 AC against ranged and −4 against melee, and
     standing up is a move action. This is likely why the SRD wolf came over without its trip (combat-1224): a trip
     would end a fighter's turns.
   - *paralyzed* is −5 Strength and Dexterity. The SRD makes the creature helpless: Strength and Dexterity 0, and a
     coup de grace possible.
   - *deafened* grants sonic resistance, +2 AC and −2 damage, none of them the SRD's. The SRD gives −4 initiative,
     a 20% chance to fail a spell with a verbal component, and no listening.
   - *fear* is one condition where the SRD has a ladder: shaken, frightened, panicked, cowering.
   - *blinded*'s −4 to hit stands in for the SRD's 50% miss chance, the lost Dexterity to AC and half speed.
   - *fatigue* and *entangled* use other numbers than the SRD's.
2. **Some of the SRD's are absent:** dazzled, dazed, fascinated, sickened, nauseated, staggered, exhausted, cowering,
   flat-footed, helpless, grappling and pinned.
3. **A fight is the only clock for most of them.** All 162 of Orsino's are `encounter`: they end with the fight. The
   hand-written ones may be `persistent` (poisoned, weary, fevered), and statuses carry a clock (`world-time`,
   `until-removed`), but a condition cannot say how it ends: "for a day" and "until a night's sleep" are in its prose,
   not its record. The SRD's durations are rounds, minutes, hours, until rest, or until cured.
4. **The modifier vocabulary lacks the SRD's mechanics:** a miss chance, Dexterity lost to AC, a limit on actions (one
   action a turn; a move action only), speed, spell failure, ending when threatened, and helplessness.

## The SRD's conditions, graded (the lead's reading; the census checks it mechanically)

| SRD condition | In the catalogue | Grade against the SRD |
|---|---|---|
| ability damaged | per-amount attributes (enfeebled, fevered) | adapted: the SRD's healing a point a day is missing |
| ability drained | `drains` (one condition) | adapted |
| blinded | blinded | divergent: no miss chance, no Dexterity lost, no half speed |
| blown away, checked, knocked down | none | absent (wind and size; low priority) |
| confused | confused (random actions) | adapted: the SRD's d% table to check |
| cowering | none | absent: the fear ladder's end |
| dazed | none | absent: no actions for a round, no AC penalty |
| dazzled | none | absent: −1 attacks, sight-based checks |
| dead, dying, disabled, stable | the engine's own fall | divergent: Orsino's *disabled* is no actions, the SRD's one action |
| deafened | deafened | divergent: sonic resistance, AC and damage, none of them the SRD's |
| energy drained | drained (hand-written) | adapted |
| entangled | entangled | divergent numbers |
| exhausted | none | absent: the fatigue ladder's end |
| fascinated | none | absent: no actions while unthreatened, ended by a threat |
| fatigued | fatigue | divergent numbers; the SRD's no running and no charging missing |
| flat-footed | none | absent: Dexterity lost to AC before acting |
| frightened, panicked, shaken | fear (one) | collapsed: the ladder missing |
| grappling, pinned | none (engulfed is near) | absent |
| helpless | none | absent: coup de grace |
| incorporeal | ghost touch only | absent as a condition |
| invisible | invisible, see invisible | adapted: the SRD's miss chance and +2 attack |
| nauseated | none | absent: a move action only |
| paralyzed | paralyzed | divergent: −5 not helpless |
| petrified | petrified | faithful enough |
| prone | prone | divergent: no actions |
| sickened | none | absent: −2 attacks, damage, saves and checks |
| staggered | none | absent: one action a turn |
| stunned | stun | adapted: the SRD's dropped grip and lost Dexterity missing |
| turned | none | absent: with turning undead (the Theurge) |
| unconscious | asleep, the fall | adapted |

## The design

**1. One measure: the SRD.** Each condition's record carries its SRD grade beside its Orsino source: faithful,
adapted (with the difference said), divergent or absent. A census reads it, like the spell manifest (E0–E3) and the
creature ledger on the srd-alignment branch, and joins their one ledger contract. SRD-accurate changes land without a
per-case ruling (AGENTS.md), so the divergent are mended to the SRD, each with its fight measured before and after.

**2. Ladders.** A condition of the same kind and worse escalates; recovery steps back down. This is the SRD's own rule
for fear, and it gives the family a shape a player learns once:

| Kind | Ladder |
|---|---|
| fear | shaken → frightened → panicked → cowering |
| sight | dazzled → blinded |
| sickness | sickened → nauseated |
| weariness | fatigued → exhausted (an hour's rest steps back to fatigued) |
| stunning | dazed → stunned |
| holding | entangled → grappling → pinned |

Two shakings make a frightening; a dazzling on the blinded does nothing. The lights family is written on these ladders:
*glaring lights* dazzles, *blinding lights* blinds, and *apocalyptic lights* climbs the sight ladder to its top.

**3. How a condition ends, declared.** Each record says when it ends: after rounds (the fight's clock), after minutes,
hours or days (the world's clock, which exists), at rest, when cured (by a named spell family or a remedy), when a
save made each round succeeds, or never until removed. The prose then says what the record says, never instead of it.
The world keeps a persistent condition (AGENTS.md: a present-tense consequence written to the world).

**4. The modifier vocabulary completed:** a miss chance; Dexterity lost to AC; actions limited (none, a move action
only, one action); speed; spell failure, by component; ended by a threat; helpless. Each new modifier is proved in a
fragment, with no world.

## Order

1. **The census** (OR-8344): every SRD condition graded against both catalogues, held as a ratchet (the absent and
   divergent only fall).
2. **The divergent mended** (OR-8345): prone, paralyzed, deafened, blinded, fatigue and entangled to the SRD, with the
   modifiers they need. Then the SRD wolf's trip is restored. Every fight moves, so the world gate is read before and
   after.
3. **The absent added, on ladders** (OR-8346): the fear, sight, sickness, weariness, stunning and holding ladders, then
   fascinated and helpless.
4. **Endings declared** (OR-8347): the lifetime replaced by a declared end; the persistent ones kept by the world.

The lights' first slice (OR-8334) waits on the sight ladder; the sonic caster's (doc/design/sonic-2026-12-12.md) on
deafened and dazed.
