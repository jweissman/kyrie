# Reach: every adventure's way in within the home hex

21 December 2026. The reach helper, on OR-8125 (the owner, 21 December: "not only don't _exclude_ the adventures,
but _include_ them into the world -- make them accessible ... (compactification, hex map etc)"). Every adventure stays
installed; nothing here removes one.

## The census before

`bun scripts/adventure-census.ts` (the countries drawn, no world built), on main at 0ad01a74d:

| seed | corpus | placed | inHex | near (≤2 hexes) | findable | open at once |
|---|---:|---:|---:|---:|---:|---:|
| s0 | 59 | 59 | 0 | 3 | 59 | 1 |
| s4 | 59 | 59 | 0 | 5 | 59 | 1 |
| s7 | 59 | 59 | 0 | 5 | 59 | 1 |

- **Placed:** every adventure is a province of the first country, its way in a gate on a hex of the country's land
  (Provinces.situate, Gates.make), the late ones at least four hexes out (Provinces.apart).
- **Findable:** the first town gives a lead to each, one at a time after the first return, nearest first
  (RegionGates.leads; notice.kyrt's returnlead). Its aim was the gate, 3 to 18 hexes off, across the map.
- **Absent as the world starts** (test/aims-across-the-hex, adventure-census.s0.absent): 59 of 59.
- **Entered by a led life:** the walked census (test/adventures-entered, night; 200 moves of a commoner ranger and a hero
  warrior a seed) read s0 0, s4 0, s7 1 on 10 December. The world gate's "10. Authored adventures the five-expedition
  lives enter" reads 6 (of nine possible: three leads a life on s0, s4, s7), its walk 16 steps a lead
  (scripts/quantity/provinces.ts).

## The design

One mechanism for all 59, no per-adventure edit.

- **A way in within the hex.** Each province the reference town leads to has a place of the town's wild, `way_<id>`
  ("the way to Merrowdale"), a room of the wild `{t}_wood`, written as the world is made and fixed from then. It is
  placed by topology alone: no coordinates (OR-9202). It joins one of the wild's three open places, known from the
  first in every archetype (forest, coast, fen, fell):
  - wet or wooded country (marsh, forest) off the ride;
  - high country (mountain, frost) off the clearing;
  - open country (hills, desert) and a shore off the edge.
- **Hidden until found.** The track to it (`way_<id>_track`, "the north track toward Merrowdale") is hidden until
  `way_<id>_known`. The town's lead teaches it: the sign seen on the green, asked of one of the town's three, on grounds
  the character has (something seen). The jobs are uncovered by investigation, never listed; nothing of it shows before
  the first return.
- **Entered at either way in.** The lead's aim leads to the way within the hex. Frontier installs the adventure when the
  company stands at either its gate or its way (Frontier.gate), with the road on into it from each that the world holds.
  The gates stay on the country's land for the world map.
- **A lead reached at either.** The next lead's sign, the topic and the aim read `been` at the gate or the way.
- **The surface stays thin.** A revealed track is one more way out of one of the wild's places, one at a time, as the
  leads come. The town and the first dungeon are unchanged.

## The census after

| seed | corpus | placed | inHex | near | findable | open at once |
|---|---:|---:|---:|---:|---:|---:|
| s0 | 59 | 59 | **59** | **59** | 59 | 1 |
| s4 | 59 | 59 | **59** | **59** | 59 | 1 |
| s7 | 59 | 59 | **59** | **59** | 59 | 1 |

Held by test/small/adventure-census, the ratchets adventure-census.<seed>.inHex and near at 59. Absent stays at 59:
an adventure's key place (countries.json's marker) is still installed only when first entered.

The walked proof is test/features/world/the-town-leads-out (CI's suite). After the first return, the green, Finnan
asked, then the edge of the old woods, the old ride, and the way to the Lull. That is three moves out of the town where
the gate had been a journey across the map. The Lull is installed there, and the trust contracts hold at every turn.
The-town-leads-on, test/gold-path-census and the adventures-played census walk the same aims to the way.

## What the hex view would draw of these

The owner's hex view (asks/2026-12-21-hex-zoom.md; OR-9204) is the world map zoomed into one hex. These placements are
topology for it to map onto the hex's space, never a second model of the hex:

- **Its kind:** a room of the town's wild, outdoors, a way in to an adventure (by its id today, `way_`; a fact would
  be better, as Itinerary.outward's note says of the gates).
- **Its connection:** the one track to the wild's open place it leaves from, hidden until known. The view draws it
  only once known, as the map draws nothing unknown. The road on into the adventure is installed when it is entered.
- **Its bearing:** the side of the country the adventure lies on (countries.json's side), said today only in the
  track's name. The view needs it as data: a bearing on the track, so that the way to Merrowdale is drawn on the
  wild's north side. This placement does not give one yet; it is the view's first ask of it (OR-9521).

## The steps

1. **Done (this branch):** a way in within the hex for every led province, found by the town's lead, entered at either
   way; census inHex 0 → 59.
2. **Each aim true to its way** (OR-9540, reach2-1221): the engine's words, the track from its place ("Take the north
   track from the old ride toward the Lull."), in place of the 59 aims written for the gates; aims astray 59 → 0.
3. **A second entry of another kind** (OR-9520; held on reach2-sign-1221): a sign at the way's place, noticed by the
   watch against an easy difficulty, only for the way the town leads to now, until reached or asked, as its sign on the
   green. One in the hex at a time: per place it had marched a gold walk through fifteen ways in thirty turns. Blocked by
   OR-9542: found so, the way leaves the company without the lead's map, and the province's own aim loops.
4. **The bearing as data** (OR-9521), for the hex view.
5. **Present from the start** (OR-8125's acceptance, the absent ratchet; OR-9541): each adventure's key place and
   faces in the world as it starts, its interior when first neared. The ways placed here are the topology it hangs on.
   The adventure's own key place is in its module and is still installed only when entered.

## What was not checked here

- **The world gate:** the lead runs `-f only=quantity`. Row 10 should rise, since a lead's walk to the way is a few moves
  where the gate was up to 16 steps or beyond. Fifth expedition, combats a day, stranded and words should not move:
  nothing before the first return changed.
- **Night lanes:** test/adventures-entered and the adventures-played census. Two hundred moves seldom reach the first
  return, so entered may not move there.
- **A contact sheet:** no page change.
