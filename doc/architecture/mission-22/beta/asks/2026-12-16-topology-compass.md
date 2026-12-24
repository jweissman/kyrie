# The owner, 16 December (r4, morning): topology for authors, the hex's places, and the compass as an instrument

Verbatim:

> Okay, I couldn't reproduce the hang after create so maybe it was something weirdly specific? But I guess one thought that occurs to me is about geometry and topology; a few things --
> - We really should not offer geometric coordinates to adventure authors. They should only care about toplogical connectivity and depth below ground. Depth below ground _may_ take a number but perhaps you should specifically have to put in certain kinds of architectural components (stairs, ladder etc) so that we can track floors cleanly. In any case we shouldn't be able to jump from level 1 to level 4 as I just saw in the game
> - In general if you're above ground and 'outside' you should be able to navigate between adjacent POIs in the hex. In a POI there may be buildings, people, objects, interactions, events etc. Travel between in-hex POIs is denominated in minutes (maybe seconds sometimes). In general it costs no time to enter/exit a building unless it is contested.
> - Visualize the hex level view, with all major accessible outdoor POIs and their connectivities visible. In a complex POI with lots of internal structure, the hex-level view may be replaced by a 'structure' or 'area' view (a city, a dungeon, an academy, a temple complex) which ideally is an architectural cutaway showing POIs and connectivity.
> - The compass should be an _instrument_. When activated it doesn't just highlight 'ways' in the top-four, it surfaces the local hex map with its POIs and permits directly pointing at a destination and traveling there. It also points outdoors if you're in a deep structure, but not through a 'labyrinth' (ie there is some upper limit on calculation/pathfinding)

## Filed

- OR-9201 (P1, defect): a way down from the first level to the fourth, seen in play.
- OR-9202 (direction, language): authors give topology and depth below ground, never coordinates; a floor changes only by
  an architectural component (stair, ladder, shaft); measured on 21 Dec: 2,499 `Place … at x, y` lines in data/, a
  ratchet that only falls.
- OR-9203 (direction): above ground, outside, the hex's adjacent places walked between in minutes (or seconds); entering
  or leaving a building takes no time unless contested.
- OR-9204 (direction, page): the hex view (the major outdoor places and how they connect), and for a complex place a
  structure view, an architectural cutaway of its places and connections.
- OR-9205 (direction, page and engine): the compass an instrument: it surfaces the local hex map with its places, a
  destination pointed at and travelled to; from deep in a structure it points outdoors, within a pathfinding bound (no
  way through a labyrinth).

## The lead's reading

They agree with standing rulings: the map is an in-world instrument; ways to another hex only on the map; "a middle
scale inside a hex" (directions kept whole); one place, many entries and depth within it (compactification). The
compass is today the places lens's mark (Surfaces, SceneRail.Compass); OR-9205 makes that mark open an instrument
rather than a list. Order: OR-9201 to the defects stream now; OR-9202 begins as a lint ratchet beside OR-5201 (the
language's closure), the depth rule first (no way skips a floor), coordinates retired adventure by adventure; OR-9203
to OR-9205 designed as one instrument (doc/design) before any page work, after the review's items 1–4.
