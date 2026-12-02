# The world beyond: an infinite lattice, realised on demand (1 December)

The owner, 1 December: "It may be worth a deep dive into the countries beyond -- on the one hand they seem vestigial
and like something we should remove to keep the ground clear. On the other hand we _do_ want to model performance
enhancements like graceful/gradual procgen so -- a little unclear. We absolutely want an infinite universe you can
hexcrawl through regardless and no hard barriers (other than oceans and mountains, organic in-universe barriers)."

So the ruling is fixed: an infinite hexcrawl, with no barrier but organic terrain. That rejects OR-6128 as filed ("the
march-stone as the world's end"), which is rewritten here. Compactification still governs play: everything layers onto
one place, the map is hidden, and no lead or gold goes over a march (OR-6127). The world goes on all the same, lazily,
when someone walks there.

This builds on the meter builder's study (doc/architecture/perf/country-beyond-1201.md: 1 life in 47 crosses, and every
authored country is now a province) and on OR-5060 and OR-5320's measurements. It adds an anatomy, a classification, a
design, and a prototype behind a spec (src/world/land/lattice.ts, test/small/world-lattice.test.ts) that is wired into
nothing.

## 1. Anatomy

### The words, in code

| Word | What it is today |
|---|---|
| **A country** | A cell of an unbounded integer grid (`WorldGrid`): `region` at 0,0, `x1y0` east of it, `xm1y2` and so on. Each cell has its own seed (`seed@x,y`) and is drawn by Deem as a whole `Region`: name, terrain, ancestry, peoples. It is laid on a land of its own, `Terrain.size` = 20 × 14 hex cells, each "about three miles across". |
| **A great region** | `WorldShape` (data/imbar/shape.json) fixes certain cells in every world. The Eastern Ocean is every cell with x ≥ 1. The Great Desert is rows 2–3 south (x ≤ 0), the Southern Sea row 4, and the Southern Continent row 5 onward. Seats such as Dun Rìerdan (north of the first country) are placed by rule. |
| **The march** | The road between two countries' march-stones: a `link<a><b>` module from data/generation/wild/march.kyrt, "the road across the march", 2 hours. It is not land: no hex lies between the two countries. |
| **A march-stone** | The room `<rid>__edge_<side>` (`RegionBorders.border`). A country has one per side, at the end of an old road from its nearest town (`Borders.make`). Where the neighbour is a great sea, the room is the shore (`RegionBorders.shore`) and no road goes on. |
| **The country beyond** | A neighbouring cell, drawn and installed the first time a company stands at the march-stone facing it (`Frontier.expand`). |
| **An authored country** | An entry of data/adventures/countries.json. All 50 are provinces now (`province: true`), installed inside the first country at their gate (`Frontier.province`). `Countries.marches` is empty. |

### From a crossing to a playable hex

1. **Between frames, ahead of time.** `EngineHost.prepare` calls `Frontier.prepare(campaign, [bound, sought])`. For
   every march-stone one step away, and any a journey is bound for, `Frontier.beyond` draws the country and parses
   its modules (`ModuleBundle.prepare`). It installs nothing.
2. **At the march-stone, after the command.** `PlaySession` calls the `expand` hook, which is `Frontier.expand`:
   - it takes up the first country's held-back placements (`ModuleBundle.pending.nearing`) and the town's renewals;
   - it matches `^(.+)__edge_(side)$` on where the party is, and computes `rid = WorldGrid.next(here, side)`;
   - `closed()` decides whether the road stops: a great sea, or an authored country entered from another side;
   - `drawn()` → `WorldAssembler.beyond(seed, base, {x, y, …})`:
     - `WorldAssembler.region`: Deem's region draw (`WorldGrid.drawn`, with its four neighbours drawn too, so that
       names stay unique); `lay` (`Atlases.make`: Terrain, Settling, Roads, Zones; `Histories.make`); peoples; names;
     - the library's scenarios settled into the region (`settle`: three rounds of adventures, two of towns, the
       heralds, the standing and recurrent ones);
     - `RegionWriter.write` writes the whole country as Kyr text in an overlay source, plus a module for each
       placement and for each placement's word;
     - `Frontier.career` adds the dragon's lair or the warden where the world holds the career;
   - each request is drawn apart (`ModuleBundle.drawApart`) and installed (`Campaign.install`);
   - the road in last (`link…`), which joins, projects, settles and checks the batch once (OR-5060).
3. **Computed eagerly:** the whole country. Its land, history, every settlement and site, and every scenario placed in
   it are written and installed at once, 8 to 15 modules. Nothing is lazy beyond the march: `PendingPlacements` holds
   back only the first country's placements.
4. **Cached:**
   - `WorldGrid.draws` (each Deem region draw, for the process);
   - `Frontier.ahead` (one drawing in flight, or drawn ahead);
   - `ModuleBundle`'s parses and `CompiledModules` (by content hash, across lives);
   - the disk's ParseStore.

   Once installed, a module stays for the rest of the life. Nothing unloads (no `uninstall` exists), so a crossed
   country's 8–15 modules hold the heap for good, at about 6 MB a module (memory-heap-1201).

### Where the 1.7–4.1 s goes

This is `scripts/performance/crossing-profile.ts --beyond --lives=2`, run through heavy.sh: kite, a warrior from the
green to the southern march-stone, as the page plays it. It ran locally on 1 December, at meter-1201's head with other
builders running.

| Crossing (kite → x0y1) | Whole | Drawn (`WorldAssembler.beyond`) | Installs (8) | of which loaded / joined / projected / settled | Rest: the legs, the road, the telling |
|---|---|---|---|---|---|
| unasked, first life | 2,839 ms | 780 | 1,328 | 869 / 225 / 96 / 50 | ~730 |
| unasked, later life | 2,244 ms | 407 | 950 | 347 / 303 / 116 / 91 | ~890 |
| asked (map asked first), first life | 1,331 ms | (drawn ahead) | 698 | 208 / 217 / 94 / 102 | ~630 |
| asked, later life | 1,193 ms | (drawn ahead) | 576 | 196 / 186 / 85 / 41 | ~620 |

Each installed: the country's own module `x0y1` takes 217–769 ms and the road in 222–383 ms (it carries the batch's
join, projection and check). The six scenario and word modules take 16–105 ms each.

The drawing itself, broken down by level (scratch timing on kite, six fresh cells, warm process):

| Level | Cost a country | What it is |
|---|---|---|
| Deem's region draw (`WorldGrid.drawn`) | 1.0–7 ms (62 ms cold, the first draw loading Deem) | name, terrain, ancestry: enough to name a country and tell of it |
| Land (`Terrain.make`) | 1.4–3 ms (9 ms cold) | heights, water, cover for 280 cells |
| Region whole (`WorldAssembler.region`) | 27–43 ms (77 ms cold) | + settlements, roads, zones, history, peoples, names; its JSON is about 30 KB |
| Country beyond (`WorldAssembler.beyond`) | 0.4–1.1 s | + scenarios settled, Kyr text written for the whole country (14–15 requests) |
| Installed | 0.6–1.3 s | parse/compile/compose, join, project, settle, check |

**Reading:** the world-scale work (what the country is, its land, its towns) is cheap: tens of milliseconds. The
seconds are spent turning the whole country into Kyr modules and joining them at once, at the march, when the company
needs none of it but the road. The levels the design below wants already exist, but the crossing runs them all at once.

### Every hard edge

| Edge | Where | Kind | Under the ruling |
|---|---|---|---|
| The land of a country is a closed 20 × 14 rectangle; it is left only at one march-stone a side | `Terrain.size`, `Borders.make`, `RegionBorders` | **wall** (straight, every side, every country) | remove: the land must continue |
| A side whose road cannot be routed gets no march-stone at all (`Borders.make` returns `[]` after slack 1, 3 and 6) | `Borders.make` | **wall** | remove |
| No land between two countries: the march is a 2-hour abstraction, not hexes; the two lands do not agree at the seam (measured below: 2.75× the height change within a country) | march.kyrt, `Heights.make` (sequential stream, per country) | **seam cliff** | remove |
| An authored country entered from another side: "no road goes over into it from this side" | `Frontier.closed`, `fits`, `holds`, `RegionBorders.border` | **wall** (dead today: `Countries.marches` is empty) | delete |
| A great sea's cell: the march-stone is its shore, no road; `WorldGrid.land` throws | `Frontier.closed`, `WorldShape.sea`, `WorldGrid.land` | ocean (organic), but ruler-straight along cell lines, and the Eastern Ocean is every x ≥ 1 for ever | keep as ocean; make the shore organic (prototype); crossing by ship is a direction |
| The Southern Continent lies beyond a sea row that has no passage | data/imbar/shape.json | ocean | keep; it needs a ship (passage) |
| Only generated worlds go on (`Frontier.generated`); each client builds the Frontier itself (EngineHost, terminal-play, play-tool, autoplay, sim-bench) | web/engine/engine-host.ts, src/cli/*, src/autoplay/run.ts | an authored campaign's world ends; the engine does not own its own extension | design: the session owns realisation |
| Bounded searches that silently return nothing: `Career.dragon` (ring ≤ 4), `WorldShape.seat` (reach 8) | src/world/career.ts, world-shape.ts | hidden world's end (no dragon, no seat) | read from the lattice by rule |
| The itinerary treats a march-stone as an end (`Itinerary.outward`) and autoplay never picks `_edge_` destinations | src/ui/itinerary.ts, src/autoplay/player.ts | policy, not a wall | keep (OR-6127 keeps leads off it) |

No coordinate is clamped anywhere. `WorldGrid.id` and `at` take any integer, and the page's map draws the land of the
country it is in. The walls are the country's rectangle and the single road a side.

## 2. Vestigial vs substrate

| Piece | Class | What to do |
|---|---|---|
| `WorldGrid` (cell ids, a seed a cell, the Deem draw: name and terrain) | **(a) substrate** | Keep as the realm layer's names. Already ~1 ms a country. |
| `WorldShape` (great regions, seats) | **(a)** | Keep. Read its shores through the lattice's warp, so a coast wanders (prototype). |
| `WorldAssembler.region` / `lay` (land, towns, roads, history; 30–40 ms) | **(a)** | Keep as the **region level**, realised ahead between frames. Its land is re-based on the lattice so that seams agree (OR-6290). |
| `Frontier.prepare` / `ahead` (drawing between frames) | **(a)** | Keep as the scheduler of realisation, keyed by realm rather than by march-stone. |
| `PendingPlacements` (placements held back until neared) | **(a)** | Keep and extend beyond the first country: a country's scenarios held back, each installed when its site is neared (OR-6292). |
| `WorldAssembler.beyond` (the whole country written and installed at the march) | **(a), made lazy** | Split it. The region is drawn ahead; each settlement or site's modules are written and installed only when entered. |
| The road across the march (march.kyrt `link` module) | **(a), reduced** | A road module only where a road actually runs between two realms' towns. Walking off-road across a border is plain hex travel. |
| March-stone rooms (`RegionBorders.border`) | **(a), reduced** | Keep as a place on the road where it crosses a border (a stone, a cairn, a view), not as the only door. |
| `RegionSights` skylines, `RegionBorders` rumours, `Countries.further` | **(a)** | Keep: told things, framed as told. They read `Region.beyond`, which the realm layer still gives. |
| `Countries.marches` / `plan` / `fits` / `held`; `Frontier.fits`, `holds`, the authored branch of `closed`, `named`'s closed/way; the "no road goes over into it from this side" text | **(b) vestige** | Delete, with the specs that set an authored country beyond (beyond-either-order, countries-seeded-apart, parts of frontier and one-imbar). `Career.dragon` and `autoplay/tour.ts` read `Countries.plan` for exclusions, so swap those to the provinces' list (OR-6297). |
| `Frontier.word` / `herald` | **(a)** | Shared with provinces; keep. |
| `Frontier.province`, `Renewal`, `CityResidents` | not beyond | Untouched. |
| `Widening` (autoplay's count of countries drawn) | **(c)** | Re-point to realms realised. |

**(c) The dependants under compactification:**

| Dependant | Needs | Where it lives |
|---|---|---|
| The career's dragon (`Career.dragon`, `career_lair`) | A mountain country, found by rule, ring ≤ 4 | The lattice. The nearest realm whose sketch is mostly mountain, with no hard ring limit. Its lair is written when that realm reaches the region level. Off-stage for play (the map is hidden); it is reached only by walking. |
| The warden of Dun Rìerdan (`Career.warden`, `WorldShape.seat`) | The canon's seat, the first country's northern neighbour | Unchanged: a realm by rule, realised when approached. Compactification wants the career laid into the first country first; that is a content call, not this one. |
| Neighbours' rumours and skylines (`RegionBorders.rumour`, `RegionSights`) | `Region.beyond[side]`: name and terrain | The realm layer's Deem draw (1 ms). Told, never walked to by a lead. |
| Itinerary march-stone rows (`Itinerary.outward`) | Ids matching `__edge_` | Keep, under OR-6127: no lead or gold toward them. Realm borders crossed off-road need no row, because hex travel is on the map. |
| Autoplay's widening, tour (`Widening`, `tour.ts`) | `Frontier.expand`'s drawn result; `Countries.plan` | Count realms realised; the tour drops the authored-country plan. |
| Seas (`WorldShape.sea`) | Shores | The lattice's warped shore. A sea crossing waits on passage (OR-6295). |

## 3. The design: gradual procgen

**One lattice, three levels, one identity.** The world is the infinite hex lattice of the map: global offset
coordinates (every other row half a hex east, as `Terrain.hexes` and the page draw it). The first country's land is
the block from 0,0 to 19,13; a country of today's grid is the 20 × 14 block `Lattice.cell` names. Every fact at every
level is a function of the world's seed and a stable identity (a hex, a realm, a site), never of a stream drawn in some
order. Any hex is therefore the same whoever walks there first and from whichever side. This is the standing ruling
(draws keyed by stable identity), applied to land.

| Level | Unit | What it holds | How it is made | Cost | Kept |
|---|---|---|---|---|---|
| **0. Sketch** | a hex | height, cover (sea, lake, mountain, pass, hills, lowland, fen, desert), passable, realm | `Lattice.at`: value noise whose lattice points are integer hashes of seed and point (no stream); great regions from `WorldShape` through a warped lookup | **1.8–2 µs a hex**; a country's 280 hexes 0.4 ms; a leg's 7 × 7 sight 0.08–0.18 ms | nothing: a sketch is cheaper to recompute than to hold |
| **1. Region** | a realm | name, terrain, peoples (Deem's draw); its land, re-based on the lattice; towns, roads, sites, history; the scenarios placed (not written) | `WorldGrid.drawn` + `WorldAssembler.region` + `settle`, ahead of arrival, between frames, interruptibly | 30–45 ms a realm (Deem 1–7 ms, land 1.5–3, the rest history and towns) | a digest of about 30 KB a realm (the `Region` JSON), for every realm the company has come near; recomputable, so droppable |
| **2. Rooms** | a settlement or site | the Kyr modules a company acts in: rooms, people, the scenario's own modules | `RegionWriter` for the one place, plus its placements' modules, installed when the company enters it | today 20–770 ms a module (the country module is the big one); per place, about one tenth of a country | installed while the company is within reach; folded afterwards (below) |

**Realms are emergent, not walls.** A realm's heart is a point inside its grid block, drawn from seed and cell
(`Lattice.heart`). A hex belongs to the realm of the nearest heart among the nine about it (`Lattice.realm`), so a
border wanders across the land. Its name and kind still come from `WorldGrid.drawn` for that cell, so rumours,
skylines, seats and great regions keep working. A border is crossed anywhere the land is passable. Where a road
crosses one, a march-stone stands as a place on the road, and nothing more.

**Organic barriers only.** Seas are the great regions, their shores wandering up to 7 hexes across the cell lines by a
slow noise of their own. Lakes are the land's deep hollows. Mountains are the land's heights. Every range is cut by
passes: a narrow wandering band of its own noise. The spec walks from the first country to the far west and north
through passes on five seeds. A sea is crossed by ship once passage exists (OR-6295). Until then the sea is the one
uncrossable thing, and it is in-world.

**The first country stays its seed's.** The recorded descents and traces play on its land. The lattice is blended into
it at its rim: for hexes within k of the first country's block, the lattice height is mixed toward the seeded land's
edge cells, so the seam agrees from both sides. Every other country's land is re-based on the lattice: `Heights.make`
reads `Lattice.height` for its block instead of its own sequential noise, and `LandCover` and `Drainage` run as today.
That changes every generated country beyond the first, so save compatibility is explicitly not promised. The first
country and provinces are untouched.

**Bounded cost a step.**
- **A leg into unvisited land** realises only sketches: the hexes it crosses and the sight about them. 49 hexes take
  0.1–0.2 ms, inside the BRIEF's 5 ms journey-leg median with room to spare. Nothing is installed by a leg.
- **The region level** is realised when the company comes within a few hexes of a realm it has not drawn, ahead of
  arrival and between frames (as `Frontier.prepare` does now, keyed by realm). At 30–45 ms it fits a frame budget if
  done in two slices (draw, then lay); its result is the digest.
- **The rooms level** is paid only on entering a place. A walk across a country never installs that country.
- **The crossing's 1.2–2.8 s disappears from travel.** The cost that remains is entering a town (one settlement's
  modules), which OR-5320/5410/5411 keep making cheaper.

**What a walked-through region keeps, and when it is folded.**
- **Sketches:** nothing kept.
- **Region digests:** an LRU of realms (say the nine about the company, plus every realm the company has entered),
  about 30 KB each. One dropped is recomputed identically.
- **Rooms:** installed while the company is in the realm or within reach of it. After it leaves, past a horizon (a
  realm away, or a day's travel), a place's modules are **folded to their digest**. The world keeps only what the
  company changed: facts written by its acts, people met (and their fates), items taken, standings. These are the
  ruling's "what the world keeps" (a consequence is written to the world). The modules are dropped, and re-entering
  regenerates them from identity and replays the delta. This needs an `uninstall` the engine does not have (no
  unload exists today). It is the platform row of this design (OR-6293), and it is what retires the 6 MB a module
  carried for good.
- **Kept in full:** the first country and provinces stay installed (they are play's one place).

**Who owns it.** The session owns realisation, not each client. Today five call sites construct a `Frontier`, each by
its own test of whether the campaign is generated. The engine should own this as it owns the question
(OR-6296).

## 4. The first slice, prototyped

`src/world/land/lattice.ts` (`Lattice`) is the sketch level, and `test/small/world-lattice.test.ts` holds its six
properties. It is wired into nothing.

| Property (spec) | Measured |
|---|---|
| A hex is sketched the same whoever comes there first, from whichever side | 400 hexes forward and backward, two instances: equal; another seed differs |
| The land agrees across a march as it does within a country | Kite, 60 × 42 hexes west and north of the first country. **Today** (each country's `Terrain.make` laid side by side): the mean height change across a march is 0.228 against 0.083 within, **2.75×**, a cliff at every march. **Lattice**: 0.016 across, 0.025 within, **0.65×**, no seam. |
| Walked from the first country to the far west and north through passes, to the seas | On kite, thorn, s0, a1 and iscoed: a 160 × 154 hex window (six countries west, six north, to the Southern Sea), the walk from the first country reaches its western and northern edges and the shore, through at least one pass. It reached 15,006 to 18,360 hexes. Cover on kite: lowland 2,537, hills 1,518, desert 1,589, fen 926, sea 2,592, lake 1,399, mountain 1,468, pass 529. |
| The march between countries falls where the land does, not down the grid | Hexes of a block belong to a neighbour realm; each heart is its own realm's |
| The Eastern Ocean's shore runs in and out across the march of its cells | More than three distinct shore columns over 84 rows, none further than 8 hexes in from the cell line |
| Ten countries' hexes within a frame | 2,800 hexes, asserted under 50 ms (measured 5–12 ms, the first including the JIT) |

Timings (`bun`, warm, local, other builders running): **1.8–2.0 µs a hex** over 100,000 hexes; a country's 280 hexes
0.38–0.41 ms (1.8 ms cold); a leg's 7 × 7 sight 0.08–0.18 ms; 12,558 hexes 37–66 ms including the first JIT. The
heap after 100,000 sketches is 20 MB, the process's own baseline: the lattice keeps nothing but one number a seed.

What the slice does not do: it changes no country's land, removes no march, and installs nothing. The next step is
OR-6290 (re-base `Heights.make` on the lattice for countries beyond the first). It is the smallest change that makes a
border a seam rather than a cliff, and it is invisible to play while nothing leads over a march.

## Recommendation

1. **Do not delete the country beyond. Turn the crossing into the lattice's levels.** Generating the world beyond is the
   substrate the infinite hexcrawl needs. What is vestigial is the authored-countries-beyond machinery (delete it,
   OR-6297) and the shape of a crossing: a whole country written and installed at a single door.
2. **Order** (each step lands alone, behind its own spec, invisible to the reference game's play):
   1. OR-6290: lands re-based on the lattice; seams agree.
   2. OR-6297: delete the vestige (authored marches).
   3. OR-6292: realise by level. The region drawn ahead by realm; a country's places held back until entered
      (extending PendingPlacements beyond the first country); a leg installs nothing. This retires the crossing's
      1.2–2.8 s from travel.
   4. OR-6291: borders crossable anywhere passable; the land leaves its rectangle. This is the hard-edge removal, and
      it rests on 1 and 3.
   5. OR-6293: fold walked-through places to their digest. Needs `uninstall` in the runtime: a platform row, the
      heap's lever.
   6. OR-6294 and OR-6296: the bounded searches by rule; the session owns realisation.
   7. OR-6295: passage by sea (direction).
3. **Compactification is unchanged.** No lead, aim or gold goes beyond the first country (OR-6127). The map stays
   hidden. A player who walks off finds the world goes on, cheaply, and never meets a wall that is not a sea or a peak.

## What I could not check

- **Heap:** the heap a crossed country holds was not measured directly. The 6 MB a module figure is memory-heap-1201's.
  The heap gate's walk crosses no march.
- **The page and the Spectrum client:** neither was driven through a crossing. Timings are headless (EngineHost), with
  other builders loading the machine (kite only, two lives).
- **Cover tuning against Deem:** the lattice's cover classes are a sketch, not Deem's terrain vocabulary.
  Re-basing `Heights.make` (OR-6290) will need the terrains' `shape` biases (`Heights.shape`) applied on top, and a
  check that each terrain still reads as itself (the biome census).
- **Tuning across seeds:** the pass band and lake threshold were tuned on eight seeds (kite, thorn, s0, a1, iscoed, s4,
  s7, b2) over one window. A seed whose first country is ringed by mountains without a pass in the window was not
  found, but it is not excluded.
- **No world walk, world gate or full suite was run locally**, per the machine rules. CI runs the whole lane on the
  branch.
