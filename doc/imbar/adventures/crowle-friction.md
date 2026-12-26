# The Egg at Crowle: friction

## Creative intent
A village keeps its hours by a cock; the cock has laid an egg; the Penitentiary's own test for a cock's egg (set it under a toad)
is what makes the cockatrice it hunts. The player can learn this (Quarle's rule + Vellacott's Hatherleigh, put together by an
Inference), and what the egg becomes is decided by who minds it: a hen, a boy, a toad. No villain: the Reeve reported by law, the
Examiner is frightened with cause, Pettibone's offer is sensible, Marl has had her boots by the step since Wednesday. Penance
"borne by another" (Gaunt's lore) can stand for the cock.

## What works
- The hen path: a real chain of discovery, talk and a changed mind (Vellacott), ending in the cock crowing the chick home.
- The default path (hand over the egg) quietly makes the monster; the crow, the glass and the hood each cost something different.
- Eleven endings; Sexton's fate is told by a rule from the outcome and penance, so endings stay short.
- Eight journey tests in test/crowle.test.ts cover: hen, toad+crow, toad+glass (burn and penance), boy sings, sold, cold,
  Marl's penance, hood, frozen Examiner, no egg.

## Incomplete / honest limits
- Not registered in data/adventures/countries.json (global registry, left alone); the campaign plays standalone. Needs a country entry to appear in a world.
- Played only by automated journeys and reach; no human play. Reach hits 5/22 acts greedily (its ending: e_absent); the tests cover the rest.
- Unreached by tests: e_fowl_plain, e_boy_crow, offer_vigil, candle_egg, tell_wick. Calling variety is thin (only rites for the vigil).
- Deem was not used: nothing in an authored standalone adventure can draw from a table without a generation module type. The egg's
  hiding place and the chick's look would have been the variation. Variation here is the player's, not a draw.
- A rule that says Vellacott's words in endings where he is elsewhere (sold, cold) reads slightly off.
- Time pressure is soft: talk takes no time, the egg chills only if carried three hours. Preview served (HTTP 200) but I did not look at pages in a browser.

## Authoring difficulties
1. Scene Thing state names become entities: a state called `wick` collided with the person Wick (error names both lines, fine, but surprising). Underscored state ids are refused.
2. `state.kyr` must precede scenes in `source`, or a topic reading an Inference fails with "Invalid argument".
3. An Inference needs a same-named Discovery as well, which the guide does not say.
4. Events/rules fire one tick late: an act that sets `hatchDone` and a rule that reads it do not meet in one turn, so endings after timed events need an extra wait in a test.
5. `(Assert promiseMade(x).)` is needed; the bare form is refused.
6. Scene sources are not in `placed.json` by default; I mirrored module.json by hand.

## Proposed Kyr/Deem improvements
- A seeded `Pick` among authored alternatives in a module (hiding place, stare) without a generation type.
- State of a Thing movable between places by name, instead of a state per location.
- An Inference form that declares its own Discovery.
