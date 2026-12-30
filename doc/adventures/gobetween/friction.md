# The Go-Between: friction

## Creative intent
Two river banks say the same words in opposite senses (Sarnhead shouts abuse for love; Sarnmouth understates every feeling). Their go-between, Wennet Marrow, died at noon and nobody has said so. The player is asked to wear her hood on the Step, the yard-high stone step where the two bridge spans fail to meet. The story is about what is carried across and what is not: three withheld things (Edda's failing sight, Hilde's kettle errand, Ranulf's nights on the Step), a choice between literal, meant and smoothed renderings, and a surprise best ending in which the player lays down the horn and says nothing, because the sisters never needed an interpreter, only permission not to speak. No ledgers, debts or offices; the Step is a physical object that carries the theme.

## What works
- Eight endings, all with a journey spec: walked, hood_lifted, broken, smooth, rail, ferry, the_step, horn_post. Betrayed-leave variants (carrying a secret without the owner's leave) are specced and change ending text.
- Preparation matters: the book, the two camps and Jory unlock rendering options; unprepared proposals are refused and cost warmth, and two literal renderings break the parley.
- Edda knowing the hood is empty (and keeping it) is a small surprise met in the camp and echoed on the Step and in one ending.

## Incomplete or weak
- No Deem variation: every person and line is fixed. A second run reads the same.
- No placement in data/adventures/countries.json (a shared registry I did not touch): the standalone campaign works, but the adventure has no way in from the first town until an integrator adds a province.
- The consequences are in endings text only. Endings close the book, so nothing of the bridge (mended, down, kept) is written to the world for later play (DR-045).
- Rounds are linear and short (three). The four-item menu limit is untested by me in the browser: step has up to eight offered rows at once in round 3.
- Companions and calling-keyed voices are not used; the party is ignored.
- The starting hour is 8 a.m. and the parley can open at any time; there is no clock pressure or night.
- Preview booted (served bundles, no error) but I did not look at pages in a browser.
- Verified: lint clean, 16 specs pass, names free, reach 16/18 topics (ranulf_nights, edda_eyes need preparation), repeats reviewed (mostly deliberate refrains). That is automated evidence, not human play.

## Authoring difficulties
- State names collide silently with shared rules ("shut"); manner list is closed (no "timid"). Both found only at lint.
- Conditional outcomes need paired Actions with complementary Requires (flush_ok/soft/no). A `Branch` on an Action's result would halve step.kyr.
- A spec step matches by prefix and substring: "To the Step" matched an "Ask again ... to the Step at night" row. Anchoring with ^ is not discoverable.
- `Roll fail.` is a statement, not a Play string; the error ("No /Roll fail./") did not say so.
- `also when` clauses join the Ending sentence; a stray period before it fails with a long unhelpful parse error.
- Offered rows can exceed four with no paging hint to the author.

## Proposed improvements
- Kyr: conditional `Result` lines inside one Action; a built-in two-sided relation for "tells X to Y with/without leave"; a lint note on unreachable measure thresholds.
- Engine: a world-keeping ending hook (Ending that also asserts a fact later countries can read).
- Deem: a table of idiom pairs (overstatement/understatement) would let each run draw different misunderstood phrases and let the rendering choices vary.
