# The Seventh Dark: friction

## Creative intent
The census found no adventure of wonder (0 of 41) and many of ledgers and bells. This is a night of wonder: a village
puts out every light so that moths can rise from a meadow of lilies, and the blind lead the sighted through it. Four
people hold a light for reasons of their own (a drunk-proof cellar lantern, a herald's candle, a lamp-maker's
daughter's unquenchable lamps, a mother's lamp that her blind son cannot see). The story is in
doc/adventures/seventhdark/story.md (archived: docs-prune-2026-12-28).
Ties to the world: Dun Rì's dead sovereign (the herald's funeral oil, the regency, the Ash at the south road).
Ilsabet says the Ash "counts what is left in the dark".

## What works
- The day is quiet talk; the night is sensory. The dark meadow is `lightless`, so the page itself says "Without a
  light you can see nothing here", the leadsman's act is the one safe way over the Ditch, and the lilies' opening
  lifts the dark for real.
- Endings read the world: seven, from what was done to four lights, the cutters, the Warden and Cressida.
- The surprise is Cressida's unquenchable lamps drowned in the mere (a thing "that cannot be done to a lamp") and the
  moment she must describe it to a woman who has never seen.
- Deem: the night's temper, `(1d4)`: still, wind (a muffled lamp is far likelier to leak), mist, dew (the lilies
  open an hour early). It changes risk, not just prose. Honest limit: only wind and dew change play; still and mist
  are prose.

## Verification
Compiles; lint 0 errors; 11 journey tests pass (the best night, the stubble, the scattering, Mattock leading the
cutters astray, the quiet meadow, Ditch, trust gates). `verify` holds. `reach` (greedy) hits two endings and 21/27
topics; the rest are held by the journeys. `preview` served and built with 0 findings; **no one looked at it in a
browser and no human played it**, so "passes" is not "satisfying". Not read aloud by anyone but its author.

## Incomplete
- `drowned_lamps` and `column_gleaned` have no journey of their own (no test of "drowned, not gleaned").
- Muffling with felt is a dice gamble, untested by seed. The mist temper does nothing mechanical.
- A leaking company candle is read only in Selve's open places; indoors it is ignored.
- No Ash-count staging, no `after` talk in countries.json, no paintings requested.
- Endings repeat a few phrases (voice repeats: "in the sixth the regency's clerks", "sleeps with her door open").
- The scatter and stubble endings are immediate; a player who breaks the dark cannot attempt a repair.

## Authoring difficulties
- A Change's `when ... "reason"` text is told as scene prose all the time, not beside the act, so I removed the reasons.
- Reserved words as state names (`opening`, `spent`) fail at load with a good message.
- `at(party, selve)` is false for a settlement; the Dimming chapter silently never fired until I used `been`.
- `>place` cannot take a hazard way ("risk the drainage ditch"); a step needs the label.
- A wait can reach an ending mid-test and the next step's "No way on" error does not say so.
- Day 1 begins at 08:00 and `hour(clock)` reads 0 before the first tick; this is documented but easy to miss.

## Proposed improvements
- Kyr: `Change ... unless` with a reason shown only when the act is hovered; a `Light` concept (lit/out states with
  one `lightBurns()` query) for the many adventures that guard a dark.
- Journey: name the ending reached when a step fails after play has stopped.
- Deem: draw a *temper* table once per night for all adventures with a clock (still, wind, mist, dew).

## Integrated (29 November, integrate-1129)
- Placed: a province of the first country, to the west on meadow and fen (the Selve country, its marker Ilsabet), after
  the others so that no way in moves; never within four hexes of the first town (test/seventhdark-placed).
- Mended: its pitch said the template's words, and says its own; eight talks whose words were all they did teach what
  they tell (the Notes); Ilsabet, told what still burns, sees to Notler's candle herself, as she says; the drowned
  lamps and the gleaning each have a journey.
- Its prose cut to one fact a sentence; its labels unchanged. Its `as sound` and `as felt` kept for lang-46's
  conversion to `by sound` and `by touch`.
- A witness for the Empty Seat: Ilsabet Quard, once she has told you which Dimmings failed.
- Carried into the registers: OR-4143 (its thin parts), OR-4144 (its Kyr, Deem and journey proposals), OR-4145 (a kit
  from it: the kept abstention).
