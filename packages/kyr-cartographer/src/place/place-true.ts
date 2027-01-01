import type { Place, PlaceCell, PlaceEdge } from './place-types';

// That a place is true before any of it is laid out: what two cells say of their edge is there in both, every great
// thing, bridge and gate is on a road, and wherever there is a street one comes to it on foot from every gate.
export class PlaceTrue {
  static wrong(place: Place): string[] {
    const cells = new Map(place.cells.map(c => [c.id, c])), met = this.met(place);
    const gates = place.gates.map(g => g.within), [first = place.roads[0]?.cells[0] ?? ''] = gates,
      seen = this.reached(first, met);
    const streets = place.cells.filter(c => c.within && !c.water && c.great === undefined
      && place.edges.some(e => e.between.includes(c.id) && e.through.some(t => t.kind !== 'water')));
    return [...place.edges.flatMap(e => this.edge(e, cells)),
      ...[...gates, ...streets.map(c => c.id), ...place.bridges.map(b => b.cell)].filter(id => !seen.has(id)).map(id =>
        `${id} is not come to`),
      ...place.bridges.filter(b => !cells.get(b.cell)!.water!.narrow && (met.get(b.cell)?.size ?? 0) < 2).map(b =>
        `${b.id} goes nowhere`),
      ...place.greats.filter(g => !place.cells.some(c => c.great === g.id && seen.has(c.id))).map(g =>
        `${g.id} is not come to`)];
  }
  // That both have every level that goes through between them.
  private static edge({ id, between, through }: PlaceEdge, cells: ReadonlyMap<string, PlaceCell>): string[] {
    return through.flatMap(({ level, kind }) => between.flatMap(of => of === undefined
      || cells.get(of)!.levels.includes(level) ? []
      : [`${id} has a ${kind} at ${level}, and ${of} has no such level`]));
  }
  private static met({ edges }: Place): Map<string, Set<string>> {
    const out = new Map<string, Set<string>>();
    for (const { between: [a, b], through } of edges) {
      if (b === undefined || !through.some(t => t.kind !== 'water')) { continue; }
      for (const [p, q] of [[a, b], [b, a]] as const) { out.set(p, (out.get(p) ?? new Set()).add(q)); }
    }
    return out;
  }
  private static reached(from: string, met: ReadonlyMap<string, ReadonlySet<string>>): Set<string> {
    const seen = new Set([from]);
    for (const at of seen) { for (const to of met.get(at) ?? []) { seen.add(to); } }
    return seen;
  }
}
