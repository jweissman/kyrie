# Friction: The Fair on Old Winnard

## Creative intent
A wonder-tranche adventure (the corpus had none): a hill of shell surfaces for a three-day fair, and the company learns the
fair is sitting on a hatchery. No sword, no ledger. Three levers (lamps, pearls, quiet), each with several ways in,
and a wedding, a piper and a boy with a candle to carry them. Story and scenes: `story.md`.

## What works
- Wink's candle on a cracked pearl: the discovery is shown, not told (pearls_known, light_known).
- Four ways to learn the truth (Wink, Nan, Bywad, a lore check at the pitch), so no one conversation is a gate.
- Each lever has a social way, a skilled way and a coin or sneaky way, and failure costs something (Thorne, Bywad, Folle) rather than ending play.
- Bywad is bought with a seat at the Brow, and keeps one pearl: a consequence the epilogue and the coda rules carry.
- Four endings; the best has a physical act (carrying the bride's lamp to the water).

## Verification (and what it does not prove)
- `bin/kyrie verify winnard`: compiled clean, 11 journey tests pass, names free (first-name advisories only: Nan, Lucan, Merrin, Jos).
- `reach` is a curious player who never waits, so it never meets the clock: the three nights, the hatch and the four endings are
  unreached by it and covered only by explicit journeys (Long Note, Lamp at the Water, Most of Them, Nan's night, Bywad buy/seat/theft, Folle, sedge, lamps).
- Not covered: the landward procession's talk with Merrin on the Foot, Bywad's sell topic, the lore and woodcraft signs, Evey's duet roll.
- `bin/kyrie preview` serves the page (200); no one looked at it in a browser. **No human play recorded.** Passing tests do not say the
  three days are pleasant: the middle of day 2 is thin (stroll, wait), and it wants a playtest.

## Incomplete
- Not registered in `data/adventures/countries.json` (global registry; left to integration): no rumour, side or marker yet.
  `placed.json` is ready; a marker entity of its own is needed.
- The hatch is told by unanchored-to-the-company rules; a company ashore reads the hatch as news. The Hilltop wedding has no
  vows scene: the procession is told, not played.
- The stroll's ten vignettes use `dice(clock)`, not a Deem table; the advice lint calls the action inert.
- Folle, Jos and Teasel are thin. Teasel's boat is only mentioned.

## Authoring difficulties
- `bin/kyrie play` / Journey steps match by substring: "To the Brow" matched a topic whose label contained it and silently consumed steps. Anchor with `^`.
- Place names collide across the corpus ("the Gullet", "the Crown"), found only by the names lint.
- `Give … to actor` fails in a Rule (use `party`); `Resolve drop(kind, actor)` needs an entity, not a kind. Error messages named the line.
- A place's `Observe` is not replaced by a state line: contradictions ("card says THREE COIN… turned to the wall") needed `instead of`.
- Time passes only by waiting; a three-day clock with talk at zero cost needs a wait idiom in every test (a helper, `until`).
- Endings that overlap need explicit bounds on `brood()`; `over` works only for the pair.

## Proposed Kyr / Deem improvements
- A wait-until condition for Journey (`j.until('watch >= 396')`) and a `reached` that holds after the final step without an extra play.
- Anchored `heard` rules by "where the company is not": a way to say a happening is told at a distance ("you hear, from the Foot, ...").
- A Deem table keyed by a stable id for fair vignettes, usable from an action's `Result`.
- Lint: warn when a step pattern matches a topic label as a substring of a way label.
