import { EntityIndex, type Module } from 'kyr-lang';
import type { GraphPlace, GraphWay, PlaceGraph } from './place-graph';

// What a module says of its ways, by the way.
interface Said { joins: string[][]; kinds: Map<string, string>; found: Set<string>;
  minutes: Map<string, number>; ticks: Map<string, number>; gone: Set<string> }

// The places of a module and the ways between them, read from what its source declares (the facts its Place and
// Passage lines are lowered to), its grid left unread. A way to anywhere it does not hold is left out. The places are
// its rooms, and the wild countries a way goes to themselves (a tract of open country): any other holds its rooms only.
export class ModuleGraph {
  // A tick of the world's clock, in minutes: what a way's time is counted in.
  static readonly tick = 10;
  static of(module: Module, entry: string): PlaceGraph {
    const said = this.said(module);
    const places: GraphPlace[] = EntityIndex.of(module.entities).typed('place').filter(e => e.space?.kind === 'room'
      || e.space?.kind === 'wilderness' && said.gone.has(e.id)).map(e => ({ id: e.id, depth: e.space!.depth ?? 0 }));
    return { entry, places, ways: this.ways(said, new Set(places.map(p => p.id))) };
  }
  // What a module says of its ways, gone through once: what each joins, its kind and its time, those only found, and
  // every place one goes to.
  private static said(module: Module): Said {
    const said: Said = { joins: [], kinds: new Map(), found: new Set(), minutes: new Map(), ticks: new Map(),
      gone: new Set() };
    for (const c of module.initial) {
      const { name, args } = c.call, way = args[0]!;
      if (c.kind === 'set') {
        const by = name === 'travelMinutes' ? said.minutes : name === 'travelTime' ? said.ticks : undefined;
        if (c.value.kind === 'number') { by?.set(way, c.value.value); }
      } else if (c.kind === 'assert') {
        if (name === 'connects') { said.joins.push(args); said.gone.add(args[1]!).add(args[2]!); }
        if (name === 'passageKind') { said.kinds.set(way, args[1]!.replace(/^way_/, '')); }
        if (name === 'revealedBy') { said.found.add(way); }
      }
    }
    return said;
  }
  private static ways(said: Said, places: ReadonlySet<string>): GraphWay[] {
    const ways = new Map<string, GraphWay>();
    for (const [way, a, b] of said.joins as [string, string, string][]) {
      if (!places.has(a) || !places.has(b)) { continue; }
      // Said once for each direction it is gone in: the second time, it goes both ways.
      const known = ways.get(way);
      if (known) { delete known.oneWay; continue; }
      ways.set(way, { id: way, a, b, kind: said.kinds.get(way) ?? 'passage', oneWay: true,
        minutes: said.minutes.get(way) ?? this.tick * (said.ticks.get(way) ?? 1),
        ...said.found.has(way) ? { opens: 'found' as const } : {} });
    }
    return [...ways.values()];
  }
}
