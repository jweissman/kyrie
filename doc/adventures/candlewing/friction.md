# The Candlewing Road: friction

## Creative intent
A wonder-tranche (the corpus had none): one night, one marvel, and no combat. The candlewing host is a cold-lit
migration that steers by white light, over a village that has hung a hundred white lanterns for its first Fete.
The pressure is human: a Reeve who wants Wennock looked at, a glassblower who never knew, a dyer who knows exactly
what a burned moth is worth, and an old blind Warden who means to walk the host's road across the mere. The
company's act on the lanterns decides whether the wonder happens whole. The Warden's crossing is the second test of that.

## What works (played, not only tested)
- The rising, the passing and the walk behind the Warden down the Pale Walk read well aloud. The amber compromise (a
  Fete nobody else has) is a real third way, and Dammary's line about the colour of tea was the most fun to write.
- Four independent motives in four people; none is the villain. Sprake's moth-dust is the grimmest honest argument.
- Consequences persist as world facts: the lamps' state, `burned`/`passed`, the water road's state, Ennor's place
  (and her death). Five endings, each reached by a spec.

## Verification
- `KYRIE_ADVENTURE=candlewing bun test test/adventures.test.ts`: 10 pass (lint; amber crossing; the far shore told; Gold
  Rain; jar crossing; Warden stays by Pim (forced roll); Warden walks on; stripped lanterns).
- `bin/kyrie verify candlewing` is clean; its "tests: none" is only because it looks for test/<id>.test.ts, not specs/.
- `reach`: 6/7 rooms (the far shore needs the water road), 42/46 topics; greedy exploration ended on two endings.
- Not tested: placement in a drawn world (`placed.json` is untested, and countries.json is NOT edited: a registry);
  the Dammary persuasion routes (hold_1, hold_3) and Ennor's `ennor_stay_1` (hard-check one) beyond the Pim one.
- Not a human play. "Passes" is not "satisfying": nobody has read the night on a page at pace.

## Incomplete or weak
- The three amber-route payoffs (Fete of Amber epilogue, Pennet's minute, Ennor in the river) were seen only by spec.
- Ending prose is a paragraph each; they carry the fates. The epilogue for stripped lanterns and the held lamps are
  thin.
- Hour-granular clock: if the company arrives after seven, the amber route is closed, and after ten everything fires
  at once.
- No companion path for Pim or Ennor; no item for the jar (a flag, not a thing you carry).
- Pennet gets no payoff beyond information and one line.

## Authoring difficulties
- A fence after a `---` needs a page header; the error said only "expected CHAPTER, ENDING…".
- `Discovery` needs a closing period; a trailing space hid my regex fix.
- `Observe … teaches` and `Rule … teaches` need `says`; the Observe form is `Observe id at place as sign when …`,
  which differs from the other order I guessed.
- A rule's `Retract at(x, ?p)` needs ?p bound by the condition (I wrote `at(x, ?p) and at(x, place)`).
- Standing phrases (`(X liked that)`) fail when the module lacks the bonds rule; the error is deep in a lowering.
- A Wonder with no act is refused; `Tries listening.` was the cheapest honest act.
- The shared clock cannot be read as "tonight" in a placed world: I built the night from `hour(clock)` and an arrival day.
- The page tells a refused Change's reason ("You have no amber glass to hang.") as a line in the room.

## Proposed improvements
- Kyr: a scene-page "NIGHT/AT" idiom (`AT 22:00 …`) that wraps arrival-day arithmetic.
- Kyr: let `verify` count specs/ as tests.
- Kyr: a person on a schedule (`Walks edge 22:00, green 23:00, shore 24:00`) instead of three rules with ?p.
- Kyr: a carried object-with-state (the jar) without declaring a kind.
- Deem: a table of marvels' light (colour, behaviour) so wonders vary beyond the prose.
