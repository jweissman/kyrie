import '../../src/boot/preload';
import { appendFileSync, writeFileSync } from 'node:fs';
import { PendingPlacements } from '../../src/campaign/pending-placements';
import { EntityIndex, Spatial, type Entity } from 'kyr-lang';
import type { Campaign } from '../../src/campaign/campaign';
import { StartSnapshots } from '../../src/session/start-snapshots';
import { FreshSeeds } from '../../src/world/fresh-seeds';
import { ReferenceSettlement } from '../../src/world/reference-settlement';
import { SettlementArchetypes } from '../../src/world/settlement-archetypes';
import { Origins } from '../../src/world/origins';
import { WorldDrawings } from '../../src/world/world-drawings';
import { WorldGrid } from '../../src/world/world-grid';
import type { Region } from '../../src/world/region-writer';
import places from '../../data/generation/tables/places.json';
import { Creation } from '../../web/engine/creation';
import { EngineCreation } from '../../web/engine/engine-creation';
import { EngineStarts } from '../../web/engine/engine-starts';
import { Scenarios } from '../../web/scenarios';
import { NoviceCountry } from '../novice-country';
import { QuantityDungeon } from './dungeon';
import { QuantityTwins } from './twins';
import { RegionUndertown } from '../../src/world/region-undertown';
import type { Reading } from './measures';
import { Played } from '../../test/support/played';

// A hundred starts rolled and sampled (the owner, 19 December: "roll 100 random starting environments and sample them;
// you should have starts in every terrain. Once we have more openings you should hit every opening type. The town you
// start in should have basics and at least some unusual sites. There's a dungeon in your hex"; OR-8735). Each start is
// a new life as the page makes one: a seed drawn as the title draws one and taken by FreshSeeds as a new life's is,
// its life made at once by creation's own defaults (EngineCreation.rolled: Set out now), and begun by the page's
// engine (EngineStarts), its far placements held back as every client begins. Read of each:
// - its country's terrain, the first town's archetype, its reason for coming and whom it meets first, on the way in;
// - the first town's basics (a bed, a trader, a healer: the house, the store, the shrine), read as rooms of the town,
//   and its unusual sites, the town's other rooms (an antler tavern, a wick-maker's shop), each by its name;
// - the first dungeon, the nearest site with two levels held (QuantityDungeon), and whether it is in the town's hex:
//   its way in within two hexes' walk of the town's heart (AGENTS.md: "in its hex, or within two"; a hex is an hour's
//   walk, Terrain);
// - the situations and kits begun with the life (its installations near enough to be installed at the start, those
//   held only through its first frame or past its first act among them; the far ones held back), and every story
//   the drawing placed in the country.
// The drawn reading (drawn) is the first of these alone, without a world written: cheap enough for every push.
export interface Start {
  seed: string; terrain: string; archetype?: string; opening?: string; origin?: string; met?: string; town?: string;
  basics: { bed: boolean; trader: boolean; healer: boolean }; unusual: string[]; sites: string[];
  dungeon?: { name: string; minutes: number; held: number; kind?: string; levels?: number; bosses?: string[];
    caches?: number[] }; inHex: boolean;
  situations: string[]; placed: string[]; ms: number;
  // Each name two places the map can show are called by, with what installs each (QuantityTwins, OR-9213).
  twins?: string[];
}
export interface Drawn { seed: string; terrain: string; archetype?: string; encounters: string[] }
export class QuantityStarts {
  static readonly starts = 100;
  // Two hexes' walk, in minutes (a hex an hour's walk by road: Terrain).
  static readonly hex = 120;
  // Every terrain a world's first country is drawn in (data/generation/tables/places.json's regionTerrain).
  static readonly terrains: readonly string[] = places.regionTerrain.groups.default
    .map(x => typeof x === 'string' ? x : x.__value);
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
  // What a seed's start is drawn as, before any world is written: its first country's terrain and the town's archetype.
  static drawn(seed: string): Drawn {
    const { terrain, ancestry } = WorldGrid.land(seed, [0, 0]);
    const archetype = ReferenceSettlement.country(seed, [0, 0], terrain, ancestry)
      ? (SettlementArchetypes.of(terrain) ?? SettlementArchetypes.woods).id : undefined;
    // The town's encounters drawn from the repertoire, one of each kind (uneasy.kyrt; OR-8754).
    const encounters = archetype ? ReferenceSettlement.encounters({ world: seed } as Region)
      .filter(x => x.group !== x.option).map(x => x.option) : [];
    return { seed, terrain, ...archetype ? { archetype } : {}, encounters };
  }
  static async run(n = this.starts): Promise<Start[]> {
    const out: Start[] = [];
    for (const seed of this.seeds(n)) {
      const s = await this.one(seed);
      out.push(s);
      console.error(`start ${seed}: ${s.terrain}, ${this.begins(s)}, ${s.dungeon ? `${s.dungeon.name} `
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
    // And what it holds near past the first act (PendingPlacement.due: a story to its day, the price on the raiders and
    // the toll until they are come to), in the world as much, taken up the same way: held, the census had lost them
    // from what a life begins with (OR-9513: 20 to 17).
    const due = PendingPlacements.held(session.campaign).filter(p => p.due !== undefined).map(p => p.id);
    if (due.length) { await Played.leg(session, `take-up:${due.join(',')}`); }
    const { region, placements } = await WorldDrawings.of(seed, Scenarios.source(), {});
    const c = session.campaign, first = region.settlements[0];
    const town = first ? c.module.entities.find(e => e.id === `region__${first.id}`) : undefined;
    const rooms = town ? this.rooms(c, town.id) : [];
    const basics = { bed: rooms.some(e => /_taproom$/.test(e.id)), trader: rooms.some(e => /_shop$/.test(e.id)),
      healer: rooms.some(e => /_shrine$/.test(e.id)) };
    const dungeon = town ? this.dungeon(c, `${town.id}_green`, RegionUndertown.art(region)) : undefined;
    const { archetype } = this.drawn(seed), origin = (await Origins.load(Scenarios.source()))
      .find(o => o.manifest.id === r.origin)?.manifest;
    const met = origin && Origins.met(origin, region, placements, r.party[0]);
    return { seed, terrain: region.terrain, ...archetype ? { archetype } : {},
      ...at.opening ? { opening: at.opening } : {}, ...r.origin ? { origin: r.origin } : {}, ...met ? { met } : {},
      ...town ? { town: town.name } : {}, basics, unusual: this.unusual(rooms, town?.id ?? '', at.opening),
      sites: this.sites(rooms, town?.id ?? '', at.opening),
      ...dungeon ? { dungeon } : {}, inHex: !!dungeon && dungeon.minutes <= this.hex,
      situations: this.situations(c, at.opening), placed: [...new Set(placements.map(p => p.scenario))].sort(),
      twins: QuantityTwins.of(c).map(x => QuantityTwins.said(x)), ms: Math.round(performance.now() - t) };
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
  // The first dungeon from the town's heart: the nearest site with two levels held, each with a boss and a cache; and
  // what it varies by (the owner, 19 December: "more variation in town/dungeon/monster design, more depth"): its kind
  // (the deep's art: the first town's, RegionUndertown), how many levels it has, who leads each of its first two
  // levels (the strongest band's kind, QuantityDungeon.boss) and what each of them holds to carry home.
  private static dungeon(c: Campaign, heart: string, kind: string): Start['dungeon'] {
    const country = { ...NoviceCountry.read(c, c.world.one('at', c.playerActor!) ?? ''), start: heart };
    const d = QuantityDungeon.first(c, country);
    const first = d?.levels.slice(0, 2) ?? [];
    return d ? { name: d.name, minutes: d.minutes, held: d.held, kind, levels: d.levels.length,
      bosses: first.map(l => QuantityDungeon.kind(c, l.boss)), caches: first.map(l => l.cache) } : undefined;
  }
  // What the life begins with besides the world itself, its origin, its arrival and the opening it begins in, and
  // the word of mouth of stories placed further off: each situation, scenario or kit by its installation's name.
  private static situations(c: Campaign, opening?: string): string[] {
    const plain = new Set(['canon', 'region', 'origin', 'arrival', ...opening ? [opening] : []]);
    return [...new Set(c.installations.filter(m => !plain.has(m.id) && !/^word\d*$/.test(m.id) && !/Word\d/.test(m.id))
      .map(m => m.name.split(':')[0]!.trim()))].sort();
  }
  // The census's numbers: terrains begun in, of all, and the different beginnings; the share of starts with a dungeon
  // in the hex, with a town's basics and with an unusual site; the situations and kits begun with, of every start, and
  // how often each.
  static terrainsMet(xs: (Start | Drawn)[]): Reading {
    const met = new Set(xs.map(x => x.terrain)), missing = this.terrains.filter(t => !met.has(t));
    return { value: met.size, note: `${[...met].sort().join(', ')} of ${this.terrains.length}`
      + `${missing.length ? `; never ${missing.join(', ')}` : ''}` };
  }
  // How a life begins: its reason for coming, and whom it meets first on the way in (or the opening it was asked for).
  static begins(s: Start): string { return s.opening ?? [s.origin ?? 'no reason', s.met ?? 'no one'].join(', '); }
  // The different beginnings of the starts, by both, the commonest first.
  static beginningsMet(xs: Start[]): Reading {
    const n = new Map<string, number>();
    for (const b of xs.map(x => this.begins(x))) { n.set(b, (n.get(b) ?? 0) + 1); }
    return { value: n.size, note: [...n].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))
      .map(([k, v]) => `${k} ${v}`).join('; ') };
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
  // The first dungeon's kinds, by the country's terrain (terrain: kind count, …).
  static deepKinds(xs: Start[] | undefined): Reading {
    if (!xs?.length) { return { value: null, note: 'not read' }; }
    const n = new Map<string, number>();
    for (const s of xs) { if (s.dungeon?.kind) { n.set(`${s.terrain} ${s.dungeon.kind}`, (n.get(`${s.terrain} ${s.dungeon.kind}`) ?? 0) + 1); } }
    return { value: new Set(xs.flatMap(s => s.dungeon?.kind ? [s.dungeon.kind] : [])).size,
      note: [...n].sort().map(([k, v]) => `${k} ${v}`).join(', ') };
  }
  // Who leads the first dungeon's first two levels, by kind, across the starts: how many kinds, and how often each.
  static bosses(xs: Start[] | undefined): Reading {
    if (!xs?.length) { return { value: null, note: 'not read' }; }
    const n = new Map<string, number>();
    for (const s of xs) {
      (s.dungeon?.bosses ?? []).forEach((b, i) => { if (b) { n.set(`${i + 1}:${b}`, (n.get(`${i + 1}:${b}`) ?? 0) + 1); } });
    }
    const kinds = new Set([...n.keys()].map(k => k.slice(k.indexOf(':') + 1)));
    return { value: kinds.size, note: [1, 2].map(l => `level ${l}: ${[...n].filter(([k]) => k.startsWith(`${l}:`))
      .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).map(([k, v]) => `${k.slice(2)} ${v}`).join(', ')}`)
      .join('; ') };
  }
  // What the first dungeon's first two levels hold to carry home (QuantityDungeon's cache, at what a dealer pays):
  // the least of either across the starts, and each level's median.
  static caches(xs: Start[] | undefined): Reading {
    const each = (xs ?? []).flatMap(s => s.dungeon?.caches?.length ? [s.dungeon.caches] : []);
    if (!each.length) { return { value: null, note: 'not read' }; }
    const mid = QuantityStarts.median, first = each.map(c => c[0] ?? 0);
    const second = each.flatMap(c => c.length > 1 ? [c[1]!] : []);
    return { value: Math.min(...first, ...second), note: `level 1 median ${mid(first)} (${Math.min(...first)} to `
      + `${Math.max(...first)}), level 2 median ${mid(second)} (${Math.min(...second)} to ${Math.max(...second)})` };
  }
  private static median(this: void, v: number[]): number {
    return [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)] ?? 0;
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
      `- beginnings: ${this.beginningsMet(xs).value} (${this.beginningsMet(xs).note})`,
      `- a dungeon in the hex: ${this.share(xs, s => s.inHex, 'none').note}`,
      `- a town's basics: ${this.share(xs, s => Object.values(s.basics).every(Boolean), 'without').note}`,
      `- an unusual site: ${this.share(xs, s => s.unusual.length > 0, 'without').note}`,
      `- unusual sites, by kind: ${this.sitesMet(xs).value} (${this.sitesMet(xs).note})`,
      `- situations and kits begun with: ${this.situationsMet(xs).value} (${this.situationsMet(xs).note})`,
      `- the first dungeon's kinds: ${this.deepKinds(xs).value} (${this.deepKinds(xs).note})`,
      `- who leads its first two levels, by kind: ${this.bosses(xs).value} (${this.bosses(xs).note})`,
      `- what its first two levels hold: least ${this.caches(xs).value} (${this.caches(xs).note})`];
  }
  private static row(s: Start): string {
    const d = s.dungeon;
    return `| ${s.seed} | ${s.terrain} | ${s.opening ?? '—'} | ${s.town ?? '—'} | `
      + `${['bed', 'trader', 'healer'].filter(k => s.basics[k as keyof Start['basics']]).join(', ')} | `
      + `${s.unusual.join('; ')} | ${d ? `${d.name} (${d.kind ?? '?'}, ${d.minutes} min, ${d.held} held of `
        + `${d.levels ?? '?'}; ${(d.bosses ?? []).join(', ')}; ${(d.caches ?? []).join(', ')})` : '—'} | `
      + `${s.situations.join('; ')} |`;
  }
}

if (import.meta.main) {
  const args = process.argv.slice(2), n = Number(/^--n=(\d+)$/.exec(args.find(a => a.startsWith('--n=')) ?? '')?.[1]
    ?? QuantityStarts.starts);
  if (args.includes('--drawn')) {
    const xs = QuantityStarts.seeds(n).map(s => QuantityStarts.drawn(s));
    console.log(JSON.stringify({ terrains: QuantityStarts.terrainsMet(xs),
      encounters: QuantityStarts.sitesMet(xs) }));
  } else {
    console.log(QuantityStarts.said(await QuantityStarts.run(n)).join('\n'));
  }
}
