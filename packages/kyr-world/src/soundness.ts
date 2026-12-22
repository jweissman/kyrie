import { EntityIndex, type World } from 'kyr-lang';
import { RoomGraph } from '../../../src/world/compose/room-graph';
import type { Plan } from './planner';

// SPIKE. Whether what was built holds, read of the world alone (never of what the planner remembers).
export class Soundness {
  static of(world: World, root: string, plan?: Plan): string[] {
    const index = EntityIndex.of(world.module.entities), inside: string[] = [], out: string[] = [];
    const down = (id: string, above: ReadonlySet<string>) => {
      if (above.has(id)) { out.push(`${id} lies within itself`); return; }
      inside.push(id); for (const c of index.within(id)) { down(c.id, new Set([...above, id])); }
    };
    down(root, new Set());
    const own = new Set(inside), rooms = inside.filter(id => index.byId.get(id)?.space?.kind === 'room');
    out.push(...this.ways(world, own, index), ...this.unreached(world, root, rooms), ...plan ? this.slots(world, inside, plan) : []);
    return out;
  }
  private static level(index: EntityIndex, room: string): string | undefined {
    let p = index.byId.get(room)?.space?.parent;
    while (p && index.byId.get(p)?.space?.kind === 'room') { p = index.byId.get(p)?.space?.parent; }
    return p;
  }
  private static ways(world: World, own: ReadonlySet<string>, index: EntityIndex): string[] {
    return world.related('connects').filter(c => own.has(c.args[1]!) || own.has(c.args[2]!)).flatMap(({ args: [way, a, b] }) => {
      const wall = world.one('opening', way!), sides = world.related('wall', wall ?? '')[0]?.args.slice(1) ?? [];
      const [la, lb] = [this.level(index, a!), this.level(index, b!)];
      if (world.related('stair', way).length) {
        const storey = (l?: string) => world.number({ kind: 'call', name: 'storey', args: [l ?? ''] });
        return Math.abs(storey(la) - storey(lb)) === 1 ? [] : [`${way} joins storeys that do not adjoin`];
      }
      if (!sides.includes(a!) || !sides.includes(b!)) { return [`${way} crosses no opening between ${a} and ${b}`]; }
      return la === lb || !own.has(a!) || !own.has(b!) ? [] : [`${way} joins two levels with no stair`];
    });
  }
  private static unreached(world: World, root: string, rooms: string[]): string[] {
    const entrance = world.one('entrance', root), edges = new Map<string, { to: string; ticks: number }[]>();
    for (const { args } of world.related('connects')) {
      const from = edges.get(args[1]!); if (from) { from.push({ to: args[2]!, ticks: 1 }); } else { edges.set(args[1]!, [{ to: args[2]!, ticks: 1 }]); }
    }
    const graph = new RoomGraph(rooms, edges), reached = new Set<string>();
    if (entrance) { graph.reach(graph.of(entrance), n => { reached.add(graph.names[n]!); }); }
    return rooms.filter(r => !reached.has(r)).map(r => `${r} cannot be reached`);
  }
  private static slots(world: World, places: string[], plan: Plan): string[] {
    return places.flatMap(p => (plan.templates[(world.one('made_of', p) ?? '').replace('template_', '')]?.slots ?? []).flatMap(s => {
      const filled = world.related('fills').filter(f => f.args[1] === p && new RegExp(`^slot_${s.id}\\d*$`).test(f.args[2]!));
      const least = s.least ?? (s.required ? 1 : 0), names = new Set(filled.map(f => f.args[2]));
      if (names.size !== filled.length) { return [`${p}'s ${s.id} is filled twice`]; }
      return filled.length < least || (s.most ?? 1) < filled.length ? [`${p}'s ${s.id} is filled ${filled.length} times`] : [];
    }));
  }
}
