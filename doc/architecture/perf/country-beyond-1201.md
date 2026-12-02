# The country beyond: how often it is crossed, and what retiring it would mean (1 December)

The owner, 1 December: "crossing to the country beyond" is an artifact of the time when stories were separate
countries. Authored stories should be laid into one country, and if possible into the starting town, as something to
investigate. Find out whether the country beyond is needed at all, or can be kept off-stage. This builder measured and
changed nothing.

## What the country beyond is today

- **No authored story lies beyond a march any more.** All 50 entries of data/adventures/countries.json are provinces
  (`province: true`). Each is installed inside the first country when the company stands at its way in
  (`Frontier.province`, `p<id>`). `Countries.marches` is empty.
- **What a march-stone still opens is generated land.** Each side of the first region has a march-stone
  (`<region>__edge_<side>`). Standing at one draws the neighbouring cell's country (`WorldAssembler.beyond`, from the
  seed and the cell) and installs it, with the road across the march (data/generation/wild/march.kyrt).
  `Frontier.prepare` draws the countries a step away, and those a journey is bound for, between frames.
- **What depends on there being land beyond:**
  - the career's dragon, laired in the nearest mountain country beyond the first (`Career.dragon`, `career_lair`);
  - the royal warden in Dun Rìerdan, the canon's city, which is always the first country's northern neighbour
    (`WorldShape.seat`, data/imbar/shape.json);
  - what folk say of the neighbours (`RegionBorders`, `Countries.beyond`, the skyline seen over a march:
    `RegionSights`);
  - seas, whose march-stone is a shore (`WorldShape.sea`);
  - the itinerary's march-stones as places to go (src/ui/itinerary.ts);
  - autoplay's widening (src/autoplay/widening.ts).
- **The cost.** A crossing settles in 1.7 to 4.1 s against the 300 ms p95 target (OR-5060, closed with its levers in;
  the remainder is OR-5320). It is the slowest single transition the engine has.
- **The specs.** 57 files under test/ name the Frontier, a march-stone or an edge room. Among them:
  - crossing-batched, beyond-either-order, crossing-knowledge, frontier, frontier-replay, map-beyond, career-world,
    dun-rierdan, one-imbar, all-in-one-world and lazy-neighbours;
  - the province specs, which share `Frontier.expand` and stay whatever is decided.

## How often a life crosses

Run with `bun scripts/performance/country-beyond.ts walks|leads|lives`, one group a process (local, 1 December, main
at 1c6f0622d plus this branch). The script runs the world gate's own walkers as they run. It catches each life as it
begins and reads it when the walker is done: the march-stones it stood at, the countries beyond it had drawn, the
provinces it entered, and the move at which it first stood at a march-stone.

| Lives | How many | Moves, game hours | Stood at a march-stone | Countries beyond drawn | Provinces entered |
|---|---|---|---|---|---|
| Census walks (golden walk; gold-follower on iscoed, a1, thorn) | 4 | 61 to 111; 6.7 to 72 h | 1 (thorn, at move 50) | 1 (thorn: x0ym1, north) | 0 |
| The leads' first hours on s0 (4 callings × 5 origins, led and wandered) | 40 | 17 to 82; 3 to 13 h | 0 | 0 | 0 |
| Five-expedition lives (s0, s4, s7, then the town's leads) | 3 | 144 to 366; 27 to 129 h | 0 | 0 | 6 (s0 lull; s4 strewnfield, wrongboat, weatherdrove; s7 corrow, tallow) |

One life in 47 crossed a march: thorn's gold-follower, led by the page's gold to the northern march-stone and over it
after about 50 hours of game time. The reference game's lives on s0, s4 and s7 never cross. Neither do 40 first hours
of every core calling and origin, whether led or wandering, nor five expeditions and the town's leads after them. The
authored stories those lives do reach (six provinces) are all inside the first country already.

## What retiring it would mean

There are two forms, each a choice about the world's edge. Neither is a choice about the stories, which have already
moved in.

1. **March-stones as the world's end.** The march-stone stays as a place: a stone, a view over the march, what folk say
   lies beyond. Its road goes no further, as a sea's shore already does (`Frontier.closed`). What it would mean:
   - the drawing and installing of generated countries is retired (`WorldAssembler.beyond` and `Frontier.expand`'s
     edge branch, the ahead-drawing in `prepare`), and so is OR-5320's slowest transition;
   - the crossing specs are retired with their reasons;
   - two things lose their land: the career's dragon and the warden in Dun Rìerdan. Each would have to be laid into
     the first country (the dragon in a mountain or deep site in reach, the warden's seat a province), or be told of
     and kept off-stage;
   - one world gate walk changes: thorn's gold-follower, whose gold leads it over the march, would have to be led
     elsewhere, or its lead would read as a dead end.
2. **Off-stage, kept for later.** The code stays, and the world stops leading anyone to a march-stone. No aim, gold or
   itinerary row offers one, and the hidden world map is the only way there. The career keeps its land, the specs keep
   running, and the cost is paid only by a player who goes looking. This is close to today, where one life in 47
   crosses, and only by following the gold on thorn.

## Recommendation

Take form 2 now and form 1 when the career is laid into the first country.

- **Now:** nothing in the reference game's play reaches the country beyond. Compactification (unity of place, the map
  hidden) already keeps it off-stage in practice. Make that explicit with two changes:
  - no lead or aim's gold toward a march-stone in the first country (thorn's is the one found; OR-6127);
  - a world gate ratchet, *lives that cross a march*, held at its reading (1 of the census walks) and allowed only to
    fall (OR-6127).
- **Later:** once the career's dragon and the warden have places inside the first country, retire the generated
  countries beyond (form 1). That deletes the drawing, the crossing's cost and about a dozen of the 57 specs, and
  leaves the march-stone as the world's edge. It is a direction-level choice about the world's shape, so the call
  belongs to the owner (OR-6128). It is not blocked on performance: OR-5320 stops mattering once nothing crosses.

What this did not check: the browser's page and the Spectrum client, and whether a human player opens the hidden map
and walks to a march-stone. The cold-play rounds on record predate this question.
