import data from '../../data/career/career.json';
import text from '../../data/career/career.kyrt' with { type: 'text' };
import { KyrTemplates } from './kyr-template';
import { WrittenModule } from './written-module';
import type { BundleRequest } from '../campaign/module-bundle';
import type { Region, Site } from './region-writer';
import { Countries } from './countries';
import { Draw } from './land/draw';
import { RegionEcology } from './region-ecology';
import { RegionUndertown } from './region-undertown';
import { Vantage } from './vantage';
import { WorldGrid } from './world-grid';
import { WorldShape } from './world-shape';
import { RegionGeography } from './region-geography';
import { RegionBorders } from './region-borders';
import { Borders, type Side } from './land/borders';

export interface Dragon { at: [number, number]; name: string; bearing: string }
type Files = Record<string, string>;

// The hunter's career in a generated world (CR-01;
// doc/architecture/mission-22/career-phase1.md (archived: docs-prune-2026-12-28), phase 2), by three
// modules and no framework:
// - the Rì's commission, found by searching beneath the first town's notice after its own jobs (career);
// - the world's one named dragon, laired in the nearest mountain country beyond the first, written into that country
//   when it is drawn (career_lair);
// - the royal game-warden, written into the canon's Dun Rìerdan when its country is drawn (career_warden).
// The dragon's death is recorded only by the fight that did it (felled, see Aftermath.felled), which teaches the
// commission's own fact; the warden pays on that fact, once, and the company is a knight of the Rì's after. Each
// module's Kyr is the author's, in data/career/career.kyrt; this places them and fills them.
export class Career {
  static readonly id = 'career';
  static readonly template = KyrTemplates.parse(text);
  static readonly habitats = new Set(['cave', 'fells', 'heights']);
  // The world's dragon, by the seed alone: the nearest country beyond the first, ring by ring and in a fixed order
  // within each ring, whose land is mountain, and which no sea, no authored country and no city of the canon holds.
  static dragon(seed: string, first: string): Dragon | undefined {
    const authored = Countries.plan(seed, first);
    for (let ring = 1; ring <= 4; ring++) {
      for (let y = -ring; y <= ring; y++) {
        for (let x = -ring; x <= ring; x++) {
          if (Math.max(Math.abs(x), Math.abs(y)) !== ring || WorldShape.at(x, y) || WorldShape.seated(x, y)
            || authored.has(WorldGrid.id(x, y)) || WorldGrid.land(seed, [x, y]).terrain !== 'mountain') { continue; }
          const name = new Draw(`${seed}:career:dragon`).pick(data.names);
          return { at: [x, y], name, bearing: Vantage.bearing(x, y) };
        }
      }
    }
    return undefined;
  }
  // Where it lairs in its country: at the mouth of the first of its old places that is a den of the heights, the fells
  // or a cave (a mine, a tower on the fell), not a great work.
  static den(region: Region): Site | undefined {
    return region.sites.find(s => !s.work?.great && this.habitats.has(RegionEcology.habitat(region, s)));
  }
  // One of its modules, written of its template's lines.
  private static module(files: Files, dir: string, [group, values]: [string, Files], manifest: object) {
    WrittenModule.put(files, `${dir}/career.kyr`, () => KyrTemplates.module(this.template, group, values, 'career'),
      { rules: ['world'], globals: ['party'], ...manifest });
  }
  private static roles(names: string[], types: Record<string, string>) {
    return { imports: ['party', ...names], roles: Object.fromEntries([['party', { type: 'group' }],
      ...names.map(n => [n, { type: types[n] ?? 'fact' }])]) };
  }
  // The commission in the first world, beneath the notice of the town the company begins in.
  static first(seed: string, region: Region, at: { root: string; files: Files; start?: { place?: string;
    approach?: { settlement: string } } }): BundleRequest[] {
    const dragon = this.dragon(seed, region.terrain), s = at.start;
    const home = s?.approach?.settlement ?? /^(s\d+)_/.exec(s?.place ?? '')?.[1] ?? region.settlements[0]?.id ?? '';
    const posting = dragon && this.posting(region, dragon, { ...at, home });
    return posting ? [posting] : [];
  }
  // What a country beyond the first is given of the career, as it is drawn: the dragon, in its own country; the warden,
  // in the city's.
  static beyond(seed: string, region: Region, at: { x: number; y: number; first: string; rid: string; root: string;
    files: Files }): BundleRequest[] {
    const dragon = this.dragon(seed, at.first), here = dragon && dragon.at[0] === at.x && dragon.at[1] === at.y;
    return [...here ? [this.lair(region, dragon, at)] : [], this.warden(region, at)]
      .filter((r): r is BundleRequest => !!r);
  }
  // Where the proclamation is posted in a town: its green, under the town's notices (the First Aims lead there).
  static posted(town: string): string { return `${town}_green`; }
  // The commission, in the first world: searched for beneath the town's own notice, never its first word, and an aim
  // from then on.
  static posting(region: Region, dragon: Dragon, at: { root: string; files: Files; home: string }): BundleRequest
    | undefined {
    const home = region.settlements.find(s => s.id === at.home) ?? region.settlements[0];
    if (!home || !RegionUndertown.noticed(region, home)) { return undefined; }
    const d = dragon, price = data.rewards.dragon, dir = `${at.root}/career`;
    const hunt = this.way(region, d.at), seat = WorldShape.seat('dun_ri'), city = seat && this.way(region, seat);
    const ways: Record<string, string> = { ...hunt ? { hunt } : {}, ...city ? { city } : {} };
    const said = `By the Rì's hand: whoever slays ${d.name}, the dragon of the high country ${d.bearing} of here, and `
      + `brings word of it to the royal game-warden at Dun Rìerdan, shall be knighted and paid ${price} crowns.`;
    this.module(at.files, dir, ['commission', { name: d.name, bearing: d.bearing,
      price: String(price), said, ...ways.hunt ? { hunt: 'hunt', huntward: ' toward hunt' } : { huntward: '' },
      ...ways.city ? { city: 'city', cityward: ' toward city' } : { cityward: '' } }],
    { ...this.roles(['green', 'notice', ...Object.keys(ways)], { green: 'place', hunt: 'place', city: 'place' }),
      exports: { commission: 'commission', slain: 'slain', knighted: 'knighted', paid: 'paid' } });
    return { id: this.id, bundle: `${dir}/module.json`, imports: { party: 'region.party',
      green: `region.${this.posted(home.id)}`,
      notice: `region.${home.id}_u_notice`,
      ...Object.fromEntries(Object.entries(ways).map(([n, w]) => [n, `region.${w}`])) } };
  }
  // The room at the end of the first country's road out on the side toward a country of the grid (the side it lies
  // furthest toward first, then the other), if a road goes out that side and not down to a sea.
  static way(region: Region, [x, y]: [number, number]): string | undefined {
    const borders = RegionGeography.atlas(region).borders ?? [];
    const sides = (Object.keys(Borders.steps) as Side[])
      .map(side => ({ side, steps: x * Borders.steps[side][0] + y * Borders.steps[side][1] }))
      .filter(s => s.steps > 0).sort((a, b) => b.steps - a.steps).map(s => s.side);
    const b = sides.map(side => borders.find(o => o.side === side)).find(o => o && !region.beyond?.[o.side]?.sea);
    return b && RegionBorders.room(b);
  }
  // The dragon, written into its country when that is drawn: at its den, taking from the country about it once a day
  // while it lives, whatever the company does; and its death in a fight the company won taught as the commission's.
  static lair(region: Region, dragon: Dragon, at: { rid: string; root: string; files: Files }): BundleRequest
    | undefined {
    const den = this.den(region);
    if (!den) { return undefined; }
    const habitat = RegionEcology.habitat(region, den), dir = `${at.root}/career_lair`;
    const raid = (data.raids as Record<string, string>)[habitat] ?? data.raids.fells;
    this.module(at.files, dir, ['lair', { name: dragon.name, raid }],
    this.roles(['den', 'slain'], { den: 'place' }));
    return { id: 'careerlair', bundle: `${dir}/module.json`, imports: { party: 'region.party',
      den: `${at.rid}.${den.id}`, slain: `${this.id}.slain` } };
  }
  // The royal game-warden, written into the canon's Dun Rìerdan when its country is drawn: an office off the city's
  // heart, its keeper the register of quarry, who pays the Rì's price on the commission's fact of the deed, once,
  // and knights the company; and for a knight, the register opened.
  static warden(region: Region, at: { rid: string; root: string; files: Files }): BundleRequest | undefined {
    const city = region.settlements.find(s => s.seat === 'dun_ri');
    if (!city) { return undefined; }
    const dir = `${at.root}/career_warden`;
    this.module(at.files, dir, ['warden', { price: String(data.rewards.dragon) }],
    this.roles(['city', 'heart', 'commission', 'slain', 'knighted', 'paid'], { city: 'place', heart: 'place' }));
    return { id: 'careerwarden', bundle: `${dir}/module.json`, imports: { party: 'region.party',
      city: `${at.rid}.${city.id}`, heart: `${at.rid}.${city.id}_green`, commission: `${this.id}.commission`,
      slain: `${this.id}.slain`, knighted: `${this.id}.knighted`, paid: `${this.id}.paid` } };
  }
}
