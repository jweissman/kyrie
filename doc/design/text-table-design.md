# Designing a world at the text table

What a narrator connected over the play service (CLI, JSONL, MCP) may say of a generated world before it is drawn,
what it costs to let them say more, and in what order. Ruling: DR-473. Asks:
[2026-12-26-campaign-design.md](../architecture/mission-22/beta/asks/2026-12-26-campaign-design.md).

The principle: a design is an *input to the draw*, never a patch on what was drawn. The narrator names a value the
world's own tables can draw; Deem draws everything that follows from it (the god from the faith, the names from the
people, the towns, the stories placed) as for a country that came out so. The design is kept in the transcript
(`Drawn.country`), so a replay and the countries beyond draw it the same.

## Built

- **The country** (`start_session.country`, `draw_country`): its land (forest, marsh, mountain, frost), the people
  who keep it (human, elf, lizardfolk, dwarf) and their faith (life, light, nature, war, knowledge, death, storms,
  order). The choices are read from the region tables (`capabilities.design.country`), so they widen as the tables do.
  `draw_country` previews the country: name, god, towns, sites, wonder, the adventures placed and the origins offered.
  Measured: a designed start takes ~5 s warm, as an undesigned one does.
- **Where and why a life begins** is its origin. `draw_country` lists the origins a country offers, each in its own
  words, filled in for that country; `start_session.origin` takes one.
- **Openings:** the service begins in none unless one is named (`opening`, from `capabilities.design.openings`, or
  `none`). Creation in the browser still begins a life in its country's or perk's opening.

## Not yet, by cost

1. **The hour a life begins** (OR-12017). Watch 0 is 8 a.m. everywhere: `FictionalTime`'s offset, Kyr's
   observation text, journeys, the calendar and pending placements each say `8 * 60`, and 31 origin and generation
   files read `watch(clock) < 1` as "the first hour". The honest build: a world's start minute kept in `Drawn`, the
   clock begun at watch N, and every module of the start shifted to its own watch 0 by an exact `ClockShift` (today it
   rounds to a morning). Medium-large; the golden walks and first-hour ratchets are its proof. Not faked with a wait:
   waiting is the player's act and loses the origin's first-hour lines.
2. **Peoples past the region table** (OR-12018). A gnome or halfling country breaks in generation tables grouped by
   ancestry (`necromancerCalling`, the towers and others). Each table needs a group per people, or a fallback group.
   Small per table, many tables; `bun run quantity` would hold it.
3. **Adventures chosen** (OR-12019): which of the library's scenarios a country holds, by id, through the existing
   `Ask.library`/`standing` knobs. Small; the knobs exist for specs.
4. **A premise the narrator writes**: a module installed at the start through the ruling machinery (DR-472), vetted
   change by change. Large; it inherits every rule of RulingVet.
5. **Pictures** (OR-12028): each place and person's painting as a link (`/paintings/<id>.webp` from Likeness, Scenery
   and Portraits), later an Apps SDK widget. Small for links.
