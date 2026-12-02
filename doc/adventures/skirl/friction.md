# The Skirl: friction

## Creative intent
A wonder with a perilous crossing in it: a bridge that stands only while it is sung, whose trouble is not an old singer's failing voice but a note the guild taught out of the hymn a hundred and forty years ago. It follows the Stone-Singers of deep/singing.json (stone shaped by song; a sounding-shaft where the wind sings) into a living village. The mystery has three honest approaches (the sounding-hole, the carved stone for a reader, the apprentice's washing-up song), a moral core (Gwenllian broke off her note for a breath, and Wat Ebbet fell), and a ferry as the ordinary-world alternative. Endings are not ranked: the rope ending is a decent day.

## What works
- Seven journeys in test/skirl.test.ts, one to each ending (both-voices, both-voices-with-Haldo, flat, thin, rope, deadline). All pass.
- Gwenllian's turn (told the second note, then asked about Wat, then asking to be taught) reads well aloud.
- The goose is a clue that plays as comedy twice: a test of the Span, and a witness to the tuning.
- The Span's four states carry the consequence; the whole Span stays up (Assert state(span, whole)) with no rule keeping it.

## Verification
lint clean; names none shared (first-name advisories only); 7 tests pass; reach 9/9 rooms, ends by e_gave, e_rope, e_without. Unreached by reach, covered by journeys: topics corrie_sings/duet/h_tell/h_wat/h_learn/c_match/c_sure/ha_hesper, acts lead_old/lead_whole/goose_good, endings e_whole/e_flat/e_haldo. Never exercised by any test: read_stone (needs a lore character; the test company has none), lip_ear (needs performance), the death ending. `bin/kyrie preview skirl` ran until my 200 s timeout without finishing in this sandbox; I did not see the page. That is not human play. Nobody has played it.

## Incomplete
- Not installed in countries.json (a global registry: left alone). placed.json is written but the adventure is unreachable from a generated world until someone adds an entry.
- The Stone-Singers' bell (the cantors' knell, which in the lore stills what they sang) could end the wind's voice. Not written.
- Ending text is told at the lip; the company never stands on the far side. Edmer is only visible if you cross by the thin/whole Span on your own, and a company that crosses alone and returns ... no wedding. The wedding crossing is one act, not a walk.
- The thin Span's hazard (3d6, dexterity 12 each crossing) is untuned. The thin ending is deliberately grim and not softened.
- The day-two-dusk deadline was never played by a person; ending text says dusk of the second day.
- Wait Rule messages anchored at east_lip: a company elsewhere sees the Span fade only by looking.

## Authoring difficulties
- `teaches` goes after the text; the guide shows it in the other order in one place and the parse error did not say.
- `at(place, site)` warns; `site == place` fails with "site is no number its query is given". A way to say "the actor is in this particular room" in an Action's Requires took two attempts (at(actor, sounding)).
- A place on the far side of an ending cannot be shown: endings are told on arrival, so a crossing scene wants to be a step, not an act.
- Journey step labels for an act and for another act with the same label (goose_thin, goose_good) collapse into one choice: fine, but a journey cannot tell which was meant.
- Closed way shown as "push and pull at the Span / listen at the Span" in the way list is the engine's own and reads oddly for a bridge.
- Quotes: a speech split across sentences renders with stray curled marks ("she's—‘ She stops").

## Proposed Kyr/Deem improvements
- A named state-gated Passage (bridge that is open in some state) without a Thing: `opening when state(...)` exists, but the Thing-on-a-Way is what the guide teaches for hazards; one construct for both.
- `Observe … noticed by` for a listed skill should be lintable against the catalogue (I guessed performance).
- A pre-ending epilogue that can name the party's own location, so the ending can be set on the far bank.
- A way to read the page at the end of a journey that includes the ending's title.
