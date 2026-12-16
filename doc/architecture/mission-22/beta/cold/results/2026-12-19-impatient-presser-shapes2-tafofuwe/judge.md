# Judge: s2-impatient-tafofuwe (Hob, human ranger, oubliette opening), reference-loop v2

I read the log, the report, and every turn as the player saw it. I did not play, and there are no pictures (headless terminal runner). counts.json is not written (OR-8134), so I counted from the turns myself.

The session is one partial expedition: the opening (pit, cellar, yard), Fenrun, the shrine, then two rooms of the cisterns. About 57 game turns, 63 moves. Hob never came home from the deep, and no second expedition began.

## 1. Failures met

1. **P1 (turn back to the draught):** the act said it shielded the grate. The next two matches were snuffed by the draught anyway, and nothing ever said whether it helped. At P0 the match row read "beyond you", and at P1 "likely". An act whose consequence went untold. Caps agency and trust.
2. **P9–P11:** "Your fingers slip on the wet stone. You drop back into the straw, and the bar is looser for it." appeared three times, word for word. The same sentence told again and again. Caps prose and economy. The player called it "a stall".
3. **P24 (melee):** the player pressed "Melee Attack" on their own turn. The page then showed Aled Hale striking and missing, and nothing of Hob's blow. The engine named no actor except through a "Let X fight this turn" row. The player lost one or two turns working out whose turn it was (their confusion 3, failure 1). A control that said nothing of what it did. Caps trust and agency.
4. **P43 (gate-hall):** the promoted rows were 3, followed by about 30 more rows (casket words, pole prods, trap options, rests, talk rows). Fight pages (P49, P56) list about 25 rows, flat. Far over four rows. Caps economy.
5. **P43–P57:** the cisterns have `aims: []` throughout. The gold lead stopped at the stair (P38) without a word. The "Need: … needs trapwork" line never says where trapwork comes from. The player's own words: "the game stopped leading me". Caps anchors.
6. **P15:** the page threw out four unrelated quotes at once ("Six riders asleep in my barn…", "Forty years of the lord's share…", "Why not,' says Aled Hale…"). They are out of order, and the player has to read them twice. Caps prose.
7. **P31:** arriving at Bryce's house dumped five unconnected rumours (the goat, wax, Fenrun's roads, the Ashbys, the lock-up) in one paragraph. Three of them were never followed up. The lock-up one ("someone shut in… calling for water") offers a person in need, then is dropped. Caps economy and prose.
8. **P42:** K'nar's torch was put out on moving, and only the provisions line said so. No narration. Minor. The player was unsure whether to relight it.
9. **Wasted presses:** P6/P7 "Ask Wenna to go on" twice (a `focus:on` toggle, with a half-line result), P50 `fight:auto` rejected as "not offered", P8 "one try" failed, and P2/P4 two matches snuffed. Failed attempts are fair play, but the odds label said "likely" both times.
10. **Fights in the cisterns:** the rats (P46–50) and frogs (P53–57) dealt no damage, and Hob never acted. `fight:auto` four times each, 4 companions against rat 2/2 and frog 2/2. The Morrow fight did carry risk (Hob fell to 3/11), so the danger cap does not apply.

Failure kinds: an act with no said result, repeated sentence, a page far over four rows, a lead that stopped. That is four kinds, so the total is capped at 70. No softlock and no lie, so no 50 cap.

## 2. Scores

| Criterion | Score | Why |
|---|---|---|
| beginning | 3 | The pit, the match, Wenna's plan, Kell on the ladder, the climb is a tight chain (P6–P12) with a gilded lead at every step. Flaw: the draught/"three matches" aim text stayed stale (P2–P4), and P1 had no visible effect. |
| agency | 1 | Capped by failures 1 and 3. Fights ran by `fight:auto`; Hob's own melee at P24 became Aled's turn. Choices that did matter were the hires, the rest, and parley vs attack. |
| trust | 1 | Capped by 1 and 3. The odds labels held ("likely" twice failed, "even" then "likely" on the grate). The Hales' state kept straight: Aled stays at the mill, said at P30. |
| discovery | 2 | The casket's four words, the tripwire and the pipe are curious (P43). The player ran out of leads, and the garnet, amethyst and coins were the only finds (P44, P45, P52). |
| continuation | 2 | The player gave 6/10 and named reasons (the wire, the pipe, Avice's brother). The aim is empty, so nothing pulls them in. |
| economy | 1 | Capped by 4 and 7. About 35 rows at P43, 25 in fights, and the rumour dump at P31. |
| anchors | 1 | Capped by 5. The opening is excellently anchored (aims P6–P22, then "Go to Bryce's house", then the old stones). Inside the deep, nothing. |
| pleasure | 2 | The opening is the best of it (P6–P22, the bell-rope, Morrow yielding at P30). The cisterns were loot-and-auto-fight, and the player was "moderate". |
| return | 0 | The player never came home from the deep and never made a second expedition. The only return was P35's rest, before the expedition. Not reached. |
| variety | 1 | One expedition. The opening (a siege and a trial) and the cisterns differ, but the cisterns gave rats then frogs with the same auto-fight shape and the same rows. |
| responsiveness | 2 | The log records no timings and the player complained of no lag. The grate's four tries were felt as a stall (failure 2), but that is repetition, not latency. |
| danger | 2 | The Morrow fight was real (3/11, parley failed, P27) and the engine warned the player the fight was beyond them. The pit's matches ran down (three, two, one) with real tension. The cisterns fights took no damage. "lurks" and "one-way" tags forewarn the pipe. |
| prose | 1 | Capped by 2 and 6. Good voices in the opening (Wenna's whispers, Kell, Morrow's "I'll know your face, pit-rat"), spoilt by the triple repeat and the P15 dump. |
| memory | 2 | Morrow's threat, Aled staying by his mill, Wenna with the company, K'nar's torch time falling. Little to test, since the player never came back to any place. |

Sum: 21 / 56 = 37.5.

## 3. Counts (hand-made; counts.json is not written, OR-8134)

- Presses: 63 moves. Meaningful outcomes, by my count: places first reached 9, people met about 8, fights ended 4, things gained about 7 (light, rope, gear, bar, coin, two gems, coins), facts learned about 3. That is about 31 outcomes, so roughly 2 presses per outcome. The opening is dense and the cisterns are thin.
- Wasted presses: about 10 (P1's act with no told effect, two snuffed matches, three failed climbs, two `focus:on`, one rejected `fight:auto`, one failed one-try).
- Outcomes untold: 2 clear (P1 and P24), plus P42's torch.
- Lines repeated: the "fingers slip" line three times in a row, "The match flares blue, and the draught snuffs it" twice, and the unchanged 25-row fight list each turn.
- Pacing targets (owner, 2 December): a lead by screen 2 (met), a talk by 5 (Wenna at P5, met), a confrontation by 10 (Kell at P8, met), a fight by 5 (the rats at P16, missed), exploration by 20 (the cellar at P13, met). A point spent by 3 is not applicable (no creation page shown).
- Counts and scores agree. The trust and agency scores are low and the untold outcomes few, but each is a gap in the fight surface, not scattered silence. This is consistent.

## 4. Total

Raw 21 / 56 = 37.5, which rounds to 38. Caps: two or more kinds of failure cap at 70, and no softlock or lie applies. Neither cap binds. Criteria never reached (return) score 0 as the rubric asks.

## 5. What would most raise this round

The cisterns are where the round fell apart, and a lead and a fight would fix most of it. Give the player an aim the moment they reach the stair, drawn from what is plain: "find Avice's brother", or "pass the tripwire", with the trapwork named and where to get it. Shrink the gate-hall page and the fight page to four rows plus one visible "More…" that the engine hints as a list, never 30 flat. Then show, for each fight turn, which companion is acting, and what Hob's own pressed act did, so the engine never shows a "Melee Attack" that Aled performs. After that, dedupe the repeated failure line on the grate (a counter or a changing sentence) and trim the arrival paragraph at Bryce's house to the one thing the player will act on. A second expedition with a reason to come home would then be reachable.

TOTAL: 38 / 100.
