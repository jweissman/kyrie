# The Straw King of Stallow: friction

## Intent
Stallow crowns the first stranger of the day with straw and obeys him until dusk. The player is King with three decrees
chosen from four (masks, the Ass's head that tells no lie, a shared Harrowgate/Vesey table, the Reeve in an apron).
Three stories run under the day and meet at the dusk feast: Kit Yelland, a drummer deserted from the Ash's muster and
hidden in a mill loft; Osric Sallender, the frightened Reeve who wrote to the sergeant; and the feud over Col Harrowgate,
drowned six years ago by an earlier Straw King's joke. The twist: the custom's unwritten second half lets the village
say anything to the King's face, and nobody has used it. The refinement of pass three is Nan Cottle's confession.
The decrees are the economy: no player can have the oath, the escape, the table and the apron together.

## What works
- Decrees are real tradeoffs; each opens a different route (the Ass gives the sergeant's motive and the Reeve's letter; masks give the escape; the table brings Wren to the barn; the apron gets the Reeve to confess).
- Amos Harrowgate already knows about the dare, and the player can find that out before choosing how to speak.
- 15 specs pass, covering 9 of the 10 outcomes: passed, found, oath, marches, escape, taken, hid, mended, burst, thaw, heard/custom, exposed. Nothing tests the loft being reached without the ladder being discovered.

## Incomplete or untested
- Not placed in `data/adventures/countries.json`; that is a global registry. placed.kyr/json are scaffold only. It runs standalone.
- No human play. `reach` is greedy and sees 2 endings; specs cover the rest. The browser preview served (HTTP 200) but I could not look at pages, so layout and the four-item menu limit are unchecked.
- Deem is not used. I found no variation worth more than filler; a draw of who wears which mask, or of Kit's trade, would be decoration. A real candidate is a draw of the sergeant's secret weakness per seed.
- `reeveTalked` is written and never read. Thackwray's 20 lashes are told, not kept in the world. Ismay's anger in e_marches has no world fact.
- Prose lint advice (chained clauses) was left in places where the sentence is the beat.
- Timing: decrees and walking leave a lot of slack in ten hours; no pressure is felt until dusk.
- Satisfying play is unproven: tests pass, but the opening hour is mostly asking questions before decrees matter.

## Authoring difficulties
- A `Retract at(x, ?p)` in an act or event needs `at(x, ?p)` in its condition, and the error does not say how to bind it.
- `Wary` is accepted nowhere in a PERSON line though 16 older files use the word; `settled` is canon and was found only at load.
- `(Time …)` in a talk page is refused; a sit-down moved to a SITUATION choice. A topic cannot take time.
- A query in brackets wants `()` and a relation does not; the asymmetry cost three rounds.
- `=until` expectations don't accept `==`.

## Proposed Kyr/Deem improvements
- `Retract at(x, nowhere)`, or a `Remove x` act that binds for itself.
- A scene brick for "a limited number of decrees": a spendable-choice pool with a count shown to the player.
- Lint that names which of a person's `Greets` conditions can never hold.
