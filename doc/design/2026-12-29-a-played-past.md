# A past that was played

29 December 2026. For OR-13581, under DR-580; decided as DR-585. The fault: "Alarion sold you a map of a barrow" is said,
and no sale, day or witness stands behind it. Nobody else can know of it, and she cannot act on it.

## What is kept of an act

An act that is kept is a **fact**, as anything that can be known is. What the engine can do with a fact it can then do
with an act: it is known, told, asked after, noised abroad and gone stale by rules that already stand. Three new relations
say what a fact of this kind is, and one that exists says who saw it (data/rules/bonds.kyr):

| | |
|---|---|
| who | `doneBy(fact, group)`, one row for each who did it together |
| to whom | `doneTo(fact, group)`, none where it was done to nobody |
| what | the fact's own words: "Alarion sold you a map of a barrow that turned out to be real" |
| when | `doneAgo(fact)`, in days before the life began |
| who saw | `witnessed(group, fact)`, which discovery.kyr has already |

`remembers(person, fact)` holds of whoever did it, had it done to them or saw it. The words are written once, in the
fact. Nobody's speech has a copy: a line says the fact (`{old_act}`), so it cannot say what the record does not hold.
What an act leaves (a standing, a debt) is written in the relations that hold those now, `standingWith` and `inDebtTo`,
never read again out of the act. An act nobody saw has no witness, and is told by nobody but the two it lies between.

The thing dealt in gets a relation of its own (`doneWith`) when goods first pass in the season, not before: nothing
would read it today.

## How a season is played, cheaply

The kinds of act are one table: who may do it, what it needs of the record, what it leaves there, and its words (lent,
paid back, bought from, quarrelled with, helped, went down). The table has two readers. The season's player goes through
ninety days of it as the town is drawn, keyed by the world, the town and the day. The writer makes the same rows into
the rules the village goes on by. That is how the past is lived by the rules of the present without the engine playing
it.

- **The engine does not play it.** An hour's wait takes 24 ms in a fragment of twenty people. A season in steps of four
  hours is 540 of those: thirteen seconds, against three for the whole of a new life today.
- **Most of it is forgotten.** A season comes to some five hundred acts. What is kept is what still tells: a debt unpaid,
  a quarrel not made up, a descent, and the last act between any two people; twenty-four at most in a village. The rest
  is in the standings it left.
- **It is drawn once,** with the country, and never on a visit.

What it costs, measured on this machine under load, twenty people in a fragment:

| | |
|---|---|
| Ninety days drawn, about 520 acts | 1.6 to 2.5 ms |
| A start of 114 ms, with 24 acts kept | no slower that could be measured (110 ms) |
| The same with 100 kept | about 12 ms more |
| A turn of 24 ms, with 24 or 100 kept | the same |

A new life takes about 3 s against a target of 1 s, so there is nothing to spare. The season is held to 10 ms of it, and
the cap of twenty-four is what holds it there.

## How speech reads it

- **Those it lies between** say the fact, to each other's face and to the company.
- **Whoever saw it** says it once, unasked, in their own talk with whoever it is about: "'Alarion sold you a map of a
  barrow that turned out to be real,' says Samwise. 'I was there.'"
- **The hero's page** has it under their bonds, with when: "Alarion: acquainted. Sold you a map …, four years ago."
- **Of others,** a person asked about somebody tells the last act they remember of them. A line written by hand that
  tells of a neighbour's deed gives way to that, one by one, and the count of OR-13583 falls by each.

## The first slice

The old acquaintance (src/world/old-ties.ts), one act for each life:

- Each background's line becomes an act that was done once and is over. "Buys skins from you" is a habit nobody keeps
  up, and becomes a winter's trade.
- It is written as a fact with who, whom and when, two to six years back, drawn by the life's key. It leaves its doer
  acquainted with the hero.
- Somebody else of the town saw it, drawn too, unless it was done where nobody was. A night neither of them talks about has
  no witness.
- The acquaintance, the witness and the hero's page all read the one fact.

`said-held.you` was 42, and 32 of them were these lines. It is 10.

## What it gives up

The first slice asserts its act; it does not play it. It proves the record and its three readers, on which the season
stands (OR-13581), and then what a companion says of themselves (OR-13601). A season drawn by a table is also coarser
than the engine's own turns: nobody walks anywhere in it, and an act has a day and no hour. I would take that back only if a turn became a
hundred times cheaper.

## Where to go on from

The first slice is built (OR-13600). For the season, in this order:

1. The table of the kinds of act, with three rows only: lent, paid back, quarrelled.
2. Its player, beside src/world/old-ties.ts, called as the first town is drawn. Its acts are written into the town's own
   module: a module of a life can assert of the town's people, and not set a measure of theirs.
3. One line of the village's talk that says a kept act, in place of one written by hand. `bun scripts/census/said-held.ts
   --list` names those that nothing holds.
4. The same three rows written as rules, so that a debt can be paid in play.
