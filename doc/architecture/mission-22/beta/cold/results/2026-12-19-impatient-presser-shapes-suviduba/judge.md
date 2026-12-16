# Judge: shapes, suviduba, Aud (human warrior), impatient presser, c97fb7011

One session, 56 moves, a single expedition (the stones, the stair, the adit, the spring) and a mill errand. The player
never came home from the deep to buy or open anything, and never went out a second time. counts.json is not written
(OR-8134); I counted from the turns myself.

## Failures met

1. **T53-T56, at the shrine: "Something else…" (`focus:page:1`)** is a row on every priest page, and the pages carry
   four to five promoted rows (T53: 4 plus the Something else row; T46: 5 rows; T47: 3 plus rail). Caps economy.
2. **T14: "Let Aud fight this turn" (`fight:auto`) chose Guard on Harbek and did no attack.** The label promised a
   fight turn and gave a turn spent shielding the cleric. That is a control that lies about what it does. Caps trust and
   agency. The player marked it as a failure.
3. **T30-T31: the torch.** It guttered out after a fight with no warning. The screen said "1 torch, 3 candles to spare",
   but `light:region__party_1__torch` answered only `not offered`. The reason (the torch was only offered as
   Morgran's) is not said. A control that said nothing of why. Caps trust, agency.
4. **T48 and T49: the same sentence twice in a row** ("You and Aldred carry it down between you. A walrus calf eats all
   of it, and leans less on the wall."). T51 also tells the open sluice twice ("The gate comes up… the pond goes through
   it" then "The sluice-gate is up, and the pond pours through it into the race") and the clear race twice. Caps prose,
   economy.
5. **T51: the mill job finished with no coin, item or fact.** Only "will not forget what you did". The player's report
   names it. It is not quite an untold act (the world change was told), but nothing the player could carry away was
   told. Caps agency at 1 as an act whose consequence was thin; I hold it as a defect, not a lie.
6. **T7, T45: the aim changed under the player and then went empty.** The mill aim took the lead from the stones aim
   at T7 with no word why. At T45 the aim vanished with no stated goal (the player had to talk to two people to find
   one). The gold did not go round, but it stopped without a word at T45. Caps anchors at 1.
7. **T12 onward: "Need: Say the quieting words over it: needs lore"** stayed on screen through the fight and after.
   Not capped, but noise.
8. **T15-T16: about 40 spell rows on Harbek's turn** (hidden under R, not promoted). The player could not tell which
   to press. Not a cap, but a legibility failure.
9. **The robbers and the pedlar (T0)** were dropped and never mentioned again. Nothing was told of what skipping them
   cost. A thread the world left hanging; counted under memory.
10. **T40-T44: one press per leg** back out of the dungeon (five presses, nothing happens on them).
11. **No risk anywhere.** Aud stayed 14/14 through wolves, charge, bats and goblin chief; Harbek ended 7/9. Every fight
    was won without risk on every try. Caps danger.

Kinds met: lying control, a control saying nothing of why, over-four-rows, repeated lines, thin consequence,
riskless fights. That is two or more kinds, so the **70 cap applies** (it does not bind). No softlock or lost state
was seen, so the 50 cap does not apply.

## Scores (0 to 4)

The rubric lists version 2's eight criteria only by reference, so I score the fourteen by the names its table and
caps use.

| Criterion | Score | Why |
|---|---|---|
| clarity | 2 | The aim and gold made the next move plain (T0, T43-T51), but T14's Guard, the 40 spell rows (T15-16) and the vanished aim (T45) were put up with. The player's own 7/10. |
| agency | 1 | Capped: T14's `fight:auto`, T30's torch. T51 gave the player nothing to show for a finished job. |
| trust | 1 | Capped: T14 lies, T30 "not offered" with a torch to spare. No lost state seen. |
| economy | 1 | Capped: "Something else…" at T53-56, five-row pages (T46). Fights stayed at three promoted rows, which is right. |
| anchors | 1 | Capped: the aim swapped at T7 with no word, and went empty at T45 and again at T52-56. When it ran it was reliable (T0-1, T43-51). |
| pacing | 3 | A talk by T2, a fight by T13, coin by T18, the dungeon in a few presses. Targets were met. One-press-per-leg returning (T40-44) is a named flaw. |
| atmosphere | 2 | The mill chain (thrashing, salt fish, sluice, the wheel turns) is one real image. The rest was workmanlike. The dungeon showed little beyond coin and wolves. |
| wanting to go on | 2 | The player's own 5/10. The bell under the stones (T56) is a hook; the shrine asking for coin is not. |
| return | 0 | The player never came home from the deep to a changed town. The mill is not a return. Nothing was bought or opened by a second return. |
| variety | 1 | One dungeon, wolves then bats then a goblin chief, coin piles three times (T18, T22, T39) and a gate. The mill was a different shape. One expedition cannot show variety. |
| responsiveness | 2 | No wait remarked and none seen in the log. Nothing remarkable either. The browser was not played, so no stutter is visible. |
| danger | 1 | Capped: no fight was risky (Aud 14/14 all the way, T13-T39). The blasting charge's "in a few minutes" (T21) was a warning with no consequence ever shown. |
| prose | 1 | Capped by the doubled lines (T48-49, T51). The talk lines are voiced (Ebba's "Two days stopped", Barendd's "bell went under the stones"). Barendd's "Births and drownings" answer was a non-answer to "what the shrine is short of". |
| memory | 2 | "Aldred will not forget what you did" is the world's own word, and Barendd's "acquainted" bond appeared at T56. The robbers, the pedlar and Taklinn's "ask at the shrine" were dropped with no trace. |

Sum 21 of 56, so 37.5 per cent.

## Counts, by hand

- 56 moves for these outcomes: places first reached (taproom, stones, stair, adit mouth, adit, crossing, race head, mill,
  shrine) about 9; people met about 6 (Taklinn, traveller, Morgran, Ebba, Aldred, Barendd); fights ended 4; things
  gained 3 (coin piles, quartz, hirelings); facts learned about 5. About 27 outcomes for 56 presses, so roughly 2
  presses to an outcome.
- Wasted presses: T14 Guard, T30 torch, T40-44 leg-by-leg (5), the repeated feed (T48-49), the repeated sluice press
  (T50), the priest's repeat ask (T55) and the second `look` presses. About 12 of 56.
- Outcomes untold: the mill's reward, the aim's switch, the T21 charge (what waiting would have done). About 3.
- Lines repeated: three pairs (T48-49, T51's sluice and race, the repeated "Ask Barendd again" at T54-56).
- Pacing targets: Atlas by screen 2 (yes), a point spent by 3 (coin spent T5), a fight or talk by 5 (talk T2), a
  confrontation by 10 (T13 wolves at move 14: about 4 late), exploration by 20 (yes).

The counts and the scores agree: about 2 presses an outcome fits a 3 for pacing, and untold outcomes and wasted presses
fit the capped trust, agency and economy.

## What would most raise this round

The round was too short to test its own question, since the player never returned and never went out again, so return,
variety and danger sit near the floor on that alone. The cheapest raise is to make the controls tell the truth: have
`Let Aud fight this turn` attack when the aim is a fight (T14), say why a torch is not offered (T30), drop "Something
else…" from the priest's page (T53-56), and stop the game telling the same line twice (T48-51). Then give the mill job
a thing the player can carry out (a coin, a name, a way into the town; T51), say when the aim moves and why (T7, T45), and
give the wolves in the adit a real chance of hurting Aud (T13-T17), so that a fight won is a fight that might have been
lost. A second return to a town that has changed is what the rubric most wants and this round did not reach.

TOTAL: 38 / 100
