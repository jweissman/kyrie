# Ten fights of a first evening, watched press by press

OR-14114, under DR-684. The owner, 31 December: "normal combat really needs a rethink"; "The normal condition of combat
should be forward progression". This page describes the questions that today's fight puts to a player and the things it
shows, before anything is built. Its first part was written and committed before the ten were run.

## The watching, settled beforehand

A trial came first, on 1 January: twelve fights of four lives, each met by the four players below. It showed that all of
this can be counted, and its figures are kept apart from the ten's. The expectations it left are written at the end of this part,
so that the ten can say otherwise.

**The fights.** Lives made as the site makes one and led by the page alone for 70 moves, on the seeds `evening-1` to
`evening-5`, as a warrior, a mage, a thief, a cleric and a ranger. In that order, and in the order they are met: each
fight whose foes are of a kind not taken yet, three of a life at the most, until there are ten. None is left out for how
it goes; one that cannot be played is said so, and the next is taken.

**The players.** Each begins from the same saved page, and presses the rows that the page draws at 1280 by 800, in the dress
it opens in.

| Player | What they press |
|---|---|
| quick | the lit row, every time |
| careful | a row that turns a blow aside; else each thing they have, once; else the lit row |
| orders | an order to the company to strike, wherever there is one; else the lit row |
| leaves | "Fight on", wherever it is offered; else the lit row |

**Counted**, of each fight and each player:

1. Presses to the fight's end, and presses until the first blow of either side.
2. Seconds from each press until the page is at rest, and how many of them nothing on it changed (any stretch over a
   quarter of a second).
3. The outcome: won, fled or fallen; health lost; rounds. A fight *comes out alike* where all four end it in the
   same way and their losses lie within a fifth of the company's health.
4. Of each turn, whether any act would have come to something else. Each act offered is tried from the same moment over
   the same eight rolls and played on (`scripts/fight-asks.ts`): a turn is alive, asking, the plain blow's, or idle. One
   fight a player is no test of a choice, since the dice part them too; this is the test.
5. Of each blow, the showing of it: whether it had a line of words; whether anything was drawn of it (the struck one turned
   light, a number, a bar); and how many other blows came in the same change of the page, within 60 thousandths of a
   second.
6. Words added, and how long they take to read at four a second, beside how long the page took.
7. Whether the fight is won by the same press from first to last: of the quick player's presses after the one that begins
   it, how many are the same row, whatever is written beside it.
8. The one moment that whoever watched would tell a friend of, or "none". It is chosen by reading all four players'
   pages through: a thing that could not be known a press before, and that would be told by what happened and not by a
   number. This one is a judgement, and is marked so.

**Expected** after the trial, and the finding that would show each wrong:

| Expected | Wrong if |
|---|---|
| most fights come out alike, whoever plays | four of the ten or more do not |
| most turns are idle | under two thirds are |
| no act but the first press of a fight is needed to win it | the quick player falls or flees in any |
| most blows are words alone, several at once | over half have something drawn of them |
| the wait is reading, and not the machine | the page is still for longer than its words take to read |

## Findings

**All ten have this in common:**

1. All ten are won by taking the lit row from first to last. Nobody who did that fell, fled, or lost more than 2 health.
2. Nothing that the player chose mattered: on none of 77 turns did another act change how the fight ended.
3. Pressing more bought nothing. The careful player pressed most, 67 times to 35, and lost most, 12 health to 4.
4. The blow that decides is mostly a friend's or a foe's, and it is read in a block of lines, after all of it is over.
5. The wait is the reading: 115 seconds of the page's for 40 fights played, and some 44 minutes of words.

Two are won by one press with no fight shown (the little dragons, the cruel yrthak). Two more are won by the same
press from first to last once they are begun: the badger by "Strike", once, and the spider by "Shoot", twice. The
centipede is "Strike" in five presses of six. In the other five, the lit row is "Company, strike" and then the
player's own blow.

### The ten

Presses are in the order quick, careful, orders, leaves. Health lost is the company's. Seconds and words are the quick
player's.

| Fight | Presses | Lost | Rounds | Seconds, still | Words | Alike | The moment (a judgement) |
|---|---|---|---|---|---|---|---|
| warrior: two skeletal hounds | 4, 5, 5, 4 | 0 of 29 | 1 | 3.6, 1.3 | 323 | yes | a hound rose at Petronel's throat; she cut it down first, and the same swing tore open the other |
| mage: great rat | 4, 5, 5, 4 | 0 of 12 | 1 | 2.0, 0.7 | 210 | yes | none |
| mage: great centipede | 8, 16, 14, 4 | 2, 3, 2, 2 of 12 | 4 | 6.9, 3.2 | 460 | yes | it drew back to strike, venom at its fangs, and a blow of her staff stunned it |
| mage: four stoats | 5, 6, 5, 4 | 2 of 17 | 2 | 3.1, 1.7 | 366 | yes | Avelina scalded one, and the others lost heart and ran |
| cleric: badger | 3, 8, 4, 3 | 0 of 20 | 1 (careful 2) | 1.8, 0.6 | 133 | yes | none |
| cleric: little dragons | 2, 2, 2, 2 | 0 of 32 | not shown | 1.4, 1.2 | 88 | yes | none |
| cleric: the cruel yrthak | 1, 1, 1, 1 | 0 of 28 | not shown | 0.7, 0.6 | 18 | yes | none |
| ranger: spider | 4, 6, 6, 4 | 0 of 17 | 1 | 2.1, 0.8 | 198 | yes | Aldous missed twice; Giles's mote killed it as it crouched to spring at him |
| ranger: two fire beetles | 6, 11, 7, 4 | 0 of 17 | 2 (careful 3) | 4.0, 0.7 | 339 | yes | Giles's mote froze one of them stiff |
| ranger: four bats, a centipede | 6, 7, 6, 5 | 0, 7, 0, 0 of 17 | 2 | 2.3, 0.8 | 297 | no | all five turned on Giles; two fell, and the rest lost heart and fled |

Six of the ten have a moment, and in one of the six it is the player's own act. Each was told in the same lines, at
the same pace, as the blows that missed. A seventh fight, the rat's, was told at as great a length as the spider's.

### The players

| Player | Presses | Health lost | Seconds, still | Blows told | New words | Read at four a second |
|---|---|---|---|---|---|---|
| quick | 43 | 4 | 27.9, 11.5 | 38 | 2,432 | 10 minutes |
| careful | 67 | 12 | 32.3, 10.7 | 48 | 3,145 | 13 minutes |
| orders | 55 | 4 | 28.6, 10.7 | 38 | 2,725 | 11 minutes |
| leaves | 35 | 4 | 26.3, 11.3 | 38 | 2,235 | 9 minutes |

New words are all that the page had not shown a press before, its rows and the lines of its hand among them. Nobody
reads them all, so the minutes are the most it could take.

### What was expected

| Expected | Found | |
|---|---|---|
| most fights come out alike | nine of ten | held |
| most turns are idle | 77 of 77 | held |
| no act but the first press is needed to win | the quick player won all ten | held |
| most blows are words alone, several at once | 58 numbers drawn for 162 blows; 106 of the 162 came in one press with others | held |
| the wait is reading | still 44 seconds, of 115 shown; words for 44 minutes at the most | held |

The turns were read over two playings of each fight, with eight rolls for each act. That reading sees an act that
changes the end on more than half of its rolls, and nothing finer. The bats show what it passes over: the careful
player used Ensnare where the others shot, one bat more was left, and it took 7 of Giles's health. The page had said
that all five meant to strike him, and never said afterwards that the shot would have spared him.

### Where a question nearly was

- **The bats.** Five arrows point at one friend who could fall. Whom to save, and how, is a question; but the lit row
  answers it, and no row speaks of Giles.
- **The centipede.** "That could bring you down", and it is the player's turn. No row on the page is a defence, and a
  ward is three presses away.
- **The hound and the spider.** Each gathers itself before it strikes. The friend's turn comes first, and the danger
  is over inside the same block of lines that tells of it.

### What this points to

No more choices: these fights have too many already that come to nothing. The fight that goes on unless it is held
would show one blow at a time, slow at a moment such as the six above, and stop only where somebody could fall. What
it asks there should be about that one danger. A fight with no such moment should be over as soon as the yrthak's was,
but seen.

### A first cut of it

`lookbook/fight-goes-on.html`, of the bats and the centipede: the game's own fight page, played from a record that
`scripts/fight-goes-on.ts` writes with the game's own rules, tactics and dice. It is in no game (DR-234).

- It tells a turn at a time, each for the 0.9 seconds that active time already waits (DR-378). A turn in which somebody
  falls, or one of the company is struck hard, has twice as long. "Hold" stops it, and "Go on" lets it go.
- It stops on a turn of the player's when one of the company could fall before the next, and only if the acts of the
  hand differ in how often that one falls. Each act is tried over 48 throws of the dice from that moment. At most three
  answers are offered, a tenth or more apart, and each says its chance.
- In this throw it stops twice, both times for Giles, who has 3 health left. At the second, standing between him and
  the bats saves him in all 48; ensnaring a bat loses him in one of three. Played on, he falls after some of the
  answers and not after others.

**The reading above had asked another question.** It asks whether the fight is won, and on that all 77 turns are idle.
Whether a friend falls is changed by what the player does, on a few turns. The bats were also read at first without
their centipede, which is why there were 75 turns; with it, the reading is the same.

**How seldom it would stop.** Of 30 throws of the four bats alone, two stopped. Of the first two throws with the
centipede, one did. The throw on the page was chosen because its answers end differently, and is not a usual one.

**What would show it to be worse than today's fight**, written before anyone is measured on it:

- a reader cannot say afterwards who struck Giles down, or holds the fight more than once to keep up;
- the two questions, one straight after the other, are felt as one asked twice;
- the chance beside each answer is the whole of the choice, so that the lowest is pressed without a thought of Giles;
- a fight that never stops is felt as something that happened to somebody else.

**Left:** the rat, as the fight that never stops; the presses, seconds and words of both against the ten above; the
bears or the render, where a strong foe asks more. Nothing of it is in play.

### Seen beside

All but the 99 are mended since, in this order, as OR-14284, OR-14281 and OR-14282.

- "More spells…" in a fight opens two pages of spells that cannot be cast, some of them beyond the mage's level. From
  the second the one open row is "Back", which goes to the first, whose one open row goes to the second. Only Escape
  or the cross leaves them.
- A cleric's first row under "More…", facing a badger, is Comprehend Languages.
- "On the high ground 99" counts down the turns of something that outlasts every fight.
- At 390 the end of a telling lies below its box's edge in the two fights looked at (the centipede, the bats). The
  figures at 390 are otherwise the same.

### How far to trust it

- Ten fights of four lives; the thief met none in 70 moves, and the warrior only one. They are first fights, mostly
  easy: one of the ten was said to be hard. Nothing here is about a captain or a chief.
- The watcher was mended three times after the ten were chosen. It took embers on the page for a telling that went on;
  the careful player never opened "More…"; and then it pressed barred rows, and went round the two pages above. All
  ten were played again after the first two, and the centipede after the last. Every figure here is from those last
  playings.
- In the playing that went round those pages, Clarice fell to the centipede while the mage lit lights. So a fight can
  be made worse; it takes spending turns on nothing.
- The careful player uses each thing once, wise or not (it heals the unhurt). It stands for trying everything, not for
  playing well. The reading of the turns is the one that asks what playing well is worth.

### The trial, kept apart

Twelve fights of four other lives, played before the plan was written; the careful player did not yet open "More…".
Ten of the twelve came out alike. Two did not: a grey render (5 of 24 lost by the careful player, 10 by the others)
and two majestic bears (0 or 10 of 26). Of the turns of ten of them, 5 in 60 were alive and none asking. Of the
render's 8, 1 was alive; of the bears' 10, 2 were alive and 1 asking. So a strong foe does ask something, seldom.
