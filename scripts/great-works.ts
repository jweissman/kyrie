// A referee's plan before a Great Work is written in Kyr. Keep designs outside data/ so a paper encounter
// cannot give credit to an item or a monster in the census of things a player can meet.
import schools from '../data/catalog/cycles.json';
import religion from '../data/catalog/religion.json';
import monsters from '../data/catalog/monsters.json';
import makers from '../doc/design/great-works/makers.json';
import countries from '../doc/design/great-works/countries.json';
import rooms from '../doc/design/great-works/rooms.json';
import { Draw } from '../src/world/land/draw';
import { ContentCycles } from './census/cycles';

export interface WorkRoom {
  id: number; name: string; challenge: string; play: string;
  links: number[]; traps: string[];
  fight?: { species: string; count: number; level: number; tactics: string };
  cache?: { items: string[]; risk?: string };
}
export type Maker = typeof makers.necromancy;
export interface Country {
  title: string; work: string; omen: string; choice: string; rooms: WorkRoom[];
}
export interface WorkPlan {
  art: string; terrain: string; maker: Maker; country: Country; rooms: WorkRoom[];
}
export class GreatWorks {
  static readonly makers: Record<string, Maker> = makers;
  static readonly countries: Record<string, Country> = countries;
  static readonly schools = schools.axes.school;
  static readonly domains = Object.keys(religion.domains);
  static readonly warning = 'Bring four to six adventurers of tenth level or higher. Turn back here while the road is open.';
  static readonly wings = ['Counting house', 'Drowned barracks', 'Foundry of saints', 'Royal funeral'];
  // A site always draws its maker by the same key, including when the country changes.
  static draw(key: string, terrain: string, calling: 'mage' | 'cleric'): WorkPlan {
    const arts = calling === 'mage' ? this.schools : this.domains;
    const seed = `${key}:great-work:${calling}`;
    return this.plan([...arts].sort((a, b) => Draw.race(`${seed}:${a}`) - Draw.race(`${seed}:${b}`))[0]!, terrain);
  }
  static plan(art: string, terrain: string): WorkPlan {
    const maker = Object.hasOwn(this.makers, art) && this.makers[art];
    const country = Object.hasOwn(this.countries, terrain) && this.countries[terrain];
    if (!maker) { throw new Error(`Unknown school or domain ${art}`); }
    if (!country) { throw new Error(`Unknown terrain ${terrain}`); }
    const key: WorkRoom[] = structuredClone([...rooms, ...country.rooms, maker.sanctum]);
    const byId = new Map(key.map(r => [r.id, r]));
    if (byId.size !== key.length) { throw new Error('Repeated room number'); }
    for (const r of key) {
      this.apply(r, maker);
      for (const to of r.links) {
        const other = byId.get(to);
        if (!other || other === r) { throw new Error(`Bad passage from ${r.id} to ${to}`); }
        if (!other.links.includes(r.id)) { other.links.push(r.id); }
      }
    }
    const approach = byId.get(maker.secret.from);
    if (!approach) { throw new Error(`No approach to ${maker.name}’s sanctum`); }
    approach.play += ` ${maker.secret.clue}`;
    for (const r of key) { r.links.sort((a, b) => a - b); }
    return { art, terrain, maker: structuredClone(maker), country: structuredClone(country), rooms: key };
  }
  private static apply(r: WorkRoom, m: Maker) {
    if (r.id === 1) { r.play = `${m.law} ${r.play}`; }
    if (r.id === 2) { r.play += ` ${m.diversion}`; }
    if (r.id === 37) { r.play += ` ${m.end}`; }
    if (r.fight?.species === 'guard') { r.fight.species = m.guard; }
    if (r.fight?.species === 'master') { r.fight.species = m.keeper; }
    if (r.cache) { r.cache.items = r.cache.items.map(i => i === 'prize' ? m.prize : i); }
  }
  static counts(plan: WorkPlan) {
    const all = plan.rooms, caches = all.filter(r => r.cache), risky = caches.filter(r => r.cache!.risk);
    return { rooms: all.length, fights: all.filter(r => r.fight).length,
      traps: all.reduce((n, r) => n + r.traps.length, 0), safe: caches.length - risky.length, risky: risky.length };
  }
  // Structural reachability on the referee's map. Lock states and actual play need separate proofs.
  static reachable(plan: WorkPlan, start = 1, closed: number[] = []): Set<number> {
    const map = new Map(plan.rooms.map(r => [r.id, r.links]));
    const seen = new Set<number>(), left = [start];
    while (left.length) {
      const id = left.pop()!;
      if (seen.has(id) || closed.includes(id)) { continue; }
      seen.add(id);
      for (const to of map.get(id) ?? []) { left.push(to); }
    }
    return seen;
  }
  static problems(plan: WorkPlan): string[] {
    const issues: string[] = [], seen = this.reachable(plan), items = ContentCycles.items();
    const species: Record<string, { name: string; alone?: boolean; requires?: string }> = monsters.species;
    const names = new Set<string>(), trials = new Set<string>(), traps = new Set<string>();
    for (const r of plan.rooms) {
      if (!seen.has(r.id)) { issues.push(`unreachable room ${r.id}`); }
      const parts = [[r.challenge, names], [r.play, trials], ...r.traps.map(t => [t, traps] as const)] as const;
      for (const [value, set] of parts) {
        if (!value.trim() || set.has(value)) { issues.push(`empty or repeated challenge or trap in ${r.id}`); }
        set.add(value);
      }
      const f = r.fight;
      if (f) {
        const kind = species[f.species];
        // The six are individual posts, each occupied by one keeper, even for a solitary kind.
        if (!kind || kind.requires || (kind.alone && f.count > 1 && r.id !== 3)) {
          issues.push(`invalid guard ${f.species} in ${r.id}`);
        }
        if (!f.tactics || f.count < 1 || f.level < 1) { issues.push(`empty fight in ${r.id}`); }
      }
      if (r.cache && !r.cache.items.length) { issues.push(`empty cache in ${r.id}`); }
      for (const id of r.cache?.items ?? []) {
        if (!Object.hasOwn(items, id)) { issues.push(`unknown treasure ${id} in ${r.id}`); }
      }
    }
    return issues;
  }
}
