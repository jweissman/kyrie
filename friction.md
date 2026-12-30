# friction.md: Post for Aumbry

## Intent
A quiet adventure of delivery. The ice returns a coach with its post, and the player decides how a village's founding story meets the truth: privately, sung, read by the man it costs, shouted by a stranger, burned, or never. No villains: a father who begged, a driver who refused and went anyway, a widow who made a saga to survive. Lore tie: the Bards' Hall of Dun Rì, whose journeywoman is the only one who can finish a dead bard's song.

## What works
- The gentle route (Garland told privately, taken to see the coach, Linnet sings the three-verse song) differs in play and in ending from the cold routes. Jory's wish ("say it as a song") is honoured only by the gentle route.
- The coach observation (reins tied round the driver, five roped together) is the strongest image, and it is what changes the Reeve.
- A `(1d3)` install-time draw decides which living house the first bag also addresses (Warden, Reeve, carter). Three seeds are spec'd.
- The last verse is the player's choice (Estry, Ivo, or all six), and the ending carries it.

## Verification
`bin/kyrie test aumbry`: 14 specs pass (five endings, the burned letter, a cold song, Rafe's roll, three draws). `verify`: lint clean, names free, rooms 4/4. Reach is greedy and ends only on e_storm; the other four endings are covered by specs, not by reach. Not run: browser `preview`. No human play recorded, so none of this says it is satisfying to play.

## Incomplete / candid
- Not added to data/adventures/countries.json (a global registry I was told not to touch quietly). It plays standalone; an integrator must add an entry (mountain or frost terrain).
- Untested: `give_told` (Garland told before he reads), verse_estry and verse_all codas, Hester's, Garland's and Jory's reactions to their drawn letters beyond one scene each.
- The speech-turn latch and speech census were not run; some talk is long.
- Garland, Odile and Rafe repeat the saga; could be pared.
- Time pressure is mild. A player can do everything in three days, and e_storm comes only from idleness.
- Rafe's change of heart changes only Nan's part.

## Authoring difficulty and proposals
- `>` topic lines and `*` choices cannot share a page, and persuasion exists only for `*`. Lint found both, one at a time.
- Guarded ending lines must follow unguarded ones. The error is clear, but I hit it.
- Spec step labels match by substring: "Say nothing" matched nothing when it should have, and the failure only showed in a later Expect. A step-not-found failure at that step would help.
- `bin/kyrie play --steps file name…` mangled my step names. The spec harness was the reliable way to play journeys.
- Deem outside a generated situation is heavy (tables, templates, a generation block). Only install-time dice were practical. A light "one of N authored letters by seed" table would suit this.
