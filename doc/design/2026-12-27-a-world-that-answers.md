# A world that answers: what the engine holds, and what never comes up

Study of 27 December, for OR-12573 to OR-12578. Counts are of drawn countries a1 and s0 at the world's start, unless said.

**In short.** The engine already keeps the onlookers of every attack, the last hand on a thing, a keeper's refusal and
three ways to mend it, a bed on the house, kinder prices, a skill lent for a day, and a standing that rises. Almost no
act leads to them. The occasion is missing more than the answer.

## What is held

| Held | File | How far it goes |
|---|---|---|
| Temperament | `data/rules/inhabitants.kyr:9`, `:130` outmatched, `:137` yields | Nine; about 38 of 315 people have one. The rest are `peaceable`. |
| Nature, voice | `src/world/town-natures.ts:13`, `data/rules/bonds.kyr:31` | The first town's three keepers in s0; nobody in a1. |
| Manner | `data/rules/core.kyr:235` | Seven; a world fact for two people in three. No rule reads it. |
| Trade, as a skill | `capable`, `data/rules/core.kyr:103` | About half the people. |
| Standing | `bonds.kyr:33`, `:43` | Read for beds, food, lessons, worth. In drawn towns one rule lowers it (`bond.kyrt:109`). |
| Witnessing | `src/campaign/witnesses.ts:5`, `conflict.kyr:12` | Every attack, by everybody present. **Only a test fixture reads it.** |
| Rumour | `discovery.kyr:62` | Deeds reach the two nearest towns a day later. |
| Breaking, opening | `passages.kyr:165` changedBy, `:178` | The last hand on it. **Forced and unlocked are the same to the world.** |
| Lighting, mending | `passages.kyr:178`, `:202` | A new state and its author; nobody by looks up. |
| Taking | `belongings.kyr:88` | The owner says "That is mine" and is hostile, whoever they are. Five or six things in a country have an owner. |
| Refusal, amends | `roles.kyr:168-193`, `services.kyr` | Pay, carry water, show a fault in the house. Used once in a company's life, for its coat. |
| Arrivals | `src/campaign/arrivals.ts`, `comers.ts` | A comer with a question speaks first. No messenger exists. |
| A band's belonging | `serves`; `great_barrow.kyrt:55` | One household in drawn country. A robbers' captain serves nobody. |
| An institution that acts | `deep/rivals.kyrt:10` | A head, a seat, stages by days. Its band is never met. |
| The company's house | `houses.kyr`, `town/room.kyrt:57` | A loft for 15 coin in the reference town. `data/imbar/house.kyr` is the House of Doors, not a safe-house. |
| The college at Dun Ri | `dun-rierdan.kyr:34`, `house.kyr:17` | An identity with a seat. Nobody of it stands anywhere. |

One forced door is answered today, by hand, for one merchant: the corn-store hasp (`town/undertown.kyrt:40-60`,
`:481-500`), noticed later, docked two coin, or mended.

**The occasion.** Over a day in a1, s0, s1 and s4, 19 to 27 shut things in each country can be forced, and 7 to 9 ever
have somebody beside them: all in the adventures or underground, none in a town. s0's first town has nothing to force at
all. a1's has three locks (corn-store, crypt, adit) and nobody ever beside them; but 11 to 22 people are within a
minute's walk of the corn-store at any hour, and 6 to 17 of the crypt. The page already says of a hasp wrenched out that
it "makes a noise anyone near will hear". Nobody hears it. That is the cheapest occasion there is.

## The six rows

**OR-12574, an act before somebody.** *Smallest:* the rules mark a change that forced a thing, its onlookers and those
in earshot; one of them answers, chosen by ownership, the stronger side, manner and trade, through the refusal, the bed
and the lent skill above. *Missing:* the two marks, and about four rules. *Cost:* small. Built next.

**OR-12573, an idea of something it did.** *Smallest:* the mark above, kept, is the idea; a topic reads it back ("You
broke that lock"), and rumour carries it as it carries deeds. *Missing:* one topic and one rumour rule. *Cost:* small
once 12574 is in. Beside it is the cheapest win: read `witnessedAttack`, written already.

**OR-12575, disposition beside temperament.** *Smallest:* give everybody a manner as a fact (the page hashes one for the
third who have none), and natures to every town, not the first. *Missing:* a drawing step; no new concept. *Cost:* small
in code; it changes every drawn world, so traces move. No third word beside manner and nature.

**OR-12576, a band belonged to something.** *Smallest:* a drawn band `serves` the country's rival head; when it is
routed or felled, the rival's next stage is a party sent to the company's town, a day or more on. *Missing:* the tie
between the two, and an attack as a stage. *Cost:* medium. Survivors carry the word (`routed`); none, no word.

**OR-12577, the messenger.** *Smallest:* at fifth level, somebody of the college stands at the company's loft, or at its
inn if it owns none, and speaks first (Comers); accepting gives a road and a room there. *Missing:* the messenger, and
somebody at the far end. *Cost:* small for the visit; medium for a lectureship worth the walk, since the college is an
empty building outside one going-on. The visit without the far end would be a promise not kept.

**OR-12578, acts that could be offered and are not.** *Smallest:* a census over drawn rooms: for each thing and person,
the acts whose needs are met and which the page leaves out, and the things with no act at all. *Missing:* the script; a
refused act is grounded again already (`src/process/refusal-reasons.ts`). *Cost:* small, and it should come before more
acts are written.

## In what order

12574, then the reading of `witnessedAttack`; the census of 12578, and with it a few things in each town's rooms that
can be broken; then 12576. The messenger waits for a college with people in it.
