import { EntityIndex, type Module } from 'kyr-lang';
import type { GraphPlace, GraphWay, PlaceGraph } from './place-graph';

// The places of a module and the ways between them, read from what its source declares (the facts its Place and
// Passage lines are lowered to), its grid left unread. A way to anywhere it does not hold is left out. The places are
// its rooms, and the wild countries a way goes to themselves (a tract of open country): any other holds its rooms only.
export class ModuleGraph {
  // A tick of the world's clock, in minutes: what a way's time is counted in.
  static readonly tick = 10;
  static of(module: Module, entry: string): PlaceGraph {
    const gone = new Set(module.initial.flatMap(c => c.kind === 'assert' && c.call.name === 'connects'
      ? c.call.args.slice(1) : []));
    const places: GraphPlace[] = EntityIndex.of(module.entities).typed('place').filter(e => e.space?.kind === 'room'
      || e.space?.kind === 'wilderness' && gone.has(e.id)).map(e => ({ id: e.id, depth: e.space!.depth ?? 0 }));
    return { entry, places, ways: this.ways(module, new Set(places.map(p => p.id))) };
  }
  private static ways(module: Module, places: ReadonlySet<string>): GraphWay[] {
    const minutes = this.measured(module, 'travelMinutes'), ticks = this.measured(module, 'travelTime');
    const kinds = new Map<string, string>(), found = new Set<string>(), ways = new Map<string, GraphWay>();
    for (const c of module.initial.filter(x => x.kind === 'assert').map(x => x.call)) {
      const [way, a, b] = c.args as [string, string, string];
      if (c.name === 'passageKind') { kinds.set(way, a.replace(/^way_/, '')); }
      if (c.name === 'revealedBy') { found.add(way); }
      if (c.name !== 'connects' || !places.has(a) || !places.has(b)) { continue; }
      // Said once for each direction it is gone in: the second time, it goes both ways.
      const known = ways.get(way);
      if (known) { delete known.oneWay; continue; }
      ways.set(way, { id: way, a, b, kind: '', oneWay: true,
        minutes: minutes.get(way) ?? this.tick * (ticks.get(way) ?? 1) });
    }
    return [...ways.values()].map(w => ({ ...w, kind: kinds.get(w.id) ?? 'passage',
      ...found.has(w.id) ? { opens: 'found' as const } : {} }));
  }
  private static measured(module: Module, measure: string): Map<string, number> {
    return new Map(module.initial.flatMap(c => c.kind === 'set' && c.call.name === measure && c.value.kind === 'number'
      ? [[c.call.args[0]!, c.value.value] as const] : []));
  }
}
