import type { Entity, World } from 'kyr-lang';
import { HexBoundary } from '../hex-boundary';
import { PresentationResources } from '../ports/presentation-resources';
import { PlanLayout, type Cell } from '../topology/plan-layout';
import { PlanPlaces } from '../topology/plan-places';
import type { ChartModel } from './chart-model';
import type { Standing } from './chart-here';
import type { WayInfo } from '../process';
import type { Chart } from './screen-types';

type Spot = Chart['places'][number];

// The plan of the rooms about the company (ChartModel.rooms): those known on the level of a site, or in the area, it is
// on, each where the plan of the whole of it sets it (PlanPlaces), the ways between them, and the ways out of it as
// short stubs toward where they go.
export class RoomsPlan {
  constructor(private readonly world: World, private readonly entities: ReadonlyMap<string, Entity>,
    private readonly charts: Pick<ChartModel, 'floor' | 'regionOf'>) {}
  drawn(ways: WayInfo[], visited: Set<string>, stands: Standing): { chart?: Chart } {
    const { home, below } = stands, places = this.places(ways, visited, stands);
    const edges: Chart['edges'] = [], seen = new Set<string>();
    for (const w of ways) {
      const key = [w.passage, ...[w.from, w.to].sort()].join('|');
      const a = places.find(p => p.id === w.from), b = places.find(p => p.id === w.to);
      if (seen.has(key) || (!a && !b)) { continue; }
      seen.add(key);
      if (a && b) { edges.push(this.edge(w, visited)); continue; }
      const inside = (a ?? b)!, outside = a ? w.to : w.from, id = `beyond:${outside}`;
      if (!places.some(p => p.id === id)) { places.push(this.stub(w, { inside, outside, home, below }, places)); }
      edges.push({ ...this.edge(w, visited), from: inside.id, to: id });
    }
    const level = home?.space?.kind === 'level' ? { level: home.name, levels: this.levels(home, visited) } : {};
    return places.length ? { chart: { places, edges, ...level } } : {};
  }
  // The rooms known here. Below ground in no level of a site (a cellar, a crypt under a town), the plan is of what is
  // below: the ways up are ways out of it (the owner's checklist, interior orientation and a route to safety).
  private places(ways: WayInfo[], visited: Set<string>, { home, below }: Standing): Spot[] {
    const known = new Set([...visited, ...ways.map(w => w.to), ...ways.map(w => w.from)]), { module } = this.world;
    const local = [...known].map(id => this.entities.get(id)!)
      .filter(e => (e?.space?.kind === 'room' || (!!e && e.id === home?.id)) && this.within(e.id, home, below));
    const plan = PlanPlaces.of(module, `rooms ${home?.id} ${below}`, () => new Map(module.entities
      .filter(e => e.space?.kind === 'room' && this.within(e.id, home, below)).map(e => [e.id, e.id])));
    const laid = PlanPlaces.with(plan, local.map(e => e.id), ways.map(w => [w.from, w.to] as const));
    return local.map(e => {
      const [x, y] = laid.get(e.id)!;
      return { id: e.id, name: e.name, x, y, visited: visited.has(e.id), here: false,
        area: this.entities.get(e.space!.parent ?? '')?.name ?? '' };
    });
  }
  // Whether a place is on the plan: in the level or area it is of; and somewhere in particular (lost in a wood, the
  // company is on no plan of it).
  private within(id: string, home: Entity | undefined, below: boolean): boolean {
    return this.charts.floor(id)?.id === home?.id && (!below || this.under(id))
      && !(home?.space?.kind === 'wilderness' && HexBoundary.offTrail(this.world.module, id));
  }
  // The end of a way out of the plan. One to a settlement is named for it; one out into open country or into a site,
  // for the place it reaches (the crypt, the bailey), since a site has more than one door.
  private stub(w: WayInfo, at: { inside: Spot; outside: string; home?: Entity; below: boolean }, places: Spot[]): Spot {
    const { inside, outside, home } = at, there = this.charts.floor(outside), up = at.below && !this.under(outside);
    const rise = up ? 'up' as const : this.rise(home, there);
    const open = !there || ['wilderness', 'region', 'site', 'level'].includes(there.space?.kind ?? '');
    const name = (open || up ? this.entities.get(outside)?.name : there.name) ?? outside;
    const toward = PlanPlaces.side(this.world.module, w.passage, inside.id)
      ?? (rise ? [0, rise === 'up' ? -1 : 1] as const : this.across(home, there)) ?? this.outward(inside, places);
    const [x, y] = this.out(inside, places, toward);
    return { id: `beyond:${outside}`, name, x, y, visited: false, here: false, area: '', external: true,
      ...rise ? { rise } : {} };
  }
  // From the place a way leaves, a step to the free side nearest where it goes, and as many again as it takes to pass
  // the other ways out that way: all of one place's go one way, for the page to spread (PlanView.exits).
  private out(inside: Spot, places: Spot[], toward: Cell): Cell {
    const rooms = new Set(places.filter(p => !p.external).map(p => `${p.x},${p.y}`));
    const [x, y] = PlanLayout.beside([inside.x, inside.y], rooms, toward), [dx, dy] = [x - inside.x, y - inside.y];
    const taken = new Set(places.map(p => `${p.x},${p.y}`));
    let step = 1;
    while (taken.has(`${inside.x + dx * step},${inside.y + dy * step}`)) { step++; }
    return [inside.x + dx * step, inside.y + dy * step];
  }
  // Away from the middle of the plan: for a way that says no side, between two places the land does not set apart.
  private outward(from: Spot, places: Spot[]): Cell {
    const own = places.filter(p => !p.external);
    const [x, y] = [own.reduce((n, p) => n + p.x, 0) / own.length, own.reduce((n, p) => n + p.y, 0) / own.length];
    return from.x === x && from.y === y ? [1, 0] : [from.x - x, from.y - y];
  }
  // From one area to another, as the country's land sets them.
  private across(from?: Entity, to?: Entity): Cell | undefined {
    const region = this.charts.regionOf(from?.id);
    const chart = region ? PresentationResources.readings().chart(this.world.module, region) : undefined;
    const [a, b] = [from, to].map(e => e && chart?.places[e.id]);
    if (!chart || a === undefined || b === undefined || a === b) { return undefined; }
    return [b % chart.width - a % chart.width, Math.floor(b / chart.width) - Math.floor(a / chart.width)];
  }
  private under(id: string): boolean { return this.entities.get(id)?.space?.shelter === 'underground'; }
  // A site's levels, top to bottom, as the company knows them: each it has stood on.
  private levels(home: Entity, visited: Set<string>): NonNullable<Chart['levels']> {
    const on = new Set([...visited].map(id => this.charts.floor(id)?.id));
    return this.stack(home).filter(l => on.has(l.id) || l.id === home.id)
      .map(l => ({ name: l.name, here: l.id === home.id }));
  }
  private stack(level: Entity): Entity[] {
    return [...this.entities.values()].filter(e => e.space?.kind === 'level' && e.space.parent === level.space?.parent);
  }
  // Whether a way out of one level of a site goes up or down: to a level above it in the site, or below.
  private rise(home: Entity | undefined, there: Entity | undefined): 'up' | 'down' | undefined {
    if (home?.space?.kind !== 'level' || there?.space?.kind !== 'level' || there.space.parent !== home.space.parent) {
      return undefined;
    }
    const stack = this.stack(home);
    return stack.indexOf(there) > stack.indexOf(home) ? 'down' : 'up';
  }
  private edge(w: WayInfo, visited: Set<string>): Chart['edges'][number] {
    return { id: w.passage, name: w.name, from: w.from, to: w.to, status: w.status, oneWay: w.oneWay,
      explored: visited.has(w.from) && visited.has(w.to) };
  }
}
