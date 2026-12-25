# A fight from a deck

A sketch of the owner's experiment of 24 December 2026
([the ask](../architecture/mission-22/beta/asks/2026-12-24-cards-realtime-combat.md), DR-402): time runs, you have your
own character and nobody else, and what you can do is the cards you hold. It is tried beside the fight there is. What
the two share is built first, and the fight there is gets it first.

## One core, two ways to choose

A fight is already a `Battle`: it takes an act, a doer and a target, and says what came of it. The page's rows are one
way to choose the act, the tactics that play companions and foes another. **A deck is a third.** A card names an act the
engine has (a blow, a guard, a spell, a thing used), so every spell and item is a card without being written again, and
a card adds only when it can be played and how long it takes. Whether a story is fought by rows or by cards is what the
story declares, as a part it includes or leaves out.

## What both need, in this order

| Part | Today | What it becomes | Row |
|---|---|---|---|
| A round is seen | a whole exchange drawn at once | blow by blow, in the order it fell | OR-11158 |
| Protections told apart | one pool, `tempHp`, for every one of them | the five below, each with its own look | OR-11181 |
| What a blow will do | the player learns by trying | on the row or the card, before it is chosen | OR-11182 |
| What a foe will do | declared, and told in a line | on the foe's own card, counting down | OR-11182 |

**Five protections,** in the order a blow meets them:

1. **Evasion:** the blow does not land (defence, a mirror image). In the deck's fight nothing misses by chance; a foe
   that cannot be reached by this kind of blow says so (in the air, without a body).
2. **Turning:** some of each blow is taken off it, and turning is never used up (resistance, reduction, immunity).
3. **A barrier:** a pool in front of you that everybody sees, put up by Defend, spent first and gone when your turn
   comes round.
4. **Temporary hit points:** a pool of your own, given by a spell or a draught, which lasts as long as its giver says;
   two do not add, the better holds (the SRD's rule).
5. **Absorption:** a pool against one kind of harm only (Protection from Energy), which ends when it is full.

## The deck's fight, at its smallest

- **Your deck** is mostly blows and guards, by your calling, with your known spells and what you carry as single cards.
  Four in hand. Drawing is always allowed and takes a beat, so there is never a moment with nothing to do.
- **Time** runs in beats. A card takes as many as it is slow, and a foe's next card stands face up over it with its
  beats running down. Holding a card stops the clock.
- **Defend** puts five on your barrier, more by level and shield.
- **A blow's harm** is on the card. Two readings are to be tried: the range, and the exact number, which the engine can
  give because each fighter's dice are keyed to the round. The range is the first; the exact number makes a puzzle of a
  fight, which may be better or may be worse.
- **An artifact** goes to a place of its own on the table and stays awake there, three at most. The arcana are the first
  to be tried (data/catalog/items/arcana.json).
- **Foes play cards too,** from the acts of their own stat block.

## What decides it

First without a page: the reference fights played by a simple hand on both sides, read for how long each lasts, how
often holding the best card was wrong, and how close the end was. If the choices do not matter there, no page is made.
Then one page, reached by a door the player can see (DR-234), played beside the ordinary fight against the same foes.

It is no part of beta's close. If it is kept, it is the first thing the third engine, Cosmopolite, could stand on: the
same table with arguments, companies or nations in the seats (OR-7955).
