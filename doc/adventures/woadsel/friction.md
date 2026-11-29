# The Blue Hour at Woadsel: friction

## Intent
A wonder adventure with a human cause. A dyers' town lives on one hour of blue dusk light; a painter going blind has
pointed it all into her hut. Nobody is wicked. The best ending is not a restoration but a bigger room for the light:
the whole town climbs the Ridge so that she can see faces in blue. Story first: `story.md`.

## What works (played, not only passed)
- The knowledge chain gates the good ending honestly: the painter's empty ladders -> Ludo's insight -> Hester's
  guilt and consent -> Aubrey's confession (only askable once you have heard her cough) -> the painter's yes.
- Six endings from one Thing's five states; all six have a journey (test/woadsel.test.ts). The company can also be
  bought (Fustian's forty crowns) and still has the choice of what to do with it.
- The three grey dusks differ (day-keyed observations); the hut at dusk is a different scene.

## Verification
lint clean; names none shared (first names advisory); 10 journey tests pass; `verify`: reach reaches 2 of 6 endings
(greedy), the rest are held by journeys. Reach does not see the hour observations or the pane and wide acts; the
journeys do.

## Not verified / incomplete
- Browser `preview` was started and timed out in this sandbox; no page was looked at. Human play: none.
- Not installed in countries.json (a global registry I was told not to touch): reachable standalone and via
  placed.json only. It needs an entry (mountain/frost terrain suits).
- No Milestone rewards beyond XP, and the peril is mild: the Ice Stair (rope or climbing) only. No danger, no fight.
- If the glasses are set wide but the company is not on the Ridge at 17:00 the town is left standing there; nothing
  tells the player. The day-4 grey ending then closes it.
- Hester's `pay` is 20 coin, never settled at the end (an ending closes play).
- Endings that need place (ridge) are fine, others fire anywhere in the vale; the epilogue is told wherever you are.
- The Ash link is light: Fustian's grey pennants when `befell(ash_count_begun)`.

## Authoring difficulties
- A Thing's state name may not equal a place id (`hut`): the error names the file and line but not that it is a state.
- `once` topics worded as non-questions cannot take `again`; the message is good, but `Says … again` on an
  unconditional repeat has no non-once form.
- Journey: `j.seen()` returns a non-array; the name suggests strings.
- A time-of-day event is hand-built: no `Occasion`-like "daily at 17:00" form; I used `hour(clock) == 17` in each
  ending and observation.
- Deem: I wrote no Deem table. Module-local tables for authored adventures do not exist (AUT-25); the variety I
  wanted (grey of the hour, titles of the nine panels) is hand-written by day.

## Proposed Kyr/Deem improvements
- A `Daily at 17:00 { … }` form; `Observe … on day N`.
- A way for a Change to list several `from` states without four near-copies.
- A lint for a state that moves a crowd (here `wdTownUp`) with no ending that needs them where they were put.

## Integrated (29 November, integrate-1129)
- Placed: a province of the first country, to the west on fell and heath (the Woadsel vale, its marker Hester), after
  the others so that no way in moves; never within four hexes of the first town (test/woadsel-placed).
- Mended: seven talks whose words were all they did teach what they tell (the Notes); the glasses opened wide with the
  town agreed, a company elsewhere is told the town waits for it on the Ridge; Hester's purse is settled once an ending
  brings the blue back, in a world that goes on after it.
- Its prose cut to one fact a sentence; its labels unchanged, so its journeys stand.
- A witness for the Empty Seat: Ludo Greaves, once he has told you what she lacks.
- Carried into the registers: OR-4140 (its thin parts, II World › Adventures), OR-4141 (its Kyr and Deem proposals,
  V Language › Generation), OR-4142 (a kit from it: the diverted gift).
