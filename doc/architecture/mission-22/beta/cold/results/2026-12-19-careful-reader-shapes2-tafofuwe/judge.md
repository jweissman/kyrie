# Judge: s2-careful-tafofuwe (world tafofuwe, human warrior Oswin, opening oubliette, 58497fb34)

Method: I read the log (two lines, covering T1–32 only), the report, agent.txt and every turn in show.py's output. counts.json is not written (OR-8134), so the counts below are mine, by hand. The player did not open played.txt. It stopped by choice after about 78 presses (84 lines in lines.txt). It reached one outing: the oubliette, the mill, Fenrun, the stones and the cistern gatehouse, down to Fulk Godsell. It never came home from the deep and never went out a second time. The criteria it never reached score 0.

I do not have the rubric's eight version-2 criteria by name, only the six added ones. I have labelled the first eight legibility, agency, trust, economy, anchors, conversation, combat and pull. Re-label them if the file differs. The scores do not depend on the names.

## 1. Failures met (by the table of caps)

**A control that did nothing, or said nothing of what it did (caps trust, agency)**
- P6 (turn 6): after Wenna's "Ask again…" / `focus:on` ("Ask Wenna Hale to go on"), the page showed only "Wenna Hale nods once, and works on until you speak." Its rows were "Take your leave" and "Ask again…". Turn 6 inspect repeated the same state. Turn 7 then said "Wenna has gone back to work before you have turned round." That is a dead end the player had to leave by guessing.
- T70: "Prod the enchanted object with the pole" (the "Look at…" row's label said "Look" and its action was "Prod"). The result was "Nothing gives, and nothing answers." It was the same row, and a second press was needed to set the thing off at T71.

**An act whose consequence went untold (caps agency, trust)**
- T24: "Lift the wheel-pit flags and dig" gave "a sack of black pennies, forty years of them". The purse stayed at 12, and no item or fact says where the sack is.
- T32: Aled says "Half is yours." The purse goes 12→42, and the page says only "You gain 30 coin" (the fight's reward). The half of the sack is never shown. This reads as an act that lies, though I have not confirmed it. It may only be untold.
- T35: "Pay Bryce 5 coin to teach Oswin to read the fen" says what was spent and the hour's walk. It does not say what Oswin now knows or can do.
- T45: the row "Say a heron, standing" appears before Oswin has seen the stones. It hands over an answer the character has no grounds for, against the grounds-for-a-question ruling. It was also wrong (the stones show a closed eye, T47).

**A page with more than four rows, or a More…/Something else… row (caps economy)**
- The promoted rows (P) are at most four, but every page carries a long reserve (R) list.
- T43, the market: 14 rows.
- T53, the gate-hall: about 35 rows (casket words, five trap options, wait variants, the pipe).
- Every fight turn lists about 28 rows (T55: Melee, Cleave, Sweep and Taunt for each of 5 rats, and more).
- T14: 12 rows with five "Collect your…" rows.

**A gold lead that went round or stopped without a word (caps anchors)**
- T14–15: the gilded lead is "Cut Aled Hale loose", with the say "Your aim's fight is beyond you alone: ask Aled Hale… to go with you". The aim line says gather gear and then drive off the rats. The lead and the need contradict each other, and the lead is the very act that frees Aled.
- T36–39: with Oswy Hart, no lead and no gold. The aim is still "old stones", which is not the page's business.
- T48–T75: `aims: []` and no lead anywhere in the gatehouse. That is about 28 presses of rats, frogs, a gate-hall of 35 rows, a trap and a wheel with nothing following. The player was reading "Need:" lines for direction, and "Need: …needs trapwork/lore" were the only signposts. The lead came back at T76 only because Fulk's aim began.

**The same sentence told twice, or prose that has to be read twice (caps prose, economy)**
- T19: "Rat 1 is beaten, and yields. It is beaten, and yields."
- T49: "Water runs out from under the sill, clear and very cold…" is followed by "The water standing in the channel… is clear and lifeless." This is the same fact told three ways in one block.
- T55: five near-identical lines "Rat N squares up to K'nar, to strike again and again", and again at T56. T63–65: "Frog 1, Frog 2, Frog 3 and Frog 4 close on K'nar together", three turns running.
- T16: one paragraph runs Aled's speech into the bell-rope, the forty years of the lord's share and "Why not," with no speaker change or cause, so it must be read twice.
- T33: the arrival page is a wall of six unrelated rumours in one paragraph, with the goat, the wax, the oldest house and the lock-up.
- T49 and T77: "Oswin lights your torch / your candle" (person confusion). T18/T30: Aled strikes "with the longsword" that Oswin gathered at T15. Whose is it?

**A fight won without risk on every try (caps danger)**
- Five fights: rats, Morrow, swift rats, frogs, fen frogs. In none did any of the player's four fall below a single hit. The party was at full health at every turn except K'nar's 4 at T75. Morrow (19 HP) never hurt anyone. Only two lines ("K'nar would fall only if every blow coming landed hard", T57, T64) hint at any risk.
- The oubliette puzzles carry real failure (two matches lost, two climbs failed), but the cost was minor, and Kell's ambush failed forward.

**A wait the player remarked on:** none. Nothing is timed in the log.

**A softlock or lost state:** none seen. The unrecorded sack silver (T24/T32) may be a lost state, so see above.

Different kinds of failure met: untold consequence, a control that did nothing, over-four rows, anchors, repeated prose, riskless fights. That is two or more kinds, so the **total is capped at 70**. Nothing binds here, because the score is lower.

## 2. Scores (0–4)

| # | Criterion | Score | Why |
|---|---|---|---|
| 1 | Legibility | 2 | The opening, aim lines and "Need:" tags let a careful reader follow. "Likely · one try" before a parley that ended in combat (T25), the heron offer (T45), and unclear whose sword (T18/T30) mislead. |
| 2 | Agency | 1 | Capped. Press-and-wait choices (match, grate climbs, the pole trap at T71) are real. The sack (T24), the half (T32) and Bryce's lesson (T35) leave consequences untold. |
| 3 | Trust | 1 | Capped by P6 (a dead page), T24 and T32. The "likely" parley at T25 is a minor lie of odds. |
| 4 | Economy | 1 | Capped. About 35 rows at T53, 28 at every fight press, and 14 at T43. The promoted four are good, but the reserve is a catalogue. |
| 5 | Anchors | 1 | Capped. Good through T1–T35 (the match, bank the fire, the grate, the bar). The T14 lead and need contradict each other, and there is no lead for T48–T75. |
| 6 | Conversation | 2 | Wenna's whispered instructions (T1, T4), Bryce's boots-before-face look (T34) and Kell's trick (T9) have voices. Oswy's three-press gag (T36–39) pays little, and T45 hands an answer before grounds. |
| 7 | Combat | 1 | Five short fights where nothing is risked, with 28 rows per turn of Cleave/Taunt/Sweep at every target. The player never needed any of it and used Melee or auto. |
| 8 | Pull | 3 | The dark-room opening (match, draught, straw) is the best thing in the session, and the player wanted more. A named flaw: the middle of the gatehouse has no direction. |
| 9 | Return | 0 | No return from the deep, no second outing. Nothing was bought or opened by coming home. |
| 10 | Variety | 1 | One outing: pit, mill, town, shrine, cistern. Rats then rats then frogs then frogs; coin then gems then coin. Variety within it is thin, and across expeditions it is unmeasured. |
| 11 | Responsiveness | 2 | No wait remarked and none timed. Nothing remarkable. |
| 12 | Danger | 1 | Capped. See above: nothing came near killing anyone. The torch gutters and the "unlooked" tags show fair forewarning, but nothing was ever lost to it. |
| 13 | Prose | 1 | Capped by T19 and the T49 triple. Good lines exist: the lifeless channel with no weed and no fly, "a mark cut over their dead", and Wenna's "Took you long enough." But a few are repeated or run together. |
| 14 | Memory | 1 | Fulk "falls in beside you" and Aled stays at his mill (told). But the sack never shows (T24), Oswy's "come back and tell me" and Emric's riddle were never revisited, and the world was not returned to, so nothing was tested. |

Sum: 18 of 56, which is **32**.

## 3. Counts (by hand, since counts.json is not written)

- Presses: about 84 lines in lines.txt, about 78 actual moves.
- Meaningful outcomes: 13 places first reached, 10 people met, 5 fights ended, about 10 things gained (rope, gear, bar, coin ×3, two gems, discs), and about 8 facts (pipe words, closed eye, Kell's plan, the toll). That is about 45 outcomes, so roughly 1.8 presses per outcome. That is lean, and the ratio is a good sign.
- Wasted presses: about 9. These are P6 and T7's dead talk, the `focus:on` at T1, T36–39's three Oswy lines with one joke, T59's `fight:auto` "not offered" (the player's own error) and T70's prod that did nothing.
- Outcomes untold: 3 (T24 sack, T32 half, T35 lesson), against the player's one remark (T24).
- Lines repeated: 6 clusters (T19, T49, T55–56 rats, T63–65 frogs, T74 frogs, T16's repeated hook).
- Pacing: a talk at press 1; the first Atlas lead at press 2; a confrontation (Kell) at 9; exploration by 14. All within the owner's targets. A point spent (a lesson, T35) came late, at about 35.

The counts and the scores agree in one place and disagree in another. They are lean, since presses per outcome are good and the pacing is on target, and they bear out the high pull. They disagree with the player's own scores (clarity 8, going on 7), which are too generous for a round with six kinds of failure, no return, and no risk. I would send those back, and I have scored below them.

## 4. What would most raise this round

The round had one outing and never came home, so five criteria sit at 0 or 1 for lack of play, and the first thing to change is that. In the game itself, the gatehouse is the weakest stretch: from T48 to T75 it has no lead, a 35-row hall, and rats and frogs that carry no risk. A lead from the stair down (the pipe words, the humming thing, Fulk) would have fixed anchors, and a fight where someone might fall would have fixed danger and combat together. Make the consequences of the sack and of Bryce's lesson tell themselves (what is in the purse, what Oswin can now read in the fen). Cut the fight page to the few rows that differ, and let fight lines collapse into "the rats close on K'nar" once, not five times. Hold the heron offer until the stones have been seen. Then a second and third outing would show whether return and memory are real.

TOTAL: 32 / 100
