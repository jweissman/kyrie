# Virtues in combat: what the closing experiment showed

The owner's brief of 29 December (asks/2026-12-29-virtues-experiment.md, in doc/architecture/mission-22/beta), tried in
the laboratory of 26 December. The rulings are DR-592; the rows are OR-13630 to OR-13636.

**In short.** It works, and was cheap. Five virtues, two to a character, change whom a warrior and a cleric strike,
whether they stand before a friend and when they mend. The three-way ring holds for both at level 9, has one even link
for each at level 5, and does not hold at level 1. But what a virtue makes one *choose* wins nothing by itself: that is
the thing to work on.

**What was made.** The virtues are data (`scripts/balance/virtues.json`): one, the same twice, and two together are one
form, a condition held through the fight and sometimes an act. A role names a virtue where nobody has chosen. Two general
forms were missing and were added: a *leaning* (`Condition.leans`), a weight on a kind of act by whom it is aimed at; and
the moment of *harm done with no blow* (`Hooks.onHarm`), so that a spell marks its foe as a sword does. No content of the
game uses either.

## One bearer in a company of three

A bearer, a cleric and a mage against the same three bearing nothing; 300 fights a cell, each side of the field half the
time, on seeds not used in settling the numbers. Figures are for levels 1 / 5 / 9. *More* is how much oftener the
bearer's side won than on the same seeds without the virtues, in points of a hundred, give or take 3 to 6. The last five
columns are the warrior's, a fight: rounds, harm he did, harm his company took, what he mended, and blows he took for
another.

| Bears | Warrior, more | Cleric, more | Rounds | Did | Took | Mended | Between |
|---|---|---|---|---|---|---|---|
| nothing (won) | 52 / 51 / 48 | 51 / 48 / 53 | 6 / 9 / 11 | 7 / 16 / 33 | 20 / 56 / 106 | 2 / 6 / 10 | 0.8 / 1.2 / 0.5 |
| Sword, Sword | +15 / +15 / +20 | +18 / +16 / +14 | 5 / 8 / 9 | **11 / 27 / 55** | 15 / 46 / 81 | 1 / 5 / 8 | 0.4 / 0.6 / 0.2 |
| Tree, Tree | +22 / +18 / +15 | +18 / +10 / +5 | 9 / 13 / 13 | 7 / 11 / 25 | 13 / 40 / 80 | 1 / 3 / 6 | **4.1 / 6.9 / 4.4** |
| Sun, Sun | +6 / +13 / +17 | +2 / +7 / +13 | 7 / 11 / 11 | 5 / 14 / 30 | 22 / 70 / 121 | **6 / 31 / 46** | 0.8 / 0.9 / 0.3 |
| Eye, Eye | +7 / +4 / +16 | +5 / +2 / +6 | 6 / 8 / 9 | 8 / 16 / 40 | 18 / 53 / 90 | 1 / 6 / 9 | 0.7 / 1.2 / 0.2 |
| Moon, Moon | +10 / +3 / +6 | +7 / +1 / −2 | 7 / 11 / 12 | 8 / 18 / 40 | 19 / 57 / 98 | 2 / 6 / 9 | 1.0 / 1.5 / 0.8 |
| Tree, Sun | +13 / +19 / +18 | +15 / +9 / +7 | 8 / 12 / 12 | 7 / 15 / 29 | 19 / 59 / 102 | 6 / 29 / 40 | 1.8 / 2.6 / 1.5 |
| Sword, Eye | +10 / +12 / +25 | +12 / +15 / +17 | 6 / 8 / 8 | 10 / 24 / 54 | 17 / 47 / 74 | 1 / 5 / 7 | 0.6 / 0.8 / 0.1 |
| Tree, Moon | +25 / +15 / +17 | +16 / +8 / +9 | 6 / 10 / 11 | 13 / 26 / 46 | 14 / 43 / 81 | 1 / 4 / 6 | 1.3 / 2.2 / 1.3 |

What they chose at level 5, in a hundred of their acts: strikes, stands between, mends, hinders.

| Bears | Warrior | Cleric | The warrior's aim |
|---|---|---|---|
| nothing | 71, 16, 10, 1 | 76, 0, 14, 3 | 33 at the foe's mender; 59 at the foe with least life left |
| Sword, Sword | 81, 9, 7, 1 | 80, 0, 12, 2 | 68 at the foe with least life left |
| Tree, Tree | 31, **65**, 3, 0 | 32, **61**, 4, 1 | |
| Sun, Sun | 49, 8, **41**, 1 | 45, 0, **49**, 2 | |
| Eye, Eye | 70, 17, 10, 1 | 80, 0, 13, 2 | **54** at the mender; the foe mends 6.7, from 11.4 |
| Tree, Sun | 48, 35, 16, 0 | 44, 33, 18, 2 | |
| Sword, Eye | 76, 12, 9, 1 | 82, 0, 10, 2 | 47 at the mender |
| Tree, Moon | 29, 26, 5, 40 | 46, 16, 4, 31 | |

## Three ways that answer one another

One against one, 600 fights a pair, give or take 4. **Burst** is Sword twice: a second act in the first round, and heavier
blows for three. **Reading** is Eye and Moon: a foe once struck is easier hurt and mends badly, and the bearer's own veil
rises in the fourth round. **Keeping** is Tree and Sun. No rule of one names another.

| Won in 100 | Warrior 1 / 5 / 9 | Cleric 1 / 5 / 9 |
|---|---|---|
| Burst over reading: the veil has not risen | 65 / **51** / 63 | 78 / 77 / 79 |
| Reading over keeping: the mending is spoiled | **51** / 73 / 69 | **35** / **51** / 64 |
| Keeping over burst: the burst is spent | **47** / 91 / 75 | **42** / 56 / 60 |

Bold is even, or against what was meant. At level 1 a cleric's fight is over in 2 to 5 rounds, before anything has had time.
The counter shows in the fight itself: at level 5 a keeping warrior mends 82 against the burst and 23 against a reader. The
numbers in the data were moved about nine times to get here, on other seeds. In that settling the ring failed for mages and
was weak for thieves, and neither was read again.

## What did not work

- **The choosing wins nothing by itself.** With the leanings taken away and all else left (a warrior at level 5), Tree
  twice takes 2.2 blows for another and not 6.9, and wins as often. Over the eight pairings, leaning won from none to 5
  points *fewer*. The weight is fixed, and blind to whether the act is worth it (OR-13635).
- **Moon twice is no specialist.** For a cleric at 5 and 9 it cannot be told from nothing. It hinders blows and not
  spells, and its veil comes late. **Eye twice** moves the aim, and wins much more only for a warrior at 9.
- **A foe's mending cannot be broken in on.** Reactions are asked for only where an act falls on the other side. This is
  the smallest thing still missing (OR-13634).
- **Found on the way:** a blow at someone whose guard was invisible broke the fight off with an error. Mended (OR-13633).

## For gamma

1. **Go on with it.** Make a virtue a trait that grants acts and leans its holder, in one of two places (OR-13636).
2. **First make leanings pay** (OR-13635): weigh the harm that is meant against what one's own blow would take. Until then
   a virtue's choosing is colour, and a player could rightly say it fights no better.
3. **Keep Sword, Tree and Sun.** Give Eye an act of its own. Begin Moon again as the breaking of something in progress,
   once OR-13634 is done.
4. **Let the ring begin at about level 3,** or give the slow ways something in the first round. No bonus to save it
   (OR-13632).
5. **Then the other callings and all nine levels** (OR-11941, OR-11943), and only then five colours.

Read it again with `bun scripts/balance/virtue-company.ts --read=bearers|ring|own|deaf --levels=5 --of=warrior --fights=300
--from=100000`. Undo it by deleting `virtues.json`, `virtues.ts`, `virtue-company.ts` and their spec; the two general forms
then stand unused.
