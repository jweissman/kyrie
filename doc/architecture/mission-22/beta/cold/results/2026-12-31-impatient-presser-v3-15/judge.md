# FAILED RUN

Counts.json is not written (OR-8134), so there are no counts to read beside this verdict. The session was short of three expeditions: about 68 presses, one descent. The report's marks are the player's own and are not used here.

## Failures of the basic elements

1. **"Something else…" rows, on many pages.**
   - Press: the talk screen after Arannis (T16–T22) offers `talk:more | Something else…`. It appears on the shop, the tavern and the talk pages through the whole log, for example at turns 17, 18 and 20.
   - Player saw: a "Something else…" row that only toggled the list.
   - Should have been: the page offers at most four intentions, with no "Something else…" or "More…" row. This is the economy failure.

2. **A control that did nothing, and a talk page with no way out.**
   - Presses: T16–T20, after "Ask Arannis who would come along" and the potion purchase. The player pressed `exit:region__s1_green`, which was refused with an error listing the shop rows. It pressed Escape, which did nothing. It pressed "Something else…" twice (`talk:more`), which only toggled the list.
   - Player saw: no row to leave. The only exit was "To the founder's vault", a trip it had not chosen.
   - Should have been: a Back or leave row on the talk page. The player had to take a trip it did not mean to take, which is a trap for a presser.

3. **Flee said nothing of what it did.**
   - Presses: T61–T62 (`ability:flee`, then `ability:flee` again). Both returned the same screen. Only after Second Wind (T63) did the third try work (T64).
   - Player saw: no sign whether the flight had failed, was refused, or had changed anything.
   - Should have been: a line saying the flight failed and why, such as "the spiders are on you". Silence is a control that said nothing of what it did. The player could not tell it from a dead button.

4. **An act that misreports itself.**
   - Presses: T43–T47, `ability:melee` ("Strike with the dagger"). It came out as "The Bride's Due", for 4 damage, with "You take 1 slashing damage. Your armour is torn open."
   - Player saw: a different act from the one pressed, with a cost to the player that was never offered. This is close to an act that lies.
   - Should have been: a row that says what it will do, or a line saying why the strike became another act.

5. **A refused id between fight screens.**
   - Presses: T42, where `company_strike` was refused, and T47, where `ability:melee` became per-target rows.
   - Player saw: the same fight offering different controls from press to press, so a press the player meant was refused.
   - Should have been: the same fight offering the same rows, or a clear reason when the rows change.

6. **A consequence untold.**
   - Press: T5–T6, "Feed the owl of the bone-house a day's food". It threw away the player's only ration, and the row did not say so. "Hungry" appeared from T31 with no link back to the choice.
   - Also T24–T25, "Read it one off the floor: Osgyth of the mill". The voice said "We had all forgotten", and the player could not tell what it gained.
   - Should have been: the page says what was spent and what was gained.
