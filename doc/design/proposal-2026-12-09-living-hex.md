# The living hex: much to find, little on the surface

*9 December 2026. The owner (asks/2026-12-09-living-hex.md): the world should feel alive, with "more things to find,
more institutions, more POIs (in the hex)" and places to do the "Explore…" lottery; "under compactification there
should be 60+ adventures in the hex but it seems like there's almost none". Also: the SRD migration picked up again,
combat made accurate and harder; a sketch of the "hex at once" view, with the suspicion that top-level travel and
indoor storeys are not told apart; and procgen that builds a fisherman's hut by a generated lake, with hooks in the
fisherman, plus a new hook rolled from a table when exploring. This page is the lead's design and decisions as creative
director.*

## Where we are

- The corpus holds 59 adventures (data/adventures). Compactification (26 November) says an adventure's needs are
  supplied within the one hex, placed topologically. But on 1 December 45 adventures were reachable on foot and no led
  life entered them. The reference hex today offers the first town, the barrow and its deep, the old woods' points of
  interest, and very little that the player finds. First step of the work: count what is placed in the reference hex
  on s0, s4 and s7, what is findable, and what a life actually entered.
- "Explore…" exists as an act in places, but it is not a table roll with durable finds everywhere outdoors.
- Generation places features (a lake, a wood, a ford) and people separately. Nothing ties a feature to a keeper and the
  keeper to a hook.

## Decided

### 1. Sixty adventures in the hex, hidden until found (OR-8125)

- Every adventure of the corpus is placed in the reference hex at world assembly, topologically: its sites are given
  places in the hex's regions by what they need (a tower on high ground, a drowned chapel by water), generated where the
  hex has none, the way compactification asked ("Does it call for a dark tower? … create or generate one").
- Placed is not shown. Each adventure has at least one entry a character can find: a person who knows of it, a thing
  read, an Explore roll, an investigation's check. The surface stays as thin as the first-town ruling wants: a hook is
  noticed only on grounds the character has.
- The measure is a census on the reference seeds, held as a ratchet that only rises: adventures placed in the hex,
  adventures with a findable entry, and adventures a led life entered in its first expeditions.

### 2. Explore…, the lottery, outdoors (OR-8126)

- At every outdoor region of the hex, "Explore…" is a row of the Yourself page. It costs time (an hour) and rolls a Deem
  table keyed by the region, the day and the company (stable identity, never one stream).
- The table's rows are the region's own: a point of interest not yet known, a person met, a hook (§3), tracks, a
  forage, an encounter, and nothing (said plainly). Its weights follow the region's kind and what is left to find, so
  a region explored out says so and stops rewarding.
- A find is written to the world, durable: a place known, a person met, a fact. It is never only narration (what the
  world keeps, 29 November).

### 3. Features, keepers, hooks: procgen that tells a story (OR-8127)

- World assembly works in chains: a feature calls for a keeper, and a keeper carries hooks. A generated lake calls for a
  fisher's hut by its shore. The hut calls for a fisher, a person drawn by Deem's character template (a Markov name for
  their ancestry, the calling *fisher*, a temperament). The fisher carries one or two hooks drawn from the feature's
  hook table: *the eel that took his son's boat*, *the bell heard under the water at night*, *the toll the reeve now
  wants for the shore*.
- A hook is a situation from the repertoire (OR-310, OR-311), instantiated with the local cast and places, so it plays
  through acts and consequences, never as a fetch errand in words alone.
- The same tables are rolled at play time. An Explore roll (§2) that lands on "a hook" draws from the region's feature
  tables and writes the new keeper and hook into the world, as assembly would have.
- Tables are Deem's, and authored content plugs in: an adventure's own premise can be one row of a feature's hook table.

### 4. The hex at once, and two tiers of where you are (OR-8128)

The owner suspects that not telling *outdoors, between regions* from *indoors, on a storey* is one of the confusions.
Agreed. From now on the place-mark and the rows say which tier the company stands in.

- **Outdoors (the hex's regions):** the hex is a handful of regions (the town, the old woods, the lakeshore, the hill,
  the ford). From a region you travel to an adjacent region, or into a site. Rows read "To the lakeshore", with the time.
- **Indoors (a site's storeys and rooms):** inside a site you move between rooms and storeys. Rows read "Up the stair
  (the second storey)" and "Out to the lakeshore". The place-mark names the site and the storey ("The mill · cellar").
- **The hex at once** is an instrument page, drawn only outdoors, opened by an act ("Look out over the country", from a
  height, or by a map found). It lays out what the character knows: regions as areas, sites as marks within them, ways
  as lines, the unknown as blank. Nothing known is never drawn. A sketch:

```
            the hill  ·  standing stones ◇
               │
 old woods ── THE TOWN ── the ford ── (unknown)
   ◇ barrow     │            ◇ the mill
   ◇ charcoal   │
   burners'   the lakeshore
                 ◇ fisher's hut
                 ? something seen on the water
```

  It answers "where can I go from here, and what do I know is out there", which is the first-town player's question.
  The world map stays hidden (compactification). This page is the middle scale inside a hex that AGENTS.md keeps as a
  direction.

### 5. SRD accuracy and combat that matters (OR-8129, OR-8130)

- Combat is trivial today. First, accuracy: the reference fights audited against the SRD (stat blocks, attack bonuses,
  damage, armour class, saving throws), with each deviation fixed (SRD-accurate changes land without a ruling).
- Then difficulty, by the SRD's encounter budget against the company's level and size: the first dungeon's fights read
  medium to hard, each level's boss deadly, the road's light, as the starting-world ruling says ("danger is genuine").
  Measured by the world gate's combat density and fairness.
- The SRD migration picks up where it stopped: proof slices only (a row migrates when the player can meet it), and a
  last pass over Orsino's catalog for orphaned content that a proof slice could carry. Each is listed with what would
  prove it, and no catalogue import.

## Order

1. Count (§1's census) and place the corpus in the hex: the world stream's builder, now.
2. Explore as a table, then features → keepers → hooks, the lake and the fisher first.
3. The two tiers in the place-mark and rows, then the hex-at-once page (with contact sheets).
4. SRD accuracy and CR, when a builder slot frees (the cap is three).
