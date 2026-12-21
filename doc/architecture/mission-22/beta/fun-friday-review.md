# Fun Friday, reviewed (23 December, the night before Friday)

The owner, 23 December ([asks/2026-12-23-design-threads.md](asks/2026-12-23-design-threads.md)): "it's Friday tomorrow
so maybe good to review all previous Fun Friday things and think about where they stand". AGENTS.md: "a few charming,
fully playable experience pins (pleasant activities, played through the ordinary interface), not many lifeless ones."
The record of what each pin is lives in [doc/design/fun-fridays.md](../../../design/fun-fridays.md). This review asks
four things of each: does it still pass, can a new life reach it, is it charming as played, and what would make it
better.

**How it was read.** Each of the nineteen specs was run on main (39e401eeb, with the ask's commit) through
`scripts/machine/heavy.sh`, one at a time. Reach was read in three ways:
- the code that writes each pleasure into a world (src/world/region-writer.ts, reference-settlement.ts,
  region-pleasures.ts, region-waterside.ts, region-market.ts, data/imbar/atlas.json, web/scenarios.ts);
- a census of the first country of twelve fresh seeds, the worlds a new life is drawn into (FreshSeeds.referenced:
  ff2 to ff16), listing each settlement's pleasures and its waterside;
- a headless life in s0, the reference game, played to Finnan's house, the window table and the night sky, its
  scene's words and rows read.

## The headline

**Every spec passes, but most of the pleasures are out of a new life's reach.**
- All nineteen specs are green on main: 52 tests, none failing.
- Three pleasures are in the reference game's first town, where every new life begins: Fog at Finnan's fire, the
  antler tavern, and the night sky (anywhere out of doors after dark).
- The green's pool of sixteen and the waterside's three are in the first country's other villages. In twelve fresh
  countries, each of the four villages had three of the pool and 23 of the 48 had a waterside. They lie 5 to 13 cells
  from the first town by road, so a life must open the map to reach them. Nothing leads there: no gold, no lens, and
  nobody in the first town speaks of them.
- Eight live only in Iscoed, the kept world the old walks were written against, which no new life is given (atlas.json:
  "A new life's world is never one of them"). They are the Stone Horn's evening, the point and the seal, Hesper's pump,
  the tinker kit, the fiddle over the settle, the window table, the fox's earth and the letter home. Iscoed is reached
  only by `?world=iscoed`, one of the hidden switches OR-8597 is retiring.
- The rain-gourd's campaign is offered nowhere in the player: it is not in web/scenarios.ts, and the site's front door
  shows only Tethys.

## The table

Reach is that of a new life: **first town** is the reference town every life begins in; **village** is another
settlement of the first country, a map journey away; **Iscoed only** is a kept world no life is given. The time is
the run's wall time on this machine, a world's start included.

| Pleasure | Made | Spec on main (23 Dec) | Reach in ordinary play | Charm as played | To make it better |
|---|---|---|---|---|---|
| **Fog at Finnan's fire** (the window table's game, the arcana) | 28 Nov (OR-155, OR-2531, OR-2582: the owner on cards "in the spectrum game particularly") | fog-in-the-first-town 6/6 (44 s); fog 6/6 (4 s); fog-odds 1/1 (23 s) | **First town, every life.** "You see the cards on the window table" in Finnan's house; its row is among the rest, not the four; seated, the hand's moves are the four | High. "'Best of three tricks. I cheat. Catch me at it, and the trick is yours.'" Caught, "'Fair,' she says"; won, "'Honest,' she says, as if it were a fault." The odds said on each row | A second and a third game worth playing by choice (archaeology I06, OR-6160's row); a hand against a companion; the row drawn forward of an evening |
| **The antler tavern** (a town encounter, batch 1) | 6 Dec (asks/2026-12-06-town-encounters.md: "the tavern as a Fun Friday") | fog-in-the-first-town's tavern case, green | **First town, every life:** asked of Oswy Hart at Finnan's house ("Talk to Oswy Hart" among the four) | High: "The seventeenth isn't delighting nobody"; Bet's "A room, not a forest!"; the room washed green kept; the elk hunt at first light, four days of venison | Little; let the room's look be seen again on a later visit (what the world keeps) |
| **The night sky, watched** | 20 Nov, the first Friday (#266, #114, #97) | night-sky 2/2 (11 s, in Iscoed) | **Everywhere, every life:** "Lie back and watch the sky" in the rest after dark (s0: on the road into Streamhold) | Thin for most lives. A thief in s0 was told "The stars come out one at a time, then all at once. You lie and look." The sign and one's own sign are told only where one of the company reads the stars (NightSkies) | Lines for a life that cannot read the stars (the moon by its phase is known to everyone, and so is the weather); the sky instrument opened from the act (the owner: "does the night sky use our sky instrument?") |
| **The green's pool** (sixteen: pump, fiddle, cards, skittles, dog, hens, tag, bench, needle, puppies, washing song, kite, hopscotch, garland, conkers, the old woman's riddle) | 20 Nov (the owner: "at least a few pleasant activities available in every generated town"); grown to sixteen for variety | pleasures-every-town 2/2 (1 s); pleasures-in-town 1/1 (10 s); the-old-womans-riddle 3/3 (21 s) | **Village:** three on every other settlement's green, none twice in a country while the pool has others; never the first town's (it has none, by the reference game's ruling) | Quietly good: "You sit down by the wall. The dog thinks about it, and then puts its chin on your boot." The riddle is a true engagement (her answers and the ways off) | A lead: a word in the first town about the village, so that a player goes; the woman at the pump and the girl at the nets made people of the town, not prose |
| **Rowing out** | 11–14 Dec (the owner: "at least a few activity/experience pins for fun friday", asks/2026-12-14-perf-pins-intentions.md) | rowing-out 2/2 (3 s, a fragment) | **Village with a waterside:** 23 of 48 in the census; the lender is the town's own waterside worker | Good: the plank that weeps, mist at morning, "The sun goes down behind Lowmouth"; the boat yours after the first loan | The water's kind (sea, lake or river: Communities.water is a yes, so no tide or salt); the fish a thing in the world; not yet played by a person |
| **The chalked riddle** | 11–14 Dec, as above | the-chalked-riddle 4/4 (3 s) | As rowing out | Good: answers chalked alike, the reply a day later by a girl with chalk on her fingers | A second riddle once the first is answered (a running exchange); the girl one of the town's people |
| **Drawing the waterside** | 11–14 Dec, as above | drawing-the-waterside 1/1 (3 s) | As rowing out; the innkeeper's room where the town has one | Good, and the first thing a player makes that the town keeps on its wall | The drawing made from the scene as it was (the hour, the weather, who was on the jetty) |
| **An evening at the Stone Horn** (Hywel's crwth, Gwenllian's bench) | 20 Nov | evening-at-the-inn 4/4 (9 s) | **Iscoed only** (data/scenarios/iscoed-evening, placed only by Iscoed's atlas `goings`) | The best-written of them: the invitation comes unasked, the Salt Road sung in the prose. Thin on a second night | Placed by any generated town with a taproom (a scenario of the generated pool, not Iscoed's alone); a third song, new talk on a second night |
| **The point and the seal** | 20 Nov | the-point-and-the-seal 3/3 (22 s) | **Iscoed only** (iscoed-shore) | High: "oh, it's you", the seal nearer the next time | The same: placed at any coastal village; the weather read (the walk reads only the hour) |
| **Hesper Lowe's pump** | 20 Nov, the first pin | hesper-pump 1/1 (10 s) | **Iscoed only**; its shape lives on in the pool's pump | Good: "It is only all of them together that is clever" | Nothing alone: the tinker kit's Porthalen case covers Hesper's pump (below) |
| **The tinker kit** (a travelling tinker, an apprentice, a guild master, a resident) | 20 Nov (the coordinator's kit, doc/history/design/fun-fridays-tinker-kit.md (archived: docs-archive-2026-12-28)) | tinker-kit 6/6 (49 s) | **Iscoed only:** the kit is placed by Iscoed's atlas `kits` | Mixed: the master and the apprentice are good; the travelling tinker's lines are the profession's (the record calls it the weakest) | Placed by the generated atlas in any country with a tinker; the travelling tinker given a voice of his own |
| **The fiddle over the settle** | 20 Nov | the-fiddle 1/1 (9 s) | **Iscoed only:** neighbours.kyrt's first-town taproom, which the reference town replaced; its kin is the pool's fiddle on the green | Good: "like a goose", then the tune; the boy whistles it with your wrong note | Folded into the pool's fiddle; its spec then proves the pool's |
| **The window table** (Morwen Ashlock's first hand) | 20 Nov (playing cards, #40); made an engagement 21 Nov (OR-174) | the-window-table 3/3 (34 s) | **Iscoed only;** the same Morwen and her game are Fog at Finnan's fire in every life | Superseded by Fog as played | Move its two cases Fog's specs lack (walked out on and remembered; a caught cheat never dealt in again) onto the s0 table, then retire it |
| **The fox's earth** | 20 Nov (watching wild animals, #90) | the-fox-earth 1/1 (11 s) | **Iscoed only:** the first town's hill path (RegionOutskirts), which the reference town has none of | Good: the vixen who decides you are a stone | A fox as a creature of the woods (natural history places it); the old woods beside the reference town are where it belongs |
| **A letter home** | 20 Nov; its answer from the character's own people, 21 Nov | a-letter-home 2/2 (30 s) | **Iscoed only, in effect.** A market town's scrivener's, and none of the twelve fresh first countries has a market town besides the reference town, which keeps no scrivener | High: home named without being seen ("the goat, the sister, the snow on the top field") | A scrivener (or a carrier) reachable from the reference town: the shrine's keeper or Finnan writing it, the carrier on the landing's boat |
| **The rain-gourd at Palla** | 24 Nov (the owner's nine tropics paintings) | the-rain-gourd 3/3 (5 s) | **Nowhere in the player:** its campaign is in no list and at no door | High: an errand nobody pays for; the turtle in the cove when the rain comes | A way in: a world door, or the island as a voyage's destination from the landing |

## Notes

- **Fog at Finnan's fire** is the one pleasure that is a real game, and it is in every life. Its words are the best
  of the set. It sits in the rest of Finnan's rows, behind "Ask Finnan about the old woods", Thea and Garrick, so a
  player in a hurry for the deep may never sit down. That is right for a pleasure: invitation, not inventory. Its
  weakness is the second game (archaeology I06).
- **The antler tavern** is the best-placed: it is found by asking, it ends in a room the world keeps, and it leads to
  a hunt that feeds the company. It is a pleasure that pays in rations, a small grounded reason to come back.
- **The night sky** has the widest reach and the thinnest telling. A life that cannot read the stars is told only the
  stars coming out. The moon is in the frame ("Sky: An old crescent moon") but not in the telling.
- **The green's pool and the waterside** are the most numerous and the least visited. They are charming in a line or
  two, and each answers the player's return. But they are a map journey from the reference town, and nothing gives a
  player grounds to make it: "a specific question about the world is offered only on grounds the character has". The
  pool's sixteen are well spread (in the census, the fiddle and cards 11 towns each, hopscotch 6).
- **The Iscoed eight** are the first Friday's work, written when the first town was Porthalen. When every new life
  moved to the reference game (25 November), they stayed behind in a kept world. They are not lifeless: their specs
  pass and their words are good. They are unreached, the condition AGENTS.md's "never left to rot" warns against. The
  evening at the Stone Horn and the point and the seal are situation modules placed by a scenario, so the cheapest
  rescue is to let generated towns place them, not to move them by hand.
- **Duplication.** Three specs prove shapes that others prove:
  - hesper-pump.test.ts proves the pump that tinker-kit's Porthalen case also plays;
  - the-window-table proves Morwen's game, which Fog now plays in every life;
  - the-fiddle proves the taproom's fiddle, which the pool's fiddle on the green carries on.
- **Spec cost.** The Iscoed eight start a whole kept world each: about 175 s of the 300 s this review spent running
  them. The waterside's fragments take 3 s each.
- **Light and sound magic** (12 December, "the owner's Fun Friday light and sound magic") is not a pleasure pin. Its
  rows are OR-8334, OR-8348 and OR-8573, and its labyrinth is proved in test/small/two-sense-labyrinth. It is the
  method the owner asked to generalise on 23 December (OR-9691).

## Recommendation

**Polish this Friday, in this order:**

1. **The night sky, for every life.** It has the widest reach and the cheapest fix. Write lines for a life that cannot
   read the stars, from what anyone can see: the moon by its phase, the weather, a shooting star on a drawn night,
   and the town's lights or the woods' dark by where one lies. Let the act open the sky instrument, as the stars page
   does at creation. Acceptance: the s0 thief's sky told by the moon and the weather, and its pin played in s0, not
   Iscoed. Data and one voice context, no new mechanism.
2. **Fog's second game.** It is the only pleasure-game in the reference town, and the best written. Archaeology I06
   asks for a game "worth playing again". Fold in the window table's two missing endings (walked out on and
   remembered; a caught cheat never dealt in again), then give a second sitting something new: Morwen's Fool staked
   already exists, and a hand against Thea once she has joined would be a third. Acceptance: the window table's cases
   proved on the s0 table, and that pin retired.
3. **A grounded lead to one village's pleasures.** Let Finnan, or the landing, speak of the village with the boats (a
   waterside, the boat lent, the chalked riddle), so that a life has a reason to open the map for something that is
   not a fight. Acceptance: a fresh-seed walk from the first town to a waterside village, led by something said, with
   the boat lent and rowed. This also moves the waterside trio from "not yet played by a person" to played.

**Retire** none of the pleasures. Each is charming enough to keep, and the owner's ruling is to decompose and
integrate, never to let material rot. Retire three specs once their cases are carried (the lead's judgment and the
REVERTS_OK gate, never to hide a red):
- **test/hesper-pump.test.ts:** its pump is tinker-kit's Porthalen case. Carry its return visit ("Two children hang
  their whole weight") into that case first.
- **the-window-table:** after its two cases move onto Fog (item 2).
- **the-fiddle:** after the pool's fiddle gets a spec of its own on a generated green.

**Later, not this Friday:** let generated towns place the evening at the inn and the point and the seal (the pool's
scenarios, not Iscoed's atlas alone); give the rain-gourd a door or a voyage; and let a fox of the old woods be watched
at the reference town's edge. Each reaches a new life with material that is already written and already passes.
