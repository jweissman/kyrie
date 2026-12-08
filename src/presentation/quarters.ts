import { type Entity, type World, Spatial, ObservationText } from 'kyr-lang';
import table from '../../data/generation/town/quarters.json';
import { KeptParts } from './kept-parts';

// One quarter of the town the company is in (see RegionQuarters): its name, the place it is walked to, the places in
// it, and whether the company is in it now.
export interface QuarterRow { id: string; name: string; heart: string; places: string[]; here: boolean }

// The quarters of the town the company is in, as the world says them (inQuarter, heartOf): for Go… to set out the town
// by its parts (the owner, 6 November), the company's own first. None where the town has none.
export class Quarters {
  // A place of another module standing in the town with no quarter of its own (a going-on's ground, a scenario's
  // yard): in the quarter of a place of the town it opens off, else in the quarter its role names (the last word of its
  // id, as the town's quarters table has them), else none. By where it opens first (ways follow topology, 9 December):
  // a tober opening off the green had been put in the edge of town by its role, folded at the green into the way to
  // the home fields, and not a way from there, so no page went to it.
  // A room of a site standing in the town (the Hall, the old stones on the hill) is in the quarter of the place it
  // opens off, if it opens off one: they had stood apart from every quarter, a group of their own at the green.
  private static placed(world: World, e: Entity, at: { town: string; chain: Entity[]; own: Set<string> }):
    string | undefined {
    const sited = at.chain.some(a => a.space?.kind === 'site' && a.space.parent === at.town);
    if ((e.space?.parent !== at.town && !sited) || e.space?.kind === 'settlement' || e.space?.kind === 'site'
      || e.space?.shelter === 'underground') {
      return undefined;
    }
    const ends = world.related('connects').filter(c => c.args[1] === e.id || c.args[2] === e.id)
      .map(c => (c.args[1] === e.id ? c.args[2] : c.args[1])!);
    const off = ends.map(id => world.one('inQuarter', id)).find(Boolean);
    if (off) { return off; }
    const role = e.id.replace(/_[a-z]$/, '').split(/_+/).at(-1) ?? '';
    const named = Object.entries(table.quarters).find(([, q]) => q.roles.includes(role))?.[0];
    return named ? [...at.own].find(q => q.endsWith(`_q_${named}`)) : undefined;
  }
  // The places a company has been, with the heart of every quarter of a town whose own heart it has stood on: a town's
  // streets are known to whoever has stood in it (ways follow topology, OR-8098: the shops off the market street had
  // been no walk from the inn until the street was walked, so "To Mik's salt-house" was gone from the taproom).
  static known(world: World, visited: Set<string>): Set<string> {
    if (!world.relates('heartOf')) { return visited; }
    const hearts = world.related('heartOf').map(r => [r.args[0]!.replace(/_q_[a-z]+$/, ''), r.args[1]!] as const);
    const towns = new Set(hearts.filter(([, h]) => visited.has(h)).map(([t]) => t));
    return towns.size ? new Set([...visited, ...hearts.filter(([t]) => towns.has(t)).map(([, h]) => h)]) : visited;
  }
  // Kept from one world to the next while nothing they read has been written and the company stands where it stood
  // (see KeptParts): every place of the world walked up through for every page (OR-91).
  static shown(world: World, byId: Map<string, Entity>, at?: string): { quarters?: QuarterRow[] } {
    const quarters = !at ? undefined : byId !== ObservationText.presented(world) ? this.of(world, byId, at)
      : KeptParts.of(world, 'quarters', at, () => this.of(world, ObservationText.presented(world), at));
    return quarters ? { quarters } : {};
  }
  static of(world: World, byId: Map<string, Entity>, at: string): QuarterRow[] | undefined {
    if (!world.relates('inQuarter')) { return undefined; }
    const chain = Spatial.ancestry(byId, at), town = chain.find(e => e.space?.kind === 'settlement');
    if (!town) { return undefined; }
    const facts = world.related('inQuarter').map(r => [r.args[0]!, r.args[1]!] as const)
      .filter(([place]) => Spatial.ancestry(byId, place).some(e => e.id === town.id));
    if (!facts.length) { return undefined; }
    const mine = chain.map(e => facts.find(([place]) => place === e.id)?.[1]).find(Boolean);
    // Each place of the town in the quarter of the nearest place round it that has one (the inn's taproom with the
    // inn), in one pass over the town.
    const quarterOf = new Map<string, string>(facts), places = new Map<string, string[]>();
    const own = new Set(facts.map(([, q]) => q));
    for (const e of byId.values()) {
      if (!e.space) { continue; }
      const chain = Spatial.ancestry(byId, e.id);
      const q = chain.map(a => quarterOf.get(a.id)).find(Boolean)
        ?? this.placed(world, e, { town: town.id, chain, own });
      if (q) { places.set(q, [...places.get(q) ?? [], e.id]); }
    }
    // Standing in a place another module set here (a garden behind the inn), the quarter it was placed in.
    const here = mine ?? [...places].find(([, held]) => held.includes(at))?.[0];
    return [...places].map(([id, held]) => ({ id, name: byId.get(id)?.name ?? id, heart: world.one('heartOf', id) ?? '',
      places: held, here: id === here }))
      .sort((a, b) => Number(b.here) - Number(a.here));
  }
}
