# When the Moths Are Late: friction

Branch `adventure/ombry-late-moths`. Story draft: doc/adventures/ombry/story.md (archived: docs-prune-2026-12-28).

## Intent
A wonder adventure (the corpus had none): one night in seven the lampmoths come down off a scarp into a terraced village's thorn orchard. The old Caller is dead and nobody knows how to answer them. The Caller never copied the moths' phrase; she turned it over. The company learns this from three people who each hold a piece (Hesper, the Caller's daughter, who will not speak of it; Sister Cuthra, a Keeper of the Cauldron; the lintel of the dead woman's house), hears the phrase on the scarp at dusk, puts out the village's lights, and answers. The morning then asks who gets the harvest and who gets the next flight. The lore ties are the Rì's vigil (the Chamberlain wants nine hundred lamps), the Keepers of the Cauldron carrying names, and the Llys's lamp-factor; nothing registered in canon was touched.

## What works
- Deem variation that changes play: what the moths sing (climb, fall, held note) and their colour are drawn once per seed (`(1d3)`, `(1d4)`), so the answer differs each game, and a copied shape is wrong for two of three.
- The world pursues its own ends: if Hesper has not been won round, the village rings Old Gammer itself at ten and the moths crash down. Winning her trust holds the rope until two.
- Six endings from real choices: the Caller's Daughter, The Lampfall, The Swept Thorn, Streetlight (lights left lit), Old Gammer (the bell), The Flight Goes By.
- Three routes to the grammar (Hesper, the lintel by door or shutter, Cuthra's partial hint), two to the eggs (Cuthra, brushing the bark: a Wonder), three ways to sing (voice with a check, the mended glass harp, Hesper).
- 14 journey tests cover each ending, all three phrases, wrong answers, the carried-light rule, the bell, and the lintel/shutter route.

## Verification
`bin/kyrie verify ombry`: compiled clean, 14/14 tests, reach 10/10 rooms and 19/32 topics (greedy: ends at e_gammer / e_by). The tests, not reach, cover e_caller, e_lampfall, e_swept, e_street. Browser preview opened the title and first scene with no page errors; I did not play the rest in the browser. `voice repeats` flags only exclusive variants of one moment and "in seven years". Human play: none recorded.

## Incomplete or weak
- Passing tests are not satisfying play. The day before dusk is mostly asking people one thing each; there is little to do but gather. A real obstacle in the day (the goat stair hazard is barely met because Nettie shows the safe way) would help.
- The vigil between descent and dawn is short: a handful of topics, then waiting. The sweepers' dawn decision is the main beat.
- Company-sung and Hesper-sung endings overlap in feel. The harp is the reliable instrument, so the voice check is rarely the better choice.
- Moths' lights, the ledge at dusk and the thorn are only text; no painting names these places (I did not touch the scenery registry).
- An unwon Hesper makes The Flight Goes By unreachable except by wrong answers.

## Authoring difficulties
- `Observe` puts `as sign` before `when`; the guide's snippets read the other way in places. The compile error does not say so.
- `stage` and `patience` are canon names; the clash is caught by lint, but only as "redefines canonical". Scalar measures are great for a staged night.
- A rule that retracts `at(x, ?p)` must bind `?p` in its condition; the error names it, but it took a round.
- Journey seeds are the only way to pin a Deem draw; I found seeds by probing. A `Journey.start` option to fix a named draw would be better.
- Endings and chapters trigger "heard everywhere" advice and have no anchor syntax.
- A fate-rules pattern (`accounting()`) before an Ending is copied by hand from other adventures; it wants a construct.
- Topics cannot branch on a condition in their effects (only actions have `If`), so right/wrong judgement had to live in a rule over measures.

## Proposed Kyr/Deem improvements
Journey seed pinning by draw; `If` in topic effects; anchors for Ending and Chapter; a named-draw construct (`Draw phrase 1 to 3`) that tests can set; a scenery hint for "scarp" and "orchard" places.

## Integration
countries.json gains an `ombry` province (west, hills; `bin/kyrie countries --diff` moves no other country). web/bundles.generated.json is not regenerated.
