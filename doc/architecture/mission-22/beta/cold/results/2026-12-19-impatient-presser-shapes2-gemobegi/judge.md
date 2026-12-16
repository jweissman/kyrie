# Judge: s2-impatient-gemobegi (reference loop, version 2)

Scope: one session of about 79 turns, human warrior Brand, opening oubliette. It covers one expedition (pit, mill, Sabin, barrow), one return (shrine, rest, Harbek's) and the start of a second push. The player stopped mid-fight at its move budget, so the third expedition was never reached. Counts.json is not written (OR-8134). I did not run my own row-count pass over out.jsonl, so the counts below are read from the log and report. I could not see the page art, and I did not read the two files named judge.txt and judge-prompt.md. The brief does not list version 2's eight criteria, so I scored eight that match the rubric's table (legibility, agency, trust, economy, anchors, pacing, company, wonder) beside the six named ones.

## Failures met

1. **T22: a control that said nothing of what it did.** `follow` printed a repeated turn number ("turn 22 inspect") and no outcome. The player could not tell whether following cost time. Caps trust and agency.
2. **T41–T42: a refusal with no reason.** The page said "you could fall back". The player's own flee then "tries to get away, and cannot", and no cause was given. An act whose consequence was left untold caps agency and trust.
3. **T44–T47: a row that points at nothing.** Every row said "Gytha is down, and nothing here mends them: carried to a healer, first." There was no carry row. The player had to guess that walking to the shrine would do it. Caps agency and trust.
4. **T57: Harbek's "Trade" showed only sell rows.** The player never found a buy list and gave up on buying gear. It is a control that did not deliver what its label promised, and it leaves "Brand buys gear" unplayable on the return. Caps trust, agency and return.
5. **T72–T73: "Call on them to yield" did nothing** ("not ready to give in") with one of three robbers down, and there was no sign of when it could work. The player met it twice. Caps agency.
6. **T15–T19 and T22: two aims at once.** After "Take the iron bar", the Wenna and bell aims ran together and "Following" jumped between them. The gold lead went back and forth between aims (anchors). It did not go round between places, but it was unstable.
7. **T36–T42: unclear turn order in the fight.** "Let X fight this turn" names whoever is acting, and the player often could not tell whose turn it was. The player fell back on `fight:auto`. This is prose and legibility friction, not a hard failure.
8. **T61: the zombies "Coming along the passage toward you" with no visible cause.** A consequence arrived without a cause, an untold-consequence fault of a lesser kind.
9. **T9–T14: Aled missed four times in a row.** A flat stretch, not a defect. T21: a failed "likely" parley, which is probably dice. I do not count either.
10. **Row count.** Turn 0 carries four lead rows and four wait rows (Wait a while, an hour, until dark, and watch). The log gives no other row counts. If those waits are drawn as rows, the page is over four. I could not verify this, and the player did not complain. I cap economy at 1 on the weight of the turn-0 evidence.

No softlock, lost state or lying act is shown, and no blank row. A fight was lost on the first try (Gytha down, Brand 5/14, forced flight), so the "fight won without risk on every try" cap does not apply. Kinds of failure: untold consequence, a control that said nothing, an unstable lead and an over-long page. That is two or more, so the total is capped at 70. The cap does not bind, because the raw total is lower.

## Scores (0–4)

| Criterion | Score | Why |
|---|---|---|
| Legibility | 2 | The lead rows were obvious ("took the first promising row", T0–T35), but the fight turn order (T36–T42), the missing carry row (T44–T47) and the sell-only shop (T57) all needed guessing. |
| Agency | 1 | Capped by failures 1, 2, 3 and 5. The good acts (T5 climb, T8 cut Aled loose, T16 lever Wenna) were real, but four controls left the player unsure what had happened. |
| Trust | 1 | Capped. T22's silent `follow`, T41's unexplained flee failure and T57's Trade page that offered nothing to buy. The "likely" label (T21) also cost some faith. |
| Economy | 1 | Capped by failure 10. Turn 0 shows eight rows, and the player used `fight:auto` to cope with fight pages. |
| Anchors | 2 | The oubliette leads were clean (T0–T5), but the aims doubled and jumped at T15–T19. I cap this at 2 because no lead went round between places, and the "Following:" lines helped (the player's own note). |
| Pacing | 3 | Out of the dark, then a fight by T9, a parley by T21 and the barrow by T35, all inside the owner's targets. The flat stretch at the shrine (T51–T58) took the shine off a fourth point. |
| Company | 3 | Aled and Wenna joined through earned acts (T8, T16), and Gytha was hired (T27–T30). Gytha's fall and the rescue loop (T44–T50) made the party matter. Wenna's flight at T43 pulled the group out, which is a good moment. The report notes the shrine talk was thin. |
| Wonder | 2 | The humming thing's clue and safe pass (T31) was a good, small discovery. The report calls the shrine thin ("Births and falls"). Nothing else stood out. |
| Return | 1 | The first return bought healing (a pallet, rest, rations and a coin), which was legible. The shop gave nothing back (failure 4), and the second return was never reached. |
| Variety | 2 | The pit, mill, stones and barrow gave different situations (trick, parley, climb, fight), and the zombies came differently the second time. Only one real expedition was played, so variety across expeditions is unproven. |
| Responsiveness | 2 | No wait was remarked on. The headless runner never shows a slow turn, and the player gave no timing. Mid-score for nothing to complain about and nothing to praise. |
| Danger | 3 | The first barrow fight was a loss with a named cause ("Your blows barely bite them... you could fall back"). The retry after healing was fair, and the zombies were trivial the second time, which suits a retry. The flee refusal (T41–T42) took a point off its forewarning. |
| Prose | 2 | The oubliette opening is vivid, with Wenna's whisper and the dark. The turn-0 narration folds four speeches into one block of text. The "after the same thing" lie "seen through" (T68) and "Morrow laughs" (T21) are thin. |
| Memory | 2 | The world kept Human 1 at 4/12 (T68) and the party's wounds across the shrine rest. Wenna and Aled stayed where they were left. Nothing was remarked on beyond that, and no deed was spoken of afterwards. |

Sum: 27 of 56, which is 48.2%.

## Counts (read by hand, since counts.json is not written)

- **Meaningful outcomes.** About 17 in 79 presses, roughly 4.6 presses each: out of the pit (T5), Aled (T8), the rats (T15), Wenna (T16), the toll-pit coin (T22), Sabin's job (T25), Gytha (T27), the humming thing (T31), the barrow robbers met (T36), the first loss (T43), Gytha healed (T50), the zombies killed (T66), Human 1 killed (T75), and a few facts learned.
- **Wasted presses.** About 15 to 18: the fight pages (T9–T14 repeated misses), T22's silent `follow`, the sell-only Trade (T57), the failed flee (T41), the failed lie (T68), and two "yield" calls (T72–T73).
- **Outcomes untold.** At least five: failures 1, 2, 3, 4 and 5.
- **Lines repeated.** The "carried to a healer, first" line ran across four turns (T44–T47). No other repeats are confirmed.
- **Pacing targets.** Light and a lead by screen 1, a fight by T9 (target 5, a little late), a confrontation by T21 (target 10, late), exploration inside 20 (met).
- **Against my scores.** The counts agree: many wasted presses and five untold outcomes sit beside trust and agency at 1.

## What would most raise this round

The round's one lift is to make each refusal and each dead control say why and what to do next. Four of the five untold outcomes were the page failing to name the cause or the next act: the silent `follow` (T22), the unexplained "cannot" flee (T41–T42), the "carried to a healer" line with no row (T44–T47) and "not ready to give in" (T72–T73). Give "carried to a healer" a visible carry row or a gold lead to the shrine, and tell the player in one clause why a flee or a yield failed. After that, give Harbek's a buy page, so the first return buys something. These are cheap, and together they lift trust, agency and return at once. The round would also gain if the session ran to three expeditions, since variety and return are the criteria this rubric exists to measure.

TOTAL: 48 / 100
