# The Eyes of Emrys: friction

## Creative intent
A face a hundred and forty feet high is cut into a cliff; the eyes are the last work, and where they look is the
player's call. The Rì Emrys asked for "someone who is listening"; the Llys's drawing wants a sentry. The hewers have
each cut one private dead face into the stone. Climbing the Face (nose ladders, the Ear as taproom, the lip ledge)
is how you learn whose faces they are, and the left eye socket shows what the Face would look at. Not a ledger, a
bounded custom or a bureaucratic mystery: a trade (hewing), a place you climb, and a judgment about a gaze.

## What works (tested)
- Eleven specs, all passing (`bin/kyrie test brede`): one walk to each of the five endings (road, listening,
  asleep, squint, one eye shut), the letter route to the Bard, and the Sergeant route to the Bard.
- Two independent ways to move the Bard (first Master's letter found in the socket; or Nesta's word plus the Sergeant's
  countersignature), which change what the Llys does afterwards.
- Doing nothing is a real ending: Wenna cuts the drawings at dawn on day 3.
- Mixed cuts (you cut one eye, Wenna the other at dawn) produce the squint and the wink.
- `verify`: compiled, lint clean, names free, tests 11/11. `reach` (greedy) saw 23/26 topics, all rooms, e_road only.

## Not proven / incomplete
- Nobody has played it. Passing tests are not satisfying play. The last hour (waiting for dawn once both eyes are
  cut) is thin: ending text carries the drama that a staged dawn scene with the Bard should.
- Unreached by exploration and only partly by my walks: n_read (Nesta hears the letter), the Wenna "shut"/"road" picks,
  cutting the left eye level or lowered by the player's own hand, the goat path (hidden until Senna mentions it).
- Browser `preview` booted (HTTP 200, 0 findings) but I did not look at the pages, so painting fit of "the left eye"
  and "the taproom in the Ear" is unchecked.
- Not placed in data/adventures/countries.json (a global registry I was told to leave alone), so it has no road
  from generated worlds yet; it plays from its own campaign only.
- Prose still carries lint advice (long clause-chains in a few descriptions and Wenna's dialogue); the repeats check
  reports 10 minor repeats (the dawn deadline is stated four times; two ending lines reuse wording).
- The twelve-ish people are a mix; Senna's "goat path" shortcut is of modest value.

## Authoring difficulties
- Scene ids and state names share a namespace with places: a thing's state named `road` collided with the place `road`
  (error points at the scene file's line, not the state). Renamed states to level/lowered.
- `THING … on X` means a passage, `at X` a place; "Unknown beside anchor" does not say that.
- `carries(actor, kind)` is refused for kinds; `holding` is right, but only the error says so.
- An `itemkind` entity is accepted by lint and fails at runtime when given ("Unknown item definition"); `Kind … is document` is needed.
- One Module per spec file, learned by a parse error. A source order quirk hid nothing, but the first error suggested otherwise.
- Calling "rogue" is refused; it is "thief". Manner "haughty" is refused (fixed list).
- A scene move of the company (`(party to left_eye)`) is easy to forget; the person moves alone otherwise.

## Deem
Not used. Module-local Deem tables exist only for goings-on (no authored adventure has a `generation` block) and
the trail itself calls module-local generation unbuilt (AUT-25). I did not invent a workaround.

## Proposed Kyr/Deem improvements
- Lint an `itemkind` that is `Give`n without a catalog Kind.
- Report state/place id collisions at the state's line, naming both.
- A way to stage a timed climax (dawn scene with present people) without moving every person by hand.
- A scene-level `(party and person to X)` for walking somewhere together.
- A small authored-adventure Deem hook, e.g. drawing the village's remarks about the Face by keyed draw.
