# Friction: The Green at Cindlow

## Intent
A funeral, a firing and a misread sentence. Odile Pannick kept Cindlow's kiln for forty years and told everyone what they wanted to hear: Fendler "beside Tomas", Imsy "the Belly". The company, the only people with no pots in the load, finds that both are true. "The Belly" is the firebox, and what she meant was her left glove, whose ash is the Green. Bram Undley took the gloves off her hands that morning. The player has to read the room (bare hands, a twelfth empty nail, an empty ash jar) before they can settle the argument, and then keep a fire for a night and a day with a deadline of nine hours between feedings.

New things: a craft vigil rather than a ritual-in-a-town (Smoor), a grief plot with a quiet rival, copper hidden in a thumb mend, and a Deem-style die (throatOf, 1d4) that decides whose pots stand where the Green falls.

## What works
- The inference chain: note + bare hands + lintel = gloves_meaning; hands + Bram's early morning = undley_has. Quing gives the first as a shortcut.
- Three ways to settle Odile (gloves, body in the firebox, persuaded burial) leading to four endings, plus slump and rain.
- Three ways to get the gloves in or out of the shed (appeal, theft), and Fendler's night visit that changes the ending text.
- The clock is a real pressure: stoke times 4/5/4 hours against a 9-hour neglect limit, the crack at white heat, the ash must be in before the kiln rises.

## Tested
16 specs in specs/first.kyr: each ending but e_green_gloves' variants, theft, appeal, crack/daub/ignore, Fendler's words, neglect slump, rain, bowl. verify: clean; reach is greedy and misses most.

## Incomplete / candid
- Not played by a human. Pacing of the 9-hour limit is untested for feel; "Wait until dark" is the only way I trigger the slump.
- The preview boots (HTTP 200); I did not look at its pages.
- Not registered in data/adventures/countries.json (a global registry); it is a standalone campaign only.
- Duer is thin: three topics and a mention in endings. Imsy cannot be asked about the jar. bodyBuried is written and read nowhere.
- The Fendler burial act is offered wherever he is, because he leaves the chapel at the climb; there is no place for the burial itself.
- The throatOf die only varies ending text, never a scene. Gold paid (40) is not told by Duer.
- Ending texts say "third day" in cases where the burial was skipped, because the morning rule buries her anyway.
- A few speeches trip the prose advice (turn length, run-ons); I left some for voice.

## Kyr/Deem wishes
- Endings that can be reached after the book closes cannot hand over an item; I had to give the bowl in the drawing act.
- A neglect clock as a declared form (`Deadline fedAt within 9 hours`) instead of day*24+hour arithmetic.
- `Observe … teaches` order (text then teaches) differs from the guide's order in prose; an error message could say so.
- A way to give a topic a place-agnostic `with` that still reads as the person's, for people who move.
