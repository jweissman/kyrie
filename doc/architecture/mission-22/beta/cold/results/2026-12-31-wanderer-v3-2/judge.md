# Judge: r6-1231-wanderer-b (reference loop, version 3)

counts.json is not written (OR-8134). Counted by hand from the turns: about 114 moves. The run did not reach three expeditions, but it is judged first on the basic elements.

## FAILED RUN

**1. A control that did nothing, and said nothing of what it did (T35, T36, T37).**
- The player pressed "Flee" (`ability:flee`) three times at the hall of six, with six mummies in the fight.
- Each time the page came back the same. The same title and the same rows were there. Flee was still the only leading row, and "Engage" was still listed first. The turn counter rose, and no line said what the press had done.
- The player could not tell why. Flee only worked once it pressed "Engage in active time" and then Flee again (T38 to T39).
- It should have done one of two things. It could have fled, as the label "sure, now · ends the fight for all" promised. Or it could have said plainly that Flee is not yet ready because the fight has not been engaged, and the row should not have led as the sure choice.
- This is a control that did nothing and told nothing. The row's own hint promised an effect that did not come.

**2. A page offering more than four rows (T34 to T37, and again at the bailiff fight, about T46).**
- The fight page listed Flee, Engage, Strike, Inspire, Take the high ground, Cure Light Wounds, Silent Image, Defend, Wait and "Let Thamior fight this turn". That is ten rows. The "(+0 hidden routine rests)" line does not cut that number.
- The rule is at most four rows on a page, with no unfolded list unless the engine hints a store. This was a fight, but the first page of it was still unfolded to ten rows. Version 3 reads this as an economy failure.

**3. An act whose danger was told only by a lead plate, not at the row (T33, T45).**
- The rows read "Steal through the hall of six … likely" and "Strike 300 gold". Each opened a fight. The first had six mummies at 42 HP and "2 to 14" harm each. The second had a brass bailiff at 99 HP and "24 to 144" harm.
- The word "likely" referred to the sneak. The row did not say the failure was a fight, or a lethal one. The player was surprised at T33 and again at T45.
- What the player saw was a cheerful odds label. What should have been seen was the cost of failure stated on the row, since danger must be forewarned and fair.
- The party was Linden at 10 HP, the gatherer at 1 HP and Thamior at 6 HP. It fled both times, so there was no death, but the escape came only after the Flee fault in failure 1.

**4. An outcome that contradicts its page (T75 to T77).**
- The row "Go over the wall with Avelina" read "missed, your perception 4 against 12". The prose then showed a second and a third hare found anyway. The act said one thing and the page showed another, so it is an act that lies.

**5. A narration that told twice (T4).**
- After "Ask where she is going", the whole earlier transcript repeated in the narration. The player had to search for what was new. This is the same prose told twice.

**6. Other failures the player shrugged off.**
- T106: "Ask to go on" opened a different question from the one it named, and the dialogue seemed to loop.
- T83: leaving the shop had no valid row (`talk:leave` was refused). The player used Escape.
- Heavy encumbrance (half pace) came after picking up the silver with no word of it beforehand.
- T18 and T29 left things unexplained (a wedding to call off, shoes put down before Thamior) with nothing following.

The run stopped by choice, not by block. No score is given.
