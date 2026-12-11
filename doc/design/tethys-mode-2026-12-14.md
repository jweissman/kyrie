# A Tethys mode: how it went, what blocks it, what is viable now (14 December)

*The owner, 14 December (Fun Friday), verbatim:*

> One _really_ fun Friday thing to do (not sure how plausible this is without more platform work but thought I'd
> mention anyway) would be a separate Tethys adventure mode, selectable from before the title. So you'd pick the world
> (and maybe implicitly the renderer; Tethys should default to spectrum for instance). It's a "gilded age retro-space
> adventure" but intended to be simple episodic conflict and exploration, with naval mechanics we _should_ already have
> for boats and sea voyages adapted to space and planets. The idea is just good endless quest scifi roguely fun with
> buck rogers energy and really melodramatic plotting. The TV show for it should be exciting to watch in any case. But
> again this is more a 'last mile' item if the platform-product separation has been completely executed; we need to be
> able to replace large chunks of how Westernesse models the world for this to really work. In any case it could be
> fun to review how this went before, what the blockers were then, and whether it's something that's more viable now

## How it went before

- **26 November:** Tethys named as the second game and the platform's proof (direction-2026-11-26-tethys.md): the
  ship as the company, command points a day, crew configuration bonuses, its own rules domain (no callings, no SRD),
  the same universal player. Then a far-future pathos piece; today's ask is pulpier, a gilded-age retro-space serial.
- **What landed:** BX-01's fixture, a tiny canonless expedition (test/fixtures/boundary/tethys.kyr: Halcyon Station's
  docking ring, a six-hour shuttle run to Tethys IV, a dead survey outpost, a core brought back up, a report and a
  sale), played on the platform's own journey and actions without the canon (test/small/boundary-tethys), and two
  settings in one process with nothing changed by their order. The external reviews of 12 and 14 December call this
  the portability proof: the lifecycle works for a rules-distinct world.
- **6 December:** the renderer a quality of the world (asks/2026-12-06-renderer-per-world.md: Westernesse mono,
  Tethys the Spectrum, the only choice which world). Not built.
- **Why it stopped:** the product focus (the reference game, compactification, the first hour) held it as a direction,
  and the separation's internal debt (51 wrong-way edges, 28 cycles) was left as controlled debt by the reviews.

## What blocks a Tethys mode, from smallest to largest

1. **The world chosen before the title.** The title is an engine page (OpeningPages.title) that knows one world. A
   world question before it, each world with its default renderer (Tethys the Spectrum), is small: an engine page and
   a hint, as the renderer per world asked.
2. **Naval mechanics.** Mostly already there: a passage of its own kind with its time (BX-01's shuttle run is one: six
   hours, crossed as any road is; the ferries of the Book of Faces; the Dorothea's voyage). Space lanes are passages
   between stations and planets. What is missing is the ship as a place the company is aboard while it travels.
3. **Making a crew.** Creation is the fantasy domain's (ancestries, callings, standings). Tethys has classes of its own
   (the owner), each with its emblem in its own encyclopedia; a first episode can begin with a fixed crew of them, and a
   crew of roles is the ship-as-company work.
4. **Presentation.** The paintings and portraits are Westernesse's corpus, and the Spectrum needs them as much as the
   painted page does (the owner, after: "the spectrum _does_ need paintings, both portraits and backgrounds"). Tethys
   wants its own: backgrounds for its stations, planets and the Moon (the owner is making a moon terrain), and
   portraits for its callings. And its own classes, with encyclopedia emblems for its own ontologies. The TV script
   (scripts/tv-episode.ts) plays any campaign's lines.
5. **Fights.** The fight engine and its SRD rules are the fantasy domain's. A first episode can fight with its own
   catalog of weapons on the same engine; ship-to-ship combat is new.
6. **Endless episodes.** The largest: world generation is Westernesse's (WorldAssembler: countries, hexes, provinces,
   Deem templates with fantasy names and tables). An endless serial wants a Tethys generator: systems, stations and
   wrecks as places, factions and rival captains, and episodes drawn from Deem tables. That is the "replace large
   chunks of how Westernesse models the world" the owner names, and it is where the separation must be real.

## What is viable now

A first slice is within reach without the separation's last mile, because it needs no generator:

- **Tethys, one episode:** BX-01 grown into one melodramatic serial episode as an authored, canonless campaign: Halcyon
  Station, a rival captain with a grudge, a derelict that should not be answering hails, a betrayal and a cliffhanger.
  Written in Kyr with its own small rules (its weapons, its credits), its crew fixed, its places painted (a station,
  the derelict, a moon) and its faces portraits of its own classes.
- **The world chosen before the title:** Westernesse or Tethys, each with its default renderer (Tethys the Spectrum),
  an engine page and a hint.
- **Its TV episode:** the episode watched as a serial, the speaker large (the TV work of 13 December).

That proves the mode and the separation's contract on a real episode. The endless, generated serial is the later step,
and the right forcing function for the platform's last mile (OR-8583's interpreter and the generator ports), not a
blocker for the first.

Row: OR-8589.
