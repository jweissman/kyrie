# Friction: The Ridge Race

*Adventure `ridgerace`, Thackrow, a province of the first country (south side, hills). Branch `adventure/ridgerace`.*

## Creative intent

A race along rooftops that is also a quarrel about a door. The surface is play: a town whose roofs touch, a course
(gable, slope, bee garden, Gap, Minster leads, spire), a bronze cock, a Wish for the winner. Underneath is a
nine-year-old shut shutter. Abel Hollin died going back for a boy; the boy, Fenn Peverel, has won five Races since and
runs round the widow's house every time. Nobody is wicked. Everyone has gone round something.

The player decides what the Race is for. They can run it honestly, run it and help Fenn at the Gap, mend the quarrel
first (which makes Fenn faster), cheat by the street, or ignore it. The winner's Wish is the moral choice: a child's
right to run, forty crowns, the widow's door, giving the Wish to Fenn, or asking for nothing.

Lore: the cock was an eagle, the standard of a cohort of the old road-company that went up the Fells to be counted (the
Long Muster's country). It is told, not proved ("That is told. The bronze is true."). No ledger, no obligation, no office.

Deem/Kyr variety: the slope is drawn at install (`(1d4)`): a wedding, washing lines, geese or tar. Each has its own
foreshadowing before the flag (so scouting pays) and its own skill (performance, tumbling, woodcraft, climbing), plus a
slow safe way (the gutter-lead) and Pip's flue.

## What works

- The race clock: flag at watch 168; Fenn at 182 normally, 174 once Dorcas has opened the attic, so *kindness costs
  the runner their slack*. Measured with passing rolls: the Gap route arrives at 173, the attic route at 172; one
  failed hurdle (+2 to +5) loses to a reconciled Fenn. Helping Fenn at the Gap (+3 watches) still wins by a hair.
- Fenn is an independent runner: he stalls at the Gap in a running Race unless the quarrel is mended.
- Seven endings plus two Fenn-wins: `e_pip`, `e_purse`, `e_cup`, `e_door`, `e_fenn_given`, `e_fenn_helped`,
  `e_fenn_door`, `e_fenn`, `e_grounded`. Persistent consequences are written: the shutter's state, the attic route.
- Mother Wickes is at the gable at the flag, and at the top of the spire when someone wins. Nobody sees how.

## Verification (honest)

- `bin/kyrie verify ridgerace`: compiled, lint clean, names free (first names advisory only), 5 repeated phrases.
  `bun test test/ridgerace.test.ts` (20 journeys) and `test/ridgerace-placed.test.ts` pass.
- `reach` (greedy, 400 steps) reaches 10 of 11 rooms but no ending; every ending is reached by explicit journeys.
- Browser preview: built and served (HTTP 200). **I could not look at it on a screen**, so the page's rendering of the
  foreground, painting kinds for the roof rooms and the Wish row is unchecked. No human play recorded.
- Passing tests do not mean the Race is *satisfying*; the Gap route and attic route differ by one watch, which is
  invisible to a player. The tension is felt only through Fenn's sign three watches before he finishes.

## Incomplete or weak

- Roof rooms have no paintings: the scene kind is read from names ("the roof-garden", "the Minster leads"); nothing
  checked. A painting of a town seen from its roofs is wanted (`doc/design/paintings-needed.md`).
- The 'rowdy' parts are thin: no other runners are modelled (Wickes says "the other runners"; they are only text).
- Jessamy and Pip each have only a few topics; Pip's Wish plea works only through the player's conscience, with no
  later appearance of Pip except the ending texts.
- Not entered, the company can still walk the Ridge and scout (intended), but cannot be told it is out of the Race
  except by the sign at the gable.
- No Deem generator beyond a roll; the names are hand-written.
- Fenn in the taproom does not react once the shutter has opened in the middle of the day except by the endings.
- `e_grounded` and `e_fenn` can hold at once; the engine warns "contested" in tests. `e_grounded` is meant to win
  (written first). An `over` would quiet it.

## Authoring difficulties

1. **A rule's changes do not precede an ending in the same tick.** Fenn's arrival rule asserted the shutter open and an
   ending read in the same tick did not see its own rule's work, so a helped Fenn's door was set by the arrival rule
   itself. A "what the world keeps" test caught it (`j.holds('state','shutter','open')` false at the ending).
2. **`watch(clock)` in an action's changes is read as the action begins, not as its Time ends.** `Set fennAt to
   watch(clock)+3` after a 30-minute act gave Fenn a finish exactly as the act ended. I added the 3 watches by hand.
3. **No way to say "from this place, as the race stands".** A rival's progress is a single number set by rules;
   there is no Route for a runner whose legs depend on state (Route has only fixed legs).
4. **Persuasion that can fail repeatedly but with no new information** is a dice gate. I made the roll-free path
   (learn Abel, learn Fenn, offer to walk him) the main way and left the roll for the ignorant.
5. `Observe … within <site>` worked, but `near` vs `within` for a site's rooms is not stated in the guide.
6. Journey step names for ways are by destination ("To the Minster leads"), so a stair in the yard and a gap on the roof
   read alike to tests.

## Proposed Kyr/Deem improvements

- A `Race`/`Contest` construct: rivals with a pace, legs, a start flag and an arrival that can be delayed or aided.
- `Set x to watch(clock) + N` after a timed act: say which watch is read.
- Ending rules that read the world after the tick's rules.
- A table form for "what stands in the way this time" with its foreshadowing and answers in one place (the four
  hurdles are 12 hand-written blocks).
- `Observe … teaches` in a scene that the room's text is also built from (the window sign is told twice on arrival).

## Registry changes

- `data/adventures/countries.json`: one entry appended (`ridgerace`, south, hills, marker `wickes`). Nothing else global.
