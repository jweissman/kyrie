import { appendFileSync, writeFileSync } from 'node:fs';
import { EntityIndex, Spatial, type Entity } from 'kyr-lang';
import type { Campaign } from '../../src/campaign/campaign';
import { StartSnapshots } from '../../src/session/start-snapshots';
import { FreshSeeds } from '../../src/world/fresh-seeds';
import { ReferenceSettlement } from '../../src/world/reference-settlement';
import { SettlementArchetypes } from '../../src/world/settlement-archetypes';
import { StockOpenings } from '../../src/world/stock-openings';
import { WorldDrawings } from '../../src/world/world-drawings';
import { WorldGrid } from '../../src/world/world-grid';
import type { Region } from '../../src/world/region-writer';
import places from '../../data/generation/tables/places.json';
import library from '../../data/openings/library.json';
import { Creation } from '../../web/engine/creation';
import { EngineCreation } from '../../web/engine/engine-creation';
import { EngineStarts } from '../../web/engine/engine-starts';
import { Scenarios } from '../../web/scenarios';
import { NoviceCountry } from '../novice-country';
import { QuantityDungeon } from './dungeon';
import type { Reading } from './measures';

// A hundred starts rolled and sampled (the owner, 19 December: "roll 100 random starting environments and sample them;
// you should have starts in every terrain. Once we have more openings you should hit every opening type. The town you
// start in should have basics and at least some unusual sites. There's a dungeon in your hex"; OR-8735). Each start is
// a new life as the page makes one: a seed drawn as the title draws one and taken by FreshSeeds as a new life's is,
// its life made at once by creation's own defaults (EngineCreation.rolled: Set out now), and begun by the page's
// engine (EngineStarts), its far placements held back as every client begins. Read of each:
// - its country's terrain, the first town's archetype, the opening it begins in and its reason for coming;
// - the first town's basics (a bed, a trader, a healer: the house, the store, the shrine), read as rooms of the town,
//   and its unusual sites, the town's other rooms (an antler tavern, a wick-maker's shop), each by its name;
// - the first dungeon, the nearest site with two levels held (QuantityDungeon), and whether it is in the town's hex:
//   its way in within two hexes' walk of the town's heart (AGENTS.md: "in its hex, or within two"; a hex is an hour's
//   walk, Terrain);
// - the situations and kits begun with the life (its installations near enough to be installed at the start, those
//   held only through its first frame among them; the far ones held back), and every story the drawing placed in the
//   country.
// The drawn reading (drawn) is the first of these alone, without a world written: cheap enough for every push.
export interface Start {
  seed: string; terrain: string; archetype?: string; opening?: string; origin?: string; town?: string;
  basics: { bed: boolean; trader: boolean; healer: boolean }; unusual: string[]; sites: string[];
  dungeon?: { name: string; minutes: number; held: number }; inHex: boolean;
  situations: string[]; placed: string[]; ms: number;
}
export interface Drawn { seed: string; terrain: string; archetype?: string; opening?: string; encounters: string[] }
export class QuantityStarts {
  static readonly starts = 100;
  // Two hexes' walk, in minutes (a hex an hour's walk by road: Terrain).
  static readonly hex = 120;
  // Every terrain a world's first country is drawn in (data/generation/tables/places.json's regionTerrain), and every
  // opening a life can begin in (data/openings/library.json).
  static readonly terrains: readonly string[] = places.regionTerrain.groups.default
    .map(x => typeof x === 'string' ? x : x.__value);
  static readonly openings: readonly string[] = library.openings.map(f => f.split('/')[0]!);
  // The seeds a census takes: syllables drawn from a fixed sequence as the title draws them (FirstChoice.seed), each
  // taken by FreshSeeds as a new life's is, so that the census is the same every night.
  static seeds(n = this.starts): string[] {
    const out: string[] = [];
    for (let i = 0; out.length < n && i < n * 4; i++) {
      let draws = 0;
      const seed = FreshSeeds.seed(() => this.syllables(`census ${i}:${draws++}`));
      if (!out.includes(seed)) { out.push(seed); }
    }
    return out;
  }
  private static syllables(at: string): string {
    const h = StartSnapshots.hash(at);
    return [...h.slice(0, 4)].map((c, i) => 'bcdfghjklmnprstvwz'[(c.charCodeAt(0) + i) % 18]!
      + 'aeiou'[(c.charCodeAt(0) >> 1) % 5]!).join('');
  }
  // What a seed's start is drawn as, before any world is written: its first country's terrain, the town's archetype
  // and the opening chosen for a new life there.
  static drawn(seed: string): Drawn {
    const { terrain, ancestry } = WorldGrid.land(seed, [0, 0]), opening = StockOpenings.chosen(seed);
    const archetype = ReferenceSettlement.country(seed, [0, 0], terrain, ancestry)
      ? (SettlementArchetypes.of(terrain) ?? SettlementArchetypes.woods).id : undefined;
    // The town's encounters drawn from the repertoire, one of each kind (uneasy.kyrt; OR-8754).
    const encounters = archetype ? ReferenceSettlement.encounters({ world: seed } as Region)
      .filter(x => x.group !== x.option).map(x => x.option) : [];
    return { seed, terrain, ...archetype ? { archetype } : {}, ...opening ? { opening } : {}, encounters };
  }
  static async run(n = this.starts): Promise<Start[]> {
    const out: Start[] = [];
    for (const seed of this.seeds(n)) {
      const s = await this.one(seed);
      out.push(s);
      console.error(`start ${seed}: ${s.terrain} ${s.opening ?? 'no opening'}, ${s.dungeon ? `${s.dungeon.name} `
        + `${s.dungeon.minutes} min` : 'no dungeon'}, ${s.situations.length} situations, ${s.ms} ms, `
        + `${Math.round(process.memoryUsage().rss / 2 ** 20)} MB`);
    }
    return out;
  }
  static async one(seed: string): Promise<Start> {
    const t = performance.now(), creation = new Creation(), made = new EngineCreation();
    const starts = new EngineStarts(creation, () => undefined), setting = await creation.generate(seed);
    made.begun(setting, { campaign: Creation.generated, seed });
    const r = made.rolled(), at = EngineStarts.at(r) ?? {}, session = await starts.made(r);
    // What the life holds only through its first frame (PlaySession.soon: the town's goings-on, OR-7850) it begins
    // with all the same, taken up at once after it: read before, a start had seemed to begin with ten (OR-8824).
    await session.soon();
    const { region, placements } = await WorldDrawings.of(seed, Scenarios.source(), {});
    const c = session.campaign, first = region.settlements[0];
    const town = first ? c.module.entities.find(e => e.id === `region__${first.id}`) : undefined;
    const rooms = town ? this.rooms(c, town.id) : [];
    const basics = { bed: rooms.some(e => /_taproom$/.test(e.id)), trader: rooms.some(e => /_shop$/.test(e.id)),
      healer: rooms.some(e => /_shrine$/.test(e.id)) };
    const dungeon = town ? this.dungeon(c, `${town.id}_green`) : undefined, { archetype } = this.drawn(seed);
    return { seed, terrain: region.terrain, ...archetype ? { archetype } : {},
      ...at.opening ? { opening: at.opening } : {}, ...r.origin ? { origin: r.origin } : {},
      ...town ? { town: town.name } : {}, basics, unusual: this.unusual(rooms, town?.id ?? '', at.opening),
      sites: this.sites(rooms, town?.id ?? '', at.opening),
      ...dungeon ? { dungeon } : {}, inHex: !!dungeon && dungeon.minutes <= this.hex,
      situations: this.situations(c, at.opening), placed: [...new Set(placements.map(p => p.scenario))].sort(),
      ms: Math.round(performance.now() - t) };
  }
  // The town's own rooms, those of what is staged in it besides (a room grown in the barley): every place it contains.
  private static rooms(c: Campaign, town: string): Entity[] {
    const byId = EntityIndex.of(c.module.entities).byId;
    return c.module.entities.filter(e => e.space && e.id !== town
      && Spatial.ancestry(byId, e.id).some(a => a.id === town));
  }
  // The town's rooms beyond its basics, its heart and the way in: the house's other rooms, a shop, a loft, what a
  // situation staged in it holds. Not the wild beside it, the deep under it or the opening's rooms: a room's name once
  // for each thing staged (a situation's rooms are one site).
  private static unusual(rooms: Entity[], town: string, opening?: string): string[] {
    return [...this.unusualByKind(rooms, town, opening).values()].sort();
  }
  // The same sites by kind, as one start's town is compared with another's: a room of the town by its id within the
  // town (ant_upstairs, wk_shop), whatever the town is called; a situation's by its installation.
  private static sites(rooms: Entity[], town: string, opening?: string): string[] {
    return [...this.unusualByKind(rooms, town, opening).keys()].map(k => k.startsWith(`${town}_`)
      ? k.slice(town.length + 1) : k).sort();
  }
  private static unusualByKind(rooms: Entity[], town: string, opening?: string): Map<string, string> {
    const plain = new RegExp(`^${town}_(green|shop|taproom|shrine|approach|room|wood|ud|${opening ?? '-'})(_|$)`);
    const seen = new Map<string, string>();
    for (const e of rooms.filter(e => e.space!.kind !== 'site' && e.space!.kind !== 'level' && !plain.test(e.id))) {
      const key = e.id.includes('__') && !e.id.startsWith('region__') ? e.id.split('__')[0]! : e.id;
      if (!seen.has(key)) { seen.set(key, e.name); }
    }
    return seen;
  }
  // The first dungeon from the town's heart: the nearest site with two levels held, each with a boss and a cache.
  private static dungeon(c: Campaign, heart: string): Start['dungeon'] {
    const country = { ...NoviceCountry.read(c, c.world.one('at', c.playerActor!) ?? ''), start: heart };
    const d = QuantityDungeon.first(c, country);
    return d ? { name: d.name, minutes: d.minutes, held: d.held } : undefined;
  }
  // What the life begins with besides the world itself, its origin, its arrival and the opening it begins in, and
  // the word of mouth of stories placed further off: each situation, scenario or kit by its installation's name.
  private static situations(c: Campaign, opening?: string): string[] {
    const plain = new Set(['canon', 'region', 'origin', 'arrival', ...opening ? [opening] : []]);
    return [...new Set(c.installations.filter(m => !plain.has(m.id) && !/^word\d*$/.test(m.id) && !/Word\d/.test(m.id))
      .map(m => m.name.split(':')[0]!.trim()))].sort();
  }
  // The census's numbers: terrains and openings begun in, of all; the share of starts with a dungeon in the hex, with
  // a town's basics and with an unusual site; the situations and kits begun with, of every start, and how often each.
  static terrainsMet(xs: (Start | Drawn)[]): Reading {
    const met = new Set(xs.map(x => x.terrain)), missing = this.terrains.filter(t => !met.has(t));
    return { value: met.size, note: `${[...met].sort().join(', ')} of ${this.terrains.length}`
      + `${missing.length ? `; never ${missing.join(', ')}` : ''}` };
  }
  static openingsMet(xs: (Start | Drawn)[]): Reading {
    const met = new Set(xs.flatMap(x => x.opening ? [x.opening] : []));
    const missing = this.openings.filter(o => !met.has(o));
    return { value: met.size, note: `${[...met].sort().join(', ')} of ${this.openings.length}`
      + `${missing.length ? `; never ${missing.join(', ')}` : ''}` };
  }
  static share(xs: Start[] | undefined, holds: (s: Start) => boolean, what: string): Reading {
    if (!xs?.length) { return { value: null, note: 'not read' }; }
    const out = xs.filter(s => !holds(s));
    return { value: Math.round(100 * (xs.length - out.length) / xs.length), note: `${xs.length - out.length} of `
      + `${xs.length}${out.length ? `; ${what}: ${out.slice(0, 4).map(s => s.seed).join(', ')}` : ''}` };
  }
  // The unusual sites found across the starts, each by its kind (sites), and how often each: the repertoire a town is
  // drawn from, as the census meets it (OR-8754); or, drawn before any world is written, the encounters drawn.
  static sitesMet(xs: (Start | Drawn)[] | undefined): Reading {
    if (!xs?.length) { return { value: null, note: 'not read' }; }
    const n = new Map<string, number>();
    for (const s of xs.flatMap(x => 'sites' in x ? x.sites : x.encounters)) { n.set(s, (n.get(s) ?? 0) + 1); }
    return { value: n.size, note: [...n].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))
      .map(([k, v]) => `${k} ${v}`).join(', ') };
  }
  static situationsMet(xs: Start[] | undefined): Reading {
    if (!xs?.length) { return { value: null, note: 'not read' }; }
    const n = new Map<string, number>();
    for (const s of xs.flatMap(x => x.situations)) { n.set(s, (n.get(s) ?? 0) + 1); }
    return { value: n.size, note: [...n].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))
      .map(([k, v]) => `${k} ${v}`).join(', ') };
  }
  // The census kept where it is read: the night's summary and the file QUANTITY_STARTS names.
  static keep(xs: Start[]): void {
    const table = `## A hundred starts sampled\n\n${this.said(xs).join('\n')}\n`;
    const summary = process.env.GITHUB_STEP_SUMMARY, kept = process.env.QUANTITY_STARTS;
    if (summary) { appendFileSync(summary, table); }
    if (kept) { writeFileSync(kept, table); }
  }
  // The census said as a table, a start a row, and its numbers under it.
  static said(xs: Start[]): string[] {
    return ['| Seed | Terrain | Opening | Town | Basics | Unusual | Dungeon | Begun with |',
      '|---|---|---|---|---|---|---|---|', ...xs.map(s => this.row(s)), '',
      `- terrains: ${this.terrainsMet(xs).value} (${this.terrainsMet(xs).note})`,
      `- openings: ${this.openingsMet(xs).value} (${this.openingsMet(xs).note})`,
      `- a dungeon in the hex: ${this.share(xs, s => s.inHex, 'none').note}`,
      `- a town's basics: ${this.share(xs, s => Object.values(s.basics).every(Boolean), 'without').note}`,
      `- an unusual site: ${this.share(xs, s => s.unusual.length > 0, 'without').note}`,
      `- unusual sites, by kind: ${this.sitesMet(xs).value} (${this.sitesMet(xs).note})`,
      `- situations and kits begun with: ${this.situationsMet(xs).value} (${this.situationsMet(xs).note})`];
  }
  private static row(s: Start): string {
    const d = s.dungeon;
    return `| ${s.seed} | ${s.terrain} | ${s.opening ?? '—'} | ${s.town ?? '—'} | `
      + `${['bed', 'trader', 'healer'].filter(k => s.basics[k as keyof Start['basics']]).join(', ')} | `
      + `${s.unusual.join('; ')} | ${d ? `${d.name} (${d.minutes} min, ${d.held} held)` : '—'} | `
      + `${s.situations.join('; ')} |`;
  }
}

if (import.meta.main) {
  const args = process.argv.slice(2), n = Number(/^--n=(\d+)$/.exec(args.find(a => a.startsWith('--n=')) ?? '')?.[1]
    ?? QuantityStarts.starts);
  if (args.includes('--drawn')) {
    const xs = QuantityStarts.seeds(n).map(s => QuantityStarts.drawn(s));
    console.log(JSON.stringify({ terrains: QuantityStarts.terrainsMet(xs), openings: QuantityStarts.openingsMet(xs),
      encounters: QuantityStarts.sitesMet(xs) }));
  } else {
    console.log(QuantityStarts.said(await QuantityStarts.run(n)).join('\n'));
  }
}
