import { Spatial, type Entity, type World, EntityIndex, ObservationText } from 'kyr-lang';
import type { Plan, Screen } from '../presentation/screen-types';
import type { CompanyRecall } from '../presentation/company-recall';
import { KeptParts } from '../presentation/kept-parts';
import { PlanLayout } from '../topology/plan-layout';
import { PlanPlaces } from '../topology/plan-places';

type Cell = Plan['cells'][number];
// What of the screen a plan is drawn from: where the company stands, the ways out it knows and its walks about the
// town, by where they go, and where it has been.
interface Seen { here: string; exits: string[]; around: string[]; visited: Set<string> }

// The plan of the town or the building the company is in, above ground (the owner, 3 November: a town read like a
// wiki, its way list thirty-three long, and nothing said where anything lay; NVR-20, a plan of every structure;
// OWN-81, the navigation census's blocker). Each of its places is a cell where the plan of the whole of it sets it
// (PlanPlaces): a room of the town, a building one cell (gone into by its door), and, inside a building, its rooms; the
// doors out are set on free cells beside the places they lead from. Only places
// the company has been to, or has a way to from here, are drawn; the screen already knows which (its exits and its
// walks about the town), so nothing is routed here.
export class TownPlan {
  // The building each building's cell stands for.
  private stands = new Map<Cell, string>();
  private lines = new Map<string, Set<string>>();
  private readonly index: EntityIndex;
  constructor(private entities: Map<string, Entity>, private world: World, public links: [string, string][] = []) {
    this.index = EntityIndex.of(world.module.entities);
  }
  // With whom the company last spoke at each place (recall), when the company's story is to hand.
  // Kept from one world to the next while the ways it read and the names it asked are as they were, and the company
  // stands where it stood, knowing the same ways out and walks about the town and having been where it had been (see
  // KeptParts): the plan had been drawn again for every page, every hour of a wait (OR-1362).
  static of(screen: Screen, entities: Map<string, Entity>, world: World, at: { visited: Set<string>;
    recall?: CompanyRecall }): Pick<Screen, 'plan'> {
    const seen: Seen = { here: screen.place.id, exits: screen.exits.map(e => e.destination.id),
      around: (screen.around ?? []).map(d => d.id), visited: at.visited };
    const drawn = entities !== ObservationText.presented(world) ? this.drawn(seen, entities, world)
      : KeptParts.of(world, 'town plan', [seen.here, ...seen.exits, '', ...seen.around, '', ...[...seen.visited].sort()]
        .join('\u0000'), () => this.drawn(seen, ObservationText.presented(world), world));
    return at.recall ? this.met(drawn, at.recall, entities) : drawn;
  }
  private static drawn(seen: Seen, entities: Map<string, Entity>, world: World): Pick<Screen, 'plan'> {
    const { here, visited } = seen, line = Spatial.ancestry(entities, here);
    if (!here) { return {}; }
    // Under the ground, the rooms known down there, apart from what is above them: the undertown under a town, a
    // level of a site (the product-design review's PD-09: a dungeon's ways had been a list).
    if (entities.get(here)?.space?.shelter === 'underground') { return this.under(seen, entities, world); }
    // A site above ground is drawn as a town is (Ísencepan's gate, bailey, hall and wall-walk: NVR-16, a site's Map
    // had shown nothing of where the company was in it).
    const within = line.slice(1).filter(e => ['level', 'building', 'settlement', 'site'].includes(e.space?.kind ?? ''));
    const known = new Set([here, ...visited, ...seen.exits, ...seen.around]);
    // A building of a room or two is better shown as where it stands in the town (the guest-hall and its door out
    // had been a plan of two cells).
    for (const enclosure of within) {
      const plan = new TownPlan(entities, world);
      // Only the ways with an end in the town or the building: a drawn country has thousands.
      plan.links = this.linked(world, enclosure.id);
      const drawn = plan.draw(enclosure, here, known, { visited });
      const rooms = drawn.cells.filter(c => !c.door).length;
      if (['building', 'level'].includes(drawn.kind) && rooms < 3 && enclosure !== within.at(-1)) { continue; }
      return drawn.cells.length > 1 ? { plan: drawn } : {};
    }
    return {};
  }
  // Whom the company last spoke with at each place of the plan, or within a building drawn as one cell.
  private static met(plan: Pick<Screen, 'plan'>, recall: CompanyRecall, entities: Map<string, Entity>): Pick<Screen, 'plan'> {
    if (!plan.plan) { return plan; }
    return { plan: { ...plan.plan, cells: plan.plan.cells.map(c => {
      const met = recall.spokeAt(c.id).map(id => (entities.get(id)?.name ?? id).split(', ')[0]!);
      return met.length ? { ...c, met } : c;
    }) } };
  }
  private static under(seen: Seen, entities: Map<string, Entity>, world: World): Pick<Screen, 'plan'> {
    const { here, visited } = seen, known = new Set([here, ...visited, ...seen.exits]);
    const within = Spatial.ancestry(entities, here).slice(1)
      .filter(e => ['level', 'site', 'building', 'settlement'].includes(e.space?.kind ?? ''));
    for (const enclosure of within) {
      const plan = new TownPlan(entities, world);
      plan.links = this.linked(world, enclosure.id);
      const drawn = plan.draw(enclosure, here, known, { visited, under: true });
      if (drawn.cells.filter(c => !c.door).length > 1) { return { plan: { ...drawn, kind: 'under' } }; }
    }
    return {};
  }
  private draw(within: Entity, here: string, known: Set<string>, at: { visited: Set<string>; under?: boolean }): Plan {
    const { visited, under = false } = at;
    // Of the entities within it, each by the name the company knows it by (asked of those alone: see KeptParts).
    const kids = this.index.within(within.id).map(e => this.entities.get(e.id) ?? e)
      .filter(e => e.space?.parent === within.id && (e.space.shelter === 'underground') === under
        && (!under || e.space.kind === 'room'));
    const rooms = kids.filter(e => e.type === 'place' && e.space!.kind === 'room' && known.has(e.id));
    const buildings = kids.filter(e => e.space!.kind === 'building')
      .flatMap(b => { const door = this.door(b, known); return door ? [{ b, door }] : []; });
    const cells: Cell[] = rooms.map(r => this.cell(r.id, r.name, r, { here: r.id === here, been: visited.has(r.id) }));
    for (const { b, door } of buildings) {
      const c = this.cell(door, b.name, b, { indoors: true, building: true, here: this.inside(here, b.id),
        been: [...visited].some(v => this.inside(v, b.id)) });
      cells.push(c); this.stands.set(c, b.id);
    }
    // Inside a building or a site, its doors out, each to the place outside it leads to; below, the ways up and on.
    if (within.space?.kind !== 'settlement' || under) {
      for (const [a, b] of this.links) {
        const [inner, outer] = this.inside(a, within.id) ? [a, b] : [b, a];
        const drawn = cells.some(c => c.id === inner), beyond = under ? !drawn || cells.some(c => c.id === outer)
          || (this.inside(outer, within.id) && this.entities.get(outer)?.space?.shelter === 'underground')
          : !this.inside(inner, within.id) || this.inside(outer, within.id) || cells.some(c => c.id === outer);
        if (beyond) { continue; }
        const o = this.entities.get(outer);
        if (o && (under || o.space?.shelter !== 'underground')) {
          cells.push(this.cell(outer, o.name, undefined, { door: true, been: visited.has(outer) }));
        }
      }
    }
    const lanes = this.lanes(cells, within);
    this.settle(cells, lanes, this.laid(within.id, kids, under));
    return { name: within.name, kind: within.space!.kind as Plan['kind'], cells, lanes };
  }
  // A building's door is the room of it a place outside leads into, the first the company knows.
  private door(b: Entity, known: Set<string>): string | undefined {
    for (const [x, y] of this.links) {
      for (const [inner, outer] of [[x, y], [y, x]] as const) {
        if (this.inside(inner, b.id) && !this.inside(outer, b.id) && known.has(inner)) { return inner; }
      }
    }
    return undefined;
  }
  private cell(id: string, name: string, e: Entity | undefined, o: Partial<Cell>): Cell {
    // A room of a building that says nothing of its shelter is indoors.
    const shelter = e?.space?.shelter
      ?? (e && Spatial.ancestry(this.entities, e.id).slice(1).some(a => a.space?.kind === 'building') ? 'indoors' : '');
    return { id, name, x: NaN, y: NaN, indoors: shelter === 'indoors',
      here: false, been: false, ...o };
  }
  // The ways with an end in an enclosure, in the world's order: found among the places it holds, not by walking up from
  // both ends of every way of the world.
  private static linked(world: World, enclosure: string): [string, string][] {
    const held = EntityIndex.of(world.module.entities).held(enclosure);
    return world.related('connects').filter(r => held.has(r.args[1]!) || held.has(r.args[2]!))
      .map(r => [r.args[1]!, r.args[2]!]);
  }
  private inside(id: string, of: string): boolean {
    let line = this.lines.get(id);
    if (!line) { line = new Set(Spatial.ancestry(this.entities, id).map(e => e.id)); this.lines.set(id, line); }
    return line.has(of);
  }
  // The ways between cells, each once: a way to a room of a building is a way to the building.
  private lanes(cells: Cell[], within: Entity): Plan['lanes'] {
    const seen = new Set<string>(), lanes: Plan['lanes'] = [];
    for (const [a, b] of this.links) {
      const x = this.owner(cells, within, a), y = this.owner(cells, within, b), key = [x?.id, y?.id].sort().join('|');
      if (!x || !y || x === y || seen.has(key)) { continue; }
      seen.add(key); lanes.push({ from: x.id, to: y.id });
    }
    return lanes;
  }
  // The cell a place is drawn in: its own; a room of a building, the building's; a door out, the place it leads to.
  private owner(cells: Cell[], within: Entity, id: string): Cell | undefined {
    return cells.find(c => c.id === id && !c.building)
      ?? cells.find(c => c.building && this.inside(id, this.stands.get(c)!))
      ?? (this.inside(id, within.id) ? undefined : cells.find(c => c.id === id));
  }
  // Where the plan of the whole enclosure sets each of its rooms, and each building as one, known yet or not.
  private laid(within: string, kids: Entity[], under: boolean) {
    const { module } = this.world, index = EntityIndex.of(module.entities);
    return PlanPlaces.of(module, `town ${within} ${under}`, () => new Map(kids.flatMap(k =>
      [...k.space!.kind === 'building' ? index.held(k.id) : [k.id]].map(id => [id, k.id] as const))));
  }
  // Every cell to a place of its own: where the plan sets it, or, for a door out and anywhere made since the world
  // began, the nearest free one beside the first placed cell it has a way to; else on the row below all the rest.
  private settle(cells: Cell[], lanes: Plan['lanes'], laid: ReadonlyMap<string, readonly [number, number]>) {
    const taken = new Set<string>(), placed = new Set<Cell>();
    for (const c of cells) {
      const at = c.door ? undefined : laid.get(this.stands.get(c) ?? c.id);
      if (at) { this.put(c, at, taken, placed); }
    }
    const sum = [...placed].reduce((n, c) => [n[0] + c.x, n[1] + c.y] as const, [0, 0] as readonly [number, number]);
    const [x, y] = [sum[0] / placed.size, sum[1] / placed.size];
    for (let left = cells.filter(c => !placed.has(c)), pass = 0; left.length && pass < 3; pass++) {
      for (const c of left) {
        const by = lanes.flatMap(l => l.from === c.id ? [l.to] : l.to === c.id ? [l.from] : [])
          .map(id => cells.find(o => o.id === id && placed.has(o))).find(Boolean);
        if (by) { this.put(c, PlanLayout.beside([by.x, by.y], taken, [by.x - x || 0.01, by.y - y]), taken, placed); }
      }
      left = cells.filter(c => !placed.has(c));
    }
    const bottom = Math.max(0, ...[...placed].map(c => c.y)) + 1;
    cells.filter(c => !placed.has(c)).forEach((c, i) => this.put(c, [i, bottom], taken, placed));
  }
  private put(c: Cell, [x, y]: readonly [number, number], taken: Set<string>, placed: Set<Cell>) {
    c.x = x; c.y = y; taken.add(`${x},${y}`); placed.add(c);
  }
}
