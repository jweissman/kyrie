# The Night of the Glassfall: friction

## Creative intent

A wonder-tranche (`suggest adventure` reported wonder 0 of 45) that is also a small human drama. Every thirty-one years
the wind off the Strewnfield's Room of glass lets down a Fall over Cullet's Catchfield: thread and bead, humming. Each
bead holds a voice spoken on that field the last time, and drops again at the stone where it was said. A gaffer born in
the last Fall, Holin Kettle, wants his mother's words; a collector from the Rì's Cabinet wants the same bead for the
singer she was; the alderman who held the lamp that night has spent thirty-one years not hearing his own. Over it all:
the Stand (visitors sold seats in the open), a deaf lens-grinder who hears glass with her jaw, and a child who has to say
something to the sky that her forty-one-year-old self will be glad of.

Lore touched: the Strewnfield's Room of glass (`strewnfield` country, House That Grows), the Rì's court at Dun Rì. No
ledger, no ancient obligation, no bureaucracy.

## What works

- **The night itself.** Midnight to two is a clocked set-piece (watch 96 to 108). Under felt, the player hears the dead
  of the last Fall come down round them (a cow argued over, a name said twice like a key). In the open it kills: a
  rule strikes a hazard each watch and a company that ignores Dame Isaut dies (`Ending cut`).
- **One felt, three uses.** The only felt is one bolt: hood yourself (and see the Fall, and be able to rescue Nim), hang
  it on the Stand (and save thirty visitors), or neither. Maugh can also be argued into striking the Stand (a roll,
  `unlikely`). Choosing the visitors means watching from below.
- **The bead as a shared object.** The same bead is the gaffer's mother, the collector's quest and the alderman's
  shame; the player hears it first and decides who gets it: Holin (`The Ninth Stone`), the Cabinet (`The Cabinet`,
  300 crowns), or no one (`What Fell at Nine`). With nets spread it is whole; without, shards (`Fragments`), a
  deliberately lesser but not wasted outcome.
- **Whose lamp it was.** Telling Holin who held the lamp is a separate choice; `Two Stones` needs it plus Maugh having
  heard his own bead.
- **Nim's errand.** What the player suggested to Nim at noon decides what she says at midnight, and she runs onto the
  field unless sheltered. A player below sees only an empty place on the bench and Tibyl's face.
- **Deem:** `beads()` is `(4d6) + 20` rolled at install and told in the gathering. This is the only use; the story did
  not need more, and I did not force it.

## Verification

- `bin/kyrie verify glassfall`: compiled clean (2 advisories: two actions that only tell), names free (first name
  "Alderman" advisory), 21 journey tests pass, reach rooms 6/6, topics 17/31, acts 4/16.
- `reach` ends by *cut* and *cellar* only: the greedy curious player never hoods, never spreads nets. Everything
  after the Fall is proven by explicit journeys in `test/glassfall.test.ts`, not exploration: Two Stones, The Ninth
  Stone, The Cabinet, Fragments, What Fell at Nine, Strangers' Voices, Under Felt, Cut, the cellar, Tibyl's bead,
  Dorrit hearing it, the Stand covered or cut, Nim rescued or cut.
- `voice repeats`: five phrases repeat ("the bead from the ninth stone", "between your back teeth"), all structural
  action labels. I left them.
- `bin/kyrie preview` builds and the page returns 200. **I did not see the page rendered or play it as a human**, so
  "human play: none". The prose was read on the terminal only.
- Passing is not satisfying. Things I would want a person to judge: whether the single day is too long (waiting is by
  "Wait an hour" to reach midnight; the 16 hours before the Fall have no pressure beyond the one felt), and whether Holin's
  scene reads as earned.

## Incomplete or weak

- **Pacing before midnight.** There is no deadline, only the clock. A player can do everything in the first hour and
  then press Wait nine times. The Fall wants an approach (dusk gathering, the Stand filling) that the engine gave me no
  cheap way to stage; `Observe` at hours would have meant ten more rules.
- **Dorrit's compromise is thin.** Holin keeps the bead, so the "Holin lets her hear it" scene is told, not played; the
  bead is not moved. A shared-bead state (heard-by set) would be more honest.
- **Dying on the field is easy to avoid and abrupt.** The hazard is a rule striking each watch (see below); the `cut`
  ending is a short epilogue. No one else is cut on the page except the Stand, which is a line of text.
- **Tibyl's felt price** (8 crowns) is cheap against the starting 14, so the felt is never really a purchase.
- **Fragments, Strangers' Voices** are thin endings by design; nobody in them has a scene.
- Two inert actions (`hear_sark`, `hear_haul`) only tell. Fine as set-pieces; lint advises.
- The Stand's visitors are a crowd with no individual; the consequence is told in Dame Isaut's count.
- Not placed in `countries.json`; `placed.json` is written but the adventure is not wired into the generated world.

## Authoring difficulties

- **A `Thing ... Hurts with` hazard did not strike a company waiting in a room.** The guide says "a thing hurts whoever
  crosses it"; mine sat `at` a room and never hurt anyone while the company stood there. I used a rule that asserts
  `strikes(glass_cut, party)` each watch. It works, but nothing in the guide says a room-bound standing hazard is
  rule-driven; it took a play-through to find out.
- **`Assert ... when`** is not Kyr (I tried it); effects are conditional only with `If`.
- **Names:** `Pellam`, `Peverell`, `Vail` and `Fenwick` were taken after I had written them, and `fallen`, `cellar` and
  `stand` were taken by canon queries, entities and rule parameters. `bin/kyrie names` is right to run before writing;
  I ran it for some names and not all.
- **`Manner`** has a closed list (proud, grim, cheerful, acerbic, compassionate, stoic, jovial); I wrote four
  that were not on it. The error is good, but the list should be in the scaffold's NOTES.
- **Observe order:** `as sound` comes before `when`. The parse error pointed at the right column but not the rule.
- **Ending order** needs `over a, b, c` chains for any ladder of fallbacks; the journey's "held at once" warnings were
  helpful and I silenced them rather than rewrite five conditions.
- **A person cannot stay with the player at a Fall.** There is no way for a companion to share a felt; I wrote it as
  Nim-only.

## Proposed Kyr/Deem improvements

1. `Hurts with` (or a sibling) for a *room* in a dangerous state: "whoever is here when it holds", per watch.
2. A `Moment` or `Hour` construct for a clocked set-piece (`Scene fall from watch 96 to 108 at catch { ... }`) so
   the cell of states, rules and observations around one hour is one declaration.
3. A shared-object state for items that several people may hear in turn (loaned, not given): a `Lend` action.
4. A Deem table for voices: the net-full of strangers' beads could draw a sentence each from a table (a farmer, a
   child, a boast), so that `hear_haul` is not one line. I wanted this most.
5. `bin/kyrie new` NOTES should list the `Manner` values and the `Observe ... as sound when` order.
