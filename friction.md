# The Bumping at Fendley: friction

## Creative intent
Fendley and Warsh walk their boundary once in seven years and bump a child against each mark so the stone "knows" them. The Rememberer, Tobias Undler, is dead. Seven years ago he secretly moved the Kneeler forty yards, standing a churchyard gatepost by the elder and burying the real stone, to put the Lady Well inside Fendley while its own well failed. His oldest rival and, in effect, lifelong sweetheart, Sibba Atery of Warsh, watched him do it and has waited seven years for him to say so. The story is about a lie told for good reasons and the grief of the one person entitled to be told. The twist on the usual boundary dispute is that Warsh never needed the water. What it wanted was to be asked.

Not ledgers, obligations or bureaucracy. The evidence is bodily memory: three adults recall being bumped (garlic and wet; spire on the mill roof; mill wheel felt through the stone), and the place that fits all three is not where the book says. The stone by the elder has a hinge-hole in it.

## What works
- Two independent routes to the truth: befriend Mabyn (get bumped first, so you can honestly tell her what it feels like) or triangulate the smell/sight clues and dig. Both end at Sibba.
- Five real endings with different costs (well-as-mark, asking-for-water, quiet lie, bout won, bout lost), plus lapse. The "it didn't know me" line is the cost of keeping the lie.
- The day has a clock: the procession moves house, meadow, ford, and the player can run ahead and meet Sibba alone at the brook.
- Tests: 9 journeys in test/bounds.test.ts (well, give-back, quiet, bout won/lost, lapse, procession position).

## Incomplete or weak
- The player is never made to feel the bump of Mabyn herself; endings tell it. A final act at the stone would be stronger.
- Persuasion fair at the ford is the only gate for the best ending; its failure just costs time. A fail should visibly cost Jory/Osmund's goodwill.
- Wat Atery is mentioned once and never appears. Hester Saler is a pleasant dead end: the spire clue is her only work. The house-through-the-bed procession is a sign only.
- The lapse test proves resolution never fired; it does not read the ending text. Reach was greedy; endings well_mark, asked, quiet, won_brook were reached only by the written journeys.
- No human play. I did not see the page in a browser: preview served (HTTP 200) but I took no screenshots.
- dig_wheel lints as "inert" advice; dig_elder teaches a fact nothing reads yet.
- Prose-lint advice (turn length, run-on speech) was largely left, because the speeches are deliberately talky; some should be trimmed.
- The lapse ending date and first-hour numbers assume the engine's 8:00 start.

## Authoring difficulties
- The clock's starting hour is not documented; I found out (8:00) by playing. A `Clock starts at` form would help.
- Scene brackets: `[if x(party)]` vs `[when x(party)]` vs `[unless ...]` are chosen by a lint error each time. One rule would do.
- Paths may not end indoors, which forced an extra yard room.
- Persons' professions/manners are closed lists with no discoverable list short of an error.
- `Journey.holds` takes unnamespaced ids while `at` takes namespaced; easy to trip on.

## Proposed Kyr/Deem improvements
- A `Procession` or `Schedule` form: a group of people that moves by hour through listed places, instead of three hand-written events.
- A witness-gated "clue match" helper for triangulating a place from remembered observations.
- A Deem table for remembered-sensation clues so the same stone-bumping device can place different marks in other settings.
