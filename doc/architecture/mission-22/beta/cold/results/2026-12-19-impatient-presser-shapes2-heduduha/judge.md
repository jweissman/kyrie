# Judge: s2-impatient-heduduha (reference-loop, version 2)

Cade, human ranger, world heduduha, opening oubliette, 70 moves. The terminal runner, headless: no pictures. log.md and report.md exist. counts.json is not written (OR-8134), so the counts below are my own.

The session is one expedition. It went out from the first town and down to the winze foot, and it stopped there in the dark with a companion down. There was no return home and no second expedition. The criteria that depend on those score 0, as the rubric says.

## Failures met
1. **A listed row that errors** (P63/P65, `fight:guard:region__s1_ud_waiting_person`). The player pressed "Guard at Aelar" and got "not offered in the fight … it is Cade's turn", though the row was in the list. The turn that did the pressing was never named, so it is a control that did nothing and said nothing of why. Caps trust and agency. In the log, the report's "T60" is this press.
2. **A gold lead that stopped without a word** (P23 to P66). On the stair (turn 23) the aims list goes empty and `[led]` vanishes, and it stays that way for 44 turns through three levels of the dungeon. The player was left to "attack the X". The first lead after that is at turn 67, "Up to the head of the winze". It does not mention the imps, who will be on the party in 10 minutes. Caps anchors.
3. **Pages with more than four rows.** Every fight page lists 11 to 16 rows: Cleave, Sweep, Taunt, Ensnare, Hunter's Mark, Guard at each of three people, and more (turns 8, 9, 29, 30). The scene pages list 10 to 17 (turns 5, 12, 19 to 22), and the opening pit lists 8 to 9. The folded "hidden routine rests" are a "More…" in effect. Caps economy.
4. **Prose told twice, or read twice.**
   - The same stock sentence opens each fight turn: "Wolf 1 and Wolf 2 circle Aelar Ilphelkiir, teeth bared, to come at once from both sides" (turns 29, 30, 32, 33, 34), and again for the bats (45, 46, 47, 48).
   - "A blasting charge means to use countdown" is garbled (turns 42, 43).
   - The second wolf fight begins at P31 with "Coming along the gallery toward you: the wolves", straight after the first wolf fight. It is the same fight twice.
   - Turn 18 says "Aled cuts the noose down and stays by his mill" and then "I'm coming. I want to see where they stop". The two lines contradict each other, and Aled is not in the company afterwards.
   - Turn 19 is a heap of unconnected rumour sentences (Garrick, wax, the market, the Siannodels, the crossing). Turn 18 also prints a stray "Wenna Hale makes the persuasion check (d20 18 …)" that nothing asked for.
   - Caps prose and economy.
5. **Acts whose consequence was unclear.**
   - P26/P41: the "Hold your hands to the candle" wonder ends "The candle has gone out, and the wick is cold." The player's candle was spent, and nothing said it would be.
   - P53: lighting Aelar's torch costs "1 ration" with no reason given.
   - P41: the player is told "In a few minutes the blasting charge will go off", then attacks it. Nothing says whether it was disarmed or still counts down.
   - Turn 67: the page says "pitch dark … Without a light you can see nothing", while the provisions line says "Aelar Ilphelkiir's torch, 20 minutes left", and Aelar is down. The two contradict each other.
   - Caps agency and trust. These are untold or garbled consequences, not a softlock or a lost state.
6. **The aim contradicts its row** (P5/P6). The need says "ask Aled Hale … to go with you", and the led row is "Cut Aled Hale loose". The player was confused (report, confusion 1).
7. **Turn order unnamed** (P8/P9). Aled acts, then the player gets a fresh turn, and nothing says which turn is whose. The fight rows are labelled "Let Cade fight this turn" and "Let Aled Hale fight this turn", but the player cannot tell who is up.

No softlock, no lost state and no wait the player remarked on. A fight with risk existed, since the bear dropped Aelar to 0 (P65). So there is no cap on danger or responsiveness, and no 50 cap.

## Scores (0 to 4)
| Criterion | Score | Why |
|---|---|---|
| beginning | 3 | P1 to P5 are a clear chain of led rows, with a dark pit, a match, a ruse and Kell. The pit page still shows 8 to 9 rows, and "beyond you" and "likely" labels are mixed. |
| agency | 1 | Capped by failure 1. Choices in the opening and the parley (P18, a payoff of +10 coin) were consequential. After the stair, play was "attack the X". |
| trust | 1 | Capped by failures 1 and 5. The row that errors, the "pitch dark" beside a torch with 20 minutes left, and the candle and ration consequences that went untold. |
| discovery | 2 | Aine, the stones, Aelar, the post-stone and the adit scorch marks are real finds. The dungeon is walked, not discovered, and no lead was followed. |
| continuation | 2 | The player would go back (6 of 10) to carry Aelar out. That is a want from the fall, not from a pull. |
| economy | 1 | Capped by failure 3, and the stock repeated lines add to it. |
| anchors | 1 | Capped by failure 2. Above ground the aims and `follow` were excellent (P19 to P24). |
| pleasure | 2 | Fast and playable, helped by `fight:auto`, but the report calls the middle "a skim". The opening and the bear fight were good. |
| return | 0 | Never came home and never went out again. |
| variety | 2 | The foes escalated: rats, wolves, a blasting charge, bats, rats, then a bear and a hollow-stalker. Every fight was the same "Attack the X" followed by auto presses. Only one dungeon and one expedition. |
| responsiveness | 2 | No wait was remarked on, and nothing in the log shows one. Timings are not in the log, so nothing remarkable. |
| danger | 3 | The bear and the stalker took Aelar from 12 to 0 (P60 to P65), and the dark and the imps are forewarned. The rats, wolves and bats were won without risk. The "warned" marks on rows were good. |
| prose | 1 | Capped by failure 4. The opening voices (Wenna, Kell, Morrow, Aelar's "Got 'em!") are good. The fight narration is a stock sentence repeated. |
| memory | 1 | Morrow and his men leave, the bell-rope stays cut, and the tally-board stays. The session never came home, so no deed was ever remembered back to the player. |

Sum: 3+1+1+2+2+1+1+2+0+2+2+3+1+1 = 22 of 56, which is 39.

## Caps
- Softlock, lost state or act that lies (cap 50): none met. The "pitch dark" beside a torch that still burns is a contradiction in the page, which I count under trust.
- Two or more different kinds of failure (cap 70): met, but the total is already below it, so it does not bind.

## Counts (my own; counts.json is not written, OR-8134)
- Presses: 70. Meaningful outcomes: about 27, which is 10 places first reached, 5 people met, 7 fights ended, and about 5 things gained or facts learned. That is about 2.6 presses per outcome.
- Fight-turn presses: about 30 of 70, and about 12 of them were `fight:auto`. So the dungeon is automated.
- Wasted presses: 1 error (P63) and 1 repeated talk (P27/P28, which was the hire, so it was not wasted). Two or three `fight:auto` presses did nothing the log shows. About 3.
- Outcomes untold or unclear: 4 (the candle, the ration, the charge, the pitch dark beside a lit torch).
- Lines repeated: the stock circling line about 8 times in 3 fights; "In 6 minutes / 10 minutes they will be on you" twice; the wolf-fight announcement twice.
- Pacing targets: the Atlas by screen 2 (the led row on the first page), met. A fight by 5: the first fight came at P9, a miss of 4 presses, but the opening is a ruse fight at P4. A confrontation by 10: Kell at P4, met. Exploration by 20: met.
- Agreement: the counts agree with the scores. The low trust and anchors scores sit beside 4 unclear outcomes and 44 turns with no led row. The high danger and beginning scores sit beside 7 fights and a clean opening.

## What would most raise this round
Keep the gold lead going below ground: the aim "take Aelar's torch down to the bear", then "get out before the imps", and one aim naming the dungeon's end. That would lift anchors, trust and agency together. Next, cut the fight pages to four rows plus the fold, so the fight page is one that economy can score above 1. Vary the fight prose by foe and by who is hit, so it is not one sentence per round. Fix the error on the listed guard row, and tell the player who is up. Finally, play the round on to the return, which is worth 4 criteria on its own (return, variety, memory and continuation).

TOTAL: 39 / 100
