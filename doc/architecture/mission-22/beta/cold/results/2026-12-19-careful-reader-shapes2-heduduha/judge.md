# Judge: s2-careful-heduduha (reference loop, version 2)

World heduduha, human mage Ivo, opening oubliette, 61 moves (71 lines). The player reached one expedition: the pit and mill, the town, then the old workings as far as the winze head. It never came home from the deep and went out again, so the return criterion is barely reached. The player kept a log and a report. counts.json is not written (OR-8134), so the counts below are mine, from the turns.

## Failures met

1. **An act that lies (T13).** "Ivo uses Sleep on Rat 1. It falls asleep. Rat 2 falls asleep… It cannot act. Rat 2 cannot act." The same turn, both rats "dart at Ivo's ankles", and Ivo falls from 2/5 to 1/5. At T14 the next press, Shock Pulse "wakes" them and Ivo "falls… is beaten". The spell said one thing and the fight did another. This caps trust and the total at 50.
2. **State told wrongly (T23, T25).**
   - T23: after "The rats slide back into the race and are gone" (T19), the cellar still says "The race rats… are here."
   - T25: after "Aled cuts the noose down… and stays by his mill," the yard still says "Aled Hale… roped to his own wheel-shaft, is here."
   - This is a lost or false world state. It caps trust and memory.
3. **An act whose consequence went untold (T22).** "Lift the wheel-pit flags and dig" ends with "It takes both arms to lift." The purse stays at 12 and no row or line mentions the sack. It caps agency and trust.
4. **Time passing that said nothing (T28–T30).** "Wait an hour", "until dark" and "until first light" bring Ivo no healing, and he stays at 1/5. The waits cost a ration and made him Weary. Nothing warned of this and nothing explained it. Only "Rest six hours" at the shrine healed (T32), and the rows that offer it differ by place. This caps agency and trust. It is also the near-start of a hunger spiral: rations reach 0 at T33 with no warning in advance.
5. **The same sentence told three times in a row (T43, T44, T45).** "The wolves are watching you. In a few minutes they will be on you." comes on three consecutive presses. The wolves then did nothing while Ivo looted before them, so the threat was empty. It caps prose and economy.
6. **A control that vanished under pressure (T10).** The press "Talk to Aled Hale" opened a page with one row, "Take your leave", while the rats were closing in. "Cut Aled loose", which the gold lead pointed at, was not offered. It stands against agency and anchors. It is not a cap by itself, because the lead was met on the next page.
7. **A turn whose result was not intelligible (T52).** "In 8 minutes the blasting charge will go off", with a row "Attack a blasting charge". Nothing says what the row does, so the player left. Not a cap, but it hurts clarity.
8. **A touch that had a cost the row only half said (T45–T51).** "Hold your hands to the candle" carried the `warned` tag. It started the wolf fight, and the candle went out. The gain was told ("light itself seems a thing that cannot hurt you"), but no row or line says it lasts or what it is. The loss reads as a trap.

The pages never offered more than four action rows, and no "More…" row appeared. The long lists of reserve rows, such as the fight spell rows, are not capped here.

## Scores (0–4)

| Criterion | Score | Why |
|---|---|---|
| beginning | 3 | The first fifteen presses are the best stretch. Light solves a pitch-dark pit (P1), Wenna's voice leads, the ambush row is honestly "likely · one try" (P7), and Kell goes down. Named flaw: the Sleep lie (T13) comes in the opening's first fight. |
| agency | 1 | Capped by failures 3 and 4. T22 (the sack) and T28–30 (waiting that heals nothing) tell nothing of what they did. The parley with Morrow (T24–25) was real agency, but the cap holds. |
| trust | 1 | Capped by 1, 2, 3 and 4. T13, T23, T25, T22 and T28–30. |
| discovery | 3 | The humming stone's cut door (T35), the post-stone's "water remembers" (T38), the scuffed ground at the winze foot (T54), and Aine's tally-board with struck-through names (T27). Named flaw: Erevan's riddle (T33) asks for carvings the player had not seen and found only different marks. |
| continuation | 2 | The player wanted to go on, but stopped for no food and no plan, and nothing tells how to get food (the woundwort trade went unpursued). |
| economy | 1 | Capped by the sentence repeated thrice (failure 5). Also T10's one-row page, three wait presses spent for nothing, and looks spent on text that said the world was still as before (T23 "tells it you over again"). |
| anchors | 2 | The gold leads were mostly honest and kept the player oriented (T8–T9, T24–T27, T33). T10's frontier lead named a row the page did not offer, and from T37 to T51 the lead went quiet. |
| pleasure | 3 | The mill's ruse, the ambush, talking Morrow off the yard, Aelar's "Got 'em!" and Wenna's "As expected." are good. The fights with a party (T46–T59) play pleasantly. |
| return | 1 | The only return to town (T26–T33) came from the opening, not from a deep trip. The shrine rest was the one thing it opened. The player never came home from the deep and went out again, so no second return changed what it could do. |
| variety | 2 | A ruse, a rescue, a parley, a hire, then wolves, bats and rats. But the rats come back as a foe three times (T11, T19, T56), the first expedition is the whole round, and no second expedition could differ. |
| responsiveness | 2 | No wait was remarked (headless run). Nothing remarkable either way. |
| danger | 2 | Real and forewarned at the start: "That could bring Ivo down" (T12, T13), and Ivo was beaten by two rats (T14). But the beating followed the Sleep lie, so the player could not see it coming. The party's fights after that were won easily, and hunger came unwarned. No cap (one try lost). |
| prose | 1 | Capped by failure 5. The voices are distinct (Wenna, Morrow, Aelar) and the senses show (damp, the hum under the cheek), but the stale lines (T23, T25), the thrice-told warning, and "Hello! What can I do?" glued after Erevan's riddle (T33) break it. |
| memory | 1 | Capped by failure 2. The rats "are here" after they fled, and roped Aled "is here" after he was freed. The world did keep Aled at his mill (T25), the fallen gear (T9), and Kell's belt (T7). |

Sum: 3+1+1+3+2+1+2+3+1+2+2+2+1+1 = 25 of 56, which is 44.6 of 100.

## Counts, done by hand (counts.json not written)

- Presses: 71 lines, of which 4 are looks.
- Meaningful outcomes: about 17 (Kell taken, gear back, Aled freed, rats fight won, bell cut, Wenna freed, Morrow turned, work learned from Aine, shrine rest, stones reached, marks read, Aelar hired, coins, ingot and fluorite, wolves won, crossing coins, winze-head rats). That is about 4 presses per outcome, which is fine.
- Wasted presses: about 12. The three waits (T28–30) and their cost, the repeated Wenna ask (T23), four looks, `fight:auto` turns that did nothing visible, and the T10 "Take your leave".
- Outcomes untold: the sack (T22), the wait that healed nothing (T28–30), and what the blasting charge is (T52).
- Lines repeated: the wolf warning three times in a row (T43–45), the Wenna "tells it you over again" row that is meant, and the stale "are here" lines (T23, T25).
- Pacing: a fight or talk by press 5 (Wenna's talk at 2), and a confrontation by 7 (Kell). The first fight came at press 13. The Atlas, point and exploration targets I cannot read from the headless log.
- The counts agree with the scores: untold outcomes and stale text go with low trust, memory and prose.

## Caps applied

- Trust: capped at 1 (T13, T23, T25, T22, T28–30).
- Agency: capped at 1 (T22, T28–30).
- Prose and economy: capped at 1 (T43–45).
- Memory: at 1 (T23, T25).
- Total: capped at 50 for an act that lies (T13). Two or more different kinds of failure would cap at 70, which is above the raw score.
- The raw 44.6 stands under both caps.

## What would most raise this round

Make the world say what it did, then keep what it said. Mend the Sleep spell so the page and the fight agree (T13), and make the cellar and yard text follow the deeds the player did: rats gone, Aled free (T23, T25). Have the sack of pennies leave a trace in the purse or the rows, and say before the player waits that waiting does not heal and that "Rest six hours" is the way, or offer it everywhere that a rest is safe (T28–30). Fix the three-times warning at the wolves so a threat either lands or goes quiet. And play the other two expeditions: it was the first expedition's honest failures, not the setting, that held this round down.

TOTAL: 45 / 100
