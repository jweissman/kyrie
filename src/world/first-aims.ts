import type { BundleRequest } from '../campaign/module-bundle';
import type { Region, Settlement } from './region-writer';
import { RegionUndertown } from './region-undertown';
import { ModuleSource } from './kyr-values';
import { SettlementWriter } from './settlement-writer';
import { Career } from './career';
import { KyrTemplates } from './kyr-template';
import text from '../../data/career/first-aims.kyrt' with { type: 'text' };

type Files = Record<string, string>;

// The First Aims (the owner's direction of 24 November, §9; OR-443): one optional, nested undertaking a new life may
// take up or never, written as a module of its own in the first world, as the Rì's commission is (Career). Three
// levels: the horizon, a chapter of the country's book (its installation, "First aims"); the undertaking within it,
// an aim (finding your feet in the country); and what it is made of, each a milestone recognised from the world's facts
// as it comes, whether or not the aim was ever followed: the workings under the first town found and gone down into,
// and explored to their second level; someone found who would go with you; Dun Rìerdan, the Rì's city, learnt of.
// Available, followed and achieved are apart: the aim is available once two of its parts are done (what was done
// before counts), followed only if the player chooses it, and achieved when all of it is, by its own milestone. Each
// is given its worth once (Milestones), and the end of it is told once. Its Kyr is the author's, in
// data/career/first-aims.kyrt (OR-2560); this places it and fills it.
export class FirstAims {
  static readonly id = 'aims';
  static readonly template = KyrTemplates.parse(text);
  // The rooms of the workings under the town a company comes to first, and those two levels down (the undertown's
  // template: data/generation/town/undertown.kyrt), as the town has them.
  static readonly found = ['cellar', 'crypt', 'adit'];
  static readonly explored = ['nest', 'drain', 'undercroft', 'charnel', 'face', 'brood'];
  // The workings' rooms the town has, as the region writes and exports them (RegionWriter), by their own names.
  // Read once a start for each town (OR-7850): the town's workings written whole to read which rooms they hold had
  // been 37 ms each time, twice at a start (the company's ids, RegionWriter; its standing, Standings). Kept on the
  // region itself, apart from what it is (not enumerable: no key or copy of it holds it).
  static rooms(region: Region, home: Settlement | undefined): { found: string[]; explored: string[] } {
    if (!home || !RegionUndertown.noticed(region, home)) { return { found: [], explored: [] }; }
    const kept = FirstAims.kept(region), had = kept.get(home.id);
    if (had) { return { found: [...had.found], explored: [...had.explored] }; }
    const lines = ModuleSource.text(RegionUndertown.lines(region, home)).join('\n');
    const rooms = { found: this.found.filter(r => lines.includes(`Place ${home.id}_u_${r} `)),
      explored: this.explored.filter(r => lines.includes(`Place ${home.id}_u_${r} `)) };
    kept.set(home.id, rooms);
    return { found: [...rooms.found], explored: [...rooms.explored] };
  }
  private static readonly roomsKey = Symbol('first aims rooms');
  private static kept(region: Region): Map<string, { found: string[]; explored: string[] }> {
    const on = region as unknown as Record<symbol, Map<string, { found: string[]; explored: string[] }>>;
    if (!on[FirstAims.roomsKey]) {
      Object.defineProperty(region, FirstAims.roomsKey, { value: new Map(), enumerable: false });
    }
    return on[FirstAims.roomsKey]!;
  }
  // The town the life begins in, as the commission finds it.
  static home(region: Region, start?: { place?: string; approach?: { settlement: string } }): Settlement | undefined {
    const id = start?.approach?.settlement ?? /^(s\d+)_/.exec(start?.place ?? '')?.[1];
    return region.settlements.find(s => s.id === id) ?? region.settlements[0];
  }
  static write(region: Region, home: Settlement | undefined, at: { root: string; files: Files; career: boolean })
    : BundleRequest | undefined {
    const { found, explored } = this.rooms(region, home);
    if (!home || !found.length || !explored.length) { return undefined; }
    const dir = `${at.root}/${this.id}`, rooms = [...found, ...explored];
    const parts = ['dungeon_explored', 'help_gained', ...at.career ? ['far_learnt'] : []];
    // Two of its first three things done, and the undertaking is there to take up (what was done before counts): not
    // on the first of them, which a companion met on the road is, so that the first day keeps its few aims.
    const first = ['dungeon_found', 'help_gained', ...at.career ? ['far_learnt'] : []];
    const any = first.flatMap((a, i) => first.slice(i + 1).map(b => `(achieved(${a}) and achieved(${b}))`)).join(' or ');
    const values = { home: home.name, region: region.name, first: found[0]!, found: this.been(found),
      explored: this.been(explored), any, parts: parts.map(p => `achieved(${p})`).join(' and '),
      far: at.career ? ', and learn where Dun Rìerdan lies' : '', career: at.career ? '1' : '' };
    const source = [KyrTemplates.written(this.template, 'head', values),
      ...rooms.map(room => KyrTemplates.written(this.template, 'room', { room })),
      KyrTemplates.written(this.template, 'body', values)].join('');
    at.files[`${dir}/module.json`] = JSON.stringify({ version: 1, source: `${this.id}.kyr`, rules: ['world'],
      globals: ['party'], imports: ['party', ...rooms, 'company', ...at.career ? ['far', 'posted'] : []],
      roles: Object.fromEntries([['party', { type: 'group' }], ...[...rooms, 'company', ...at.career ? ['posted'] : []]
        .map(r => [r, { type: 'place' }]),
        ...at.career ? [['far', { type: 'fact' }]] : []]) });
    at.files[`${dir}/${this.id}.kyr`] = source;
    return { id: this.id, bundle: `${dir}/module.json`, chapter: true, imports: { party: 'region.party',
      ...Object.fromEntries(rooms.map(r => [r, `region.${home.id}_u_${r}`])), ...this.places(region, home, at.career),
      ...at.career ? { far: 'career.commission' } : {} } };
  }
  // Where those parts lead, as the town has them: where its travellers sit, and where the proclamation is posted.
  private static places(region: Region, home: Settlement, career: boolean): Record<string, string> {
    const sits = SettlementWriter.rooms(region, home).taproom ? `${home.id}_taproom` : `${home.id}_green`;
    return { company: `region.${sits}`, ...career ? { posted: `region.${Career.posted(home.id)}` } : {} };
  }
  // Having been in any of these rooms.
  private static been(rooms: string[]): string { return rooms.map(n => `been(party, ${n})`).join(' or '); }
}
