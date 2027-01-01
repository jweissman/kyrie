# The Face on the Tholl: friction

## Intent
A dying Warden is to have her face cut in a cliff by a blind mason. A face is not got by asking; it is got by what has
just happened to it. The company arranges the room (a boy's mimicry, an old sergeant's tears, dusk on the wall, an
enemy at the bedside) while Aldith reads the result with her hands. No ledger, no old obligation: the stakes are what
forty feet of stone will say to a boy on night watch and to an army. Ties to lore: the Aenean struck-face emperors on the
stair, the Ash's counting (Lt. Orrow), the Aenean road/legion stair, Dun Rì's march. Endings trade off honestly: the
tender face reads as soft to an unaccompanied Ash; the whole face costs the most.

## What works
- Eleven journey specs (specs/first.kyr, walks.json): every ending (7) and the four talk routes that matter, green.
- Two independent ways to turn the Reeve (argument from Tib and the emperors; or have him hear it on the wall).
- The enemy-at-the-bedside visit (Orrow) changes every ending's last line and is a milestone.
- Strongest moments: Nat doing the Reeve; Tam and "up a tone"; the wall at dusk; the Warden moving the clay mouth.

## Incomplete / honest limits
- Not played by a human. reach alone ends at e_unfinished; all other endings rest on my own walks.
- No browser preview was run.
- Orrow's verdict is told in endings, not kept as a world fact the wider game reads. The Ash "marks the pass" is told only.
- The seat_witness for the Empty Seat was not added (its spec reads a global notes file; left to integration).
- The Warden receives at any hour; only rest (about 3 hours between sittings) limits her, not a daily window.
- Sittings are mostly one Action each; the variation is in who is present, not in a drawn table. No Deem was used.
- countries.json entry is in its own commit (`countries --diff`: 9 placings change); drop that commit to hold it back.

## Authoring difficulties
- One `(beat)` per speech line; a second prints literally. Split into lines.
- Step labels match fuzzily: "To the gate wall" selected an unrelated topic containing those words. I renamed the topic.
- `also when` takes its period only at the very end; the error is clear but the grammar is easy to forget.
- `(party to place)` moves the company, but nothing warns when a told line assumes it does not.
- Rooms cannot sit directly in a region; an off-stage place for someone arriving later had to be a room in a wilderness.
- A gated sitting is invisible when refused; I added a "can she sit again" topic that lint calls inert.

## Proposed improvements
- Scene `(beat)` should allow several per speech; a lint for fuzzy-label collisions in specs.
- A first-class "arrives at hour" for people, and an offstage place.
- A Deem table for variable sitting triggers (which trade, which joke) keyed by seed.
