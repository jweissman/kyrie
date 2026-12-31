# A pattern language for architecture (30 December 2026)

For whoever writes a place in Deem, or builds the words to write one with. The rulings are DR-670 to DR-672. It goes on
from [Structures by principle](2026-12-30-structures-by-principle.md), which says how one building is told from another;
this page says how buildings are written, joined into greater ones, and changed by time.

**In short: a pattern is a Deem template that also says what it gives, what it wants, and how it stands.** The joining
is most of the way there already in the words of `src/topology/place-forms.ts`. Six more words carry a castle, an abbey,
a campus, a walled town and a deep, each from one small file. All of it has been tried on the real engine's plans,
outside the game. Nothing here can be played yet.

## What a pattern says

| It says | For a cloister | Where it is written |
|---|---|---|
| What it is for | Quiet, and a dry way round to everything a day needs | The template's note |
| What it helps complete | An abbey; a college | The templates that call it |
| What completes it | The refectory, the dorter, the shrine, the garden | The templates it calls |
| Its shape in words | Four walks in a ring, a range on each | `back`, `hub`, `at` |
| Its ports: where others may join it | The door to the court; the way to the infirmary | `port` |
| Who may be there | Household; the shrine off it, guarded | `realm` |
| What its rooms give and want | The hall wants food within three ways | A table, by tradition |
| How it stands | Walks about open ground, ranges with their backs outward | To be added (OR-13991) |
| What time does to it | The garden goes wild first; the walks lose their roofs | The events, by role |

Alexander's *A Pattern Language* is the model: each of its patterns names the larger ones it helps to complete and the
smaller ones that complete it. Nearest to our need are *Circulation Realms*, *Intimacy Gradient*, *Entrance Transition*,
*Main Gateways*, *Courtyards Which Live*, *Building Complex* and *Secret Place*. Two others stand behind it: Dormans,
who draws a mission first and a space to hold it second; and Hillier and Hanson's *The Social Logic of Space*, which
reads a building by how many doors deep each room lies. All three are named from memory and were not looked up tonight.

## Nine primitives, in words we have

| Primitive | Word | What it does to somebody walking it |
|---|---|---|
| Spine | `path` | Draws them on |
| Circuit | `back`, `split` | They come home another way |
| Hub | `hub` | They choose, and know where the middle is |
| Branch | `hub` with long arms, `behind` | They go in knowing they must come out |
| Braid | `split` of many, joined at the end | Two roads to one place, each at its own price |
| Enclosure | `realm`, `gate` | They are let in, or are not |
| Lattice | `way`, `join` | Any way is as good as another |
| Stack | `down`, `up` | They know how far in they are |
| Constellation | `hub` with ways that take time | Each place is an errand of its own |

## Six new words

| Word | What it does |
|---|---|
| `realm(name, access, …)` | These places are one, and for these people: public, guests, household, guarded, secret. Realms lie within realms |
| `port(name, where, …)` | This room is where others may join |
| `join(way, 'hall.serve', 'kitchen.dish', …)` | Joins two parts by their ports. A part keeps its inside to itself |
| `up(way, …)` | A stack that rises, as `down` sinks |
| `built(tradition, …)` | Refuses the draw where a room goes without what its tradition says it must have |
| `after(event, …)` | The same place when this has happened to it. Events follow one another |

There is no language apart from Deem. These are functions beside `path` and `hub`, and a pattern is a template like
another.

**Realms also order what a player is offered.** At the gate they choose among the court, the great hall and the way out;
in the court, among what opens on it; and Back goes to the realm about this one. In four of the five kinds tried, 93 to
99 places in a hundred have four ways out or fewer, so the menu of four (DR-267) is nearly always enough. The rest are
wards, squares and greens, which want their realms.

## What a room gives and what it wants

This is the most useful thing the trial found. A table says what each room gives, and what each cannot do without and
how far off that may be:

- a hall wants food within three ways, and a kitchen water and stores within two;
- in the old rite a shrine wants its founder within one; for the march lords a lord's room wants a chapel at the door;
- a town's church wants its dead within two.

The table is `data/generation/traditions.json`. Beside how near a thing must be it says how it lies: beneath, above, passed
on the way in, on a way round or on none; and a tradition's first wants are of the room a place is for, whatever that is (DR-654). So two traditions build
a shrine, a hall and a library of the same rooms, and are told apart by the plan alone
(`doc/authoring/examples/two-traditions.json`).

It does four things.

1. **It finds our mistakes.** It refused three of my own designs: a lord's room without a chapel, an inn's stable
   without stores, and a hall underground with nothing to eat.
2. **It answers the questions a castle asks.** Cut off, the keep has watch, stores, food, water and rite. Food reaches
   the bailey's table by two ways.
3. **It reads a ruin.** Take the whole abbey, bring the hill down on the founder's chamber, and the table says: this
   shrine is of the old rite, and has no founder within one way of it. Something is behind that wall, or under that
   floor.
4. **It gives a player who has learnt it something to act on.** They have seen two shrines of the old rite. They dig
   under the third.

Over 200 abbeys and each of six histories, every such reading was right, and it named the very room beside which the
lost one lay. That is so by construction, since the table holds when the place is made; it is no proof that a player
would see it. That is to be tried on people.

## Five compositions

Each was drawn over 200 keys by the engine's own reader and checked by its own checks. None was wrong and none had to be
drawn again; each takes 5 to 7 thousandths of a second.

| Kind | Rooms | Different plans in 200 | What orders it |
|---|---|---|---|
| Castle: keep and bailey, ringwork, or a ridge | 36–55 | 196 | Gate, bailey, keep, each harder to come to; a hidden way out of the stores |
| Abbey | 29–44 | 172 | Court, cloister, shrine: from the world inward |
| Academy of three or four colleges | 41–47 | 172 | Colleges on a common walk, a green or a stack, each whole in itself |
| Walled town: of a road, a market or a fortress | 32–50 | 177 | Gate, square, then quarters: each with work, a well and houses |
| A deep of several peoples | 27–37 | 143 | Strata, the oldest lowest; three ways in, and short ways to be opened from within |

**The first try gave 200 castles of one plan.** Changing the rooms does not change the kind. A kind needs several ground
plans, and slots that may be left empty.

## How a pattern stands

Drawn by the layout we have, a castle looked like a dungeon: rooms on corridors. The layout knew what was joined to
what. It did not know that a ward is open ground with ranges against it.

A second layout, made for the trial, was told five things:

- rooms that open on one another share a wall;
- a court or a ward is as large as all that opens on it needs;
- a room still owed others is left ground for them;
- a castle or a town has one wall about it, and its gatehouse stands on that wall;
- a corridor is the last resort.

The same plans then looked like an abbey, a campus, a castle and a town. Of 24 places tried, 23 could be stood up. In
those, the open floor of each drawing was walked and set against the plan: 896 of 917 ways on the ground floor were
drawn true. Five of the 21 missed are the castles' hidden ways, which are not to be shown; the other sixteen are faults
of the layout, and four drawings have a passage that cuts through a third room. So this is a sketch to build from, and
would not pass DR-668.

What is still poor in it: every town and castle has the same square wall; a motte and a ridge do not look like
themselves; a town wants the houses nobody goes into; stairs do not yet come up where they went down.

## What time does

**Do the events change the plan, or only the picture?** Both, now, and the difference matters. In the first sheet of one
shrine through eight events they changed the prototype's own record, and no plan of the engine's. In this trial they
change the engine's plan itself: rooms are lost, ways are shut or opened, uses change, and the picture is drawn from
what is left. Each room keeps its name through all of it. Neither is in the game.

| Event | What it changes | How it is told afterwards |
|---|---|---|
| Built | Everything | The tradition's own order |
| Added to | A new part, joined by one door | Two traditions in one place |
| Put to another use | A room's use; it keeps the first | An altar niche in a granary |
| Parted | One room made two, its doors shared out | A window with half its arch |
| Joined | Two buildings made one | A wall too thick to be inside |
| Fortified, and held | All ways in but one walled, and that one watched | Blocked doors |
| Burned | What was of wood is lost | Soot, and stone standing alone |
| Drowned | Low rooms lost, others gone by boat | A water line |
| Fallen | A room lost; a crack opens between its neighbours | A door on nothing |
| Left | Locks fail, stores go | Dust, and what nobody would carry |
| Overgrown | The gate is shut, other ways in are opened | Trees where the roof was |
| Robbed of its stone | Outer walls go first, and rooms lie open | A barn near by, too fine for a barn |
| Dug out, or restored | A lost room is found, a shut way opened | Spoil heaps, new timber |

Ten are written and tried. Added to and joined are one event in the trial; built is the making itself; robbed of its
stone is not written.

**Some of these should be the player's own.** To dig, to open, to hold, to flood and to mend are the same changes to the
same plan, and the world keeps them (DR-045).

One abbey was taken through six states: made; burned from the dorter; left to the wood; held by soldiers with the court
for a store; the hill down on the founder; and somebody digging beneath the shrine. Its ground was planned once, from
every room it ever had, so that each stands in one place throughout.

## A deep that is come back to

Regions, each with a people, a tradition and a use, and a frontier between any two: a door both sides guard, a flooded
stair, a hall nobody holds. Several ways in from the land, and short ways opened from within, so that a second visit
starts somewhere else. Tonight's deep has the regions, the ways in and the short ways. The frontiers are named and are
not yet anything in play, and a visit leaves no mark.

## What to look for in a plan

- How many doors deep each room lies, and whether what is most guarded is also deepest.
- Which rooms have others that can be come to only through them.
- Whether an inner realm can live when it is cut off.
- Whether food and servants have a way of their own.
- Whether anything open lies behind something shut. The trial found two kinds of place where it does: bridges and
  ditches within the bailey, and caches behind a shrine. In both the realm was not said. It is now, and a draw with
  either fault is refused (DR-653).

## In what order

1. The six words, in `src/topology`, with the table of what rooms give and want (OR-13990, OR-13992). The words are
   there, and the five kinds with a first table are `doc/authoring/examples/patterns.json`.
2. Parts that say how they stand, in the layout, held to DR-668 (OR-13991).
3. One of these in the world, near the first town's hex or in it: the abbey, whole in one country and a ruin in another,
   so that the one teaches the other (OR-13993, OR-13986).
4. The events in the world's own time, and the player's hand in them (OR-13994).
5. A deep with frontiers (OR-13995).
