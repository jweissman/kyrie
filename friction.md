# The Orchard on the Water: friction

## Intent
A one-day, one-site adventure with no ancient obligation in it: three lock-keepers who have not spoken for eleven years,
a boat of fireworks, a dry cut, and a keeper (Edda Poll) who is deaf and has hidden it. The water puzzle is the frame;
the real knot is whether to ask, keep a confidence, or tell. It connects to Hessel's canal-builder Josiah Cherrett and his
widow (Edda peeled onions for her gangs). STORY.md has the fiction as first written.

## What works
- Three ways to the head basin (water, carry, fire it low), a fast way to lose (the lamp), a slow one (midnight).
- Edda's door: knocking never works; a face in the window does. Gil, Nell and Tolly each give the clue in their own voice.
- Three ways to treat Edda (ask her to tell, promise silence, tell behind her back), each leaving a different world:
  three lamps, two lamps, three dark doors. Tolly's six scraps reading I DID NOT HEAR is the best small moment.
- Perdita's sight is found by watching her hands (insight); the finale is the player reading her board.
- Seven endings; nine journey tests cover six endings plus the knock/window branch.

## Incomplete
- No Deem variation: I wanted the choked pocket and the keeper's ailment drawn per seed, and judged it too costly. The
  adventure is the same every play.
- Bray's leat path, Perdita's topics and the Reeve's lamps are walked by no journey. The lamps fact feeds nothing.
- The three-lamp finale is told in the ending, not performed by the player.
- Browser preview was not run here.
- Water is a plain counter (1 + pockets + leat >= 3); the flight is one act, not three locks.
- Shared names (shut, open, carried) cost three renames.

## Authoring difficulty
- A told fact can come from several people, so Edda's gate needed a separate eddaConfessed flag.
- Scene [when ...] needs full Kyr (nellSoft(actor)) where [if ...] takes a bare flag.
- One text per ending: small variants (Bray's roof) became telling rules instead.
- The fire sequence differs only by place and was generated twice (head, low).

## Proposed
- Kyr: a place-valued Query usable as an Action's site; a multi-step sequence act.
- Endings: composable epilogue lines from facts.
- Verify: let a journey test claim an ending so reach does not list it as unanswered.
