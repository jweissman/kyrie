import type { BundleRequest } from '../campaign/module-bundle';

// A module's place in a town opening off the heart of the quarter it belongs to, not off the green (OR-8150; ways
// follow topology, OR-8098): a scenario binds it by `@<town>.<quarter>_quarter` (the circus's tober
// `@a.edge_quarter`, its gangway `@a.waterside_quarter`), which names nothing until the country is written, since a
// town's quarters are laid on the places it was written with (RegionQuarters). Once it is, each such import is bound
// to that quarter's heart as the country says it (heartOf: the home fields, the waterside, the market street), and
// where the town has no such quarter, to its green, as before.
export class QuarterImports {
  private static readonly asked = /^(.*)\.(\w+?)_([a-z]+)_quarter$/;
  // Each request's quarter imports bound, by where each quarter is come into at (hearts: s1_edge, s1_fields); and the
  // hearts bound to, which the country's module then exports, so that a scenario's module may import them.
  static bind(requests: readonly BundleRequest[], hearts: Record<string, string>): Record<string, string> {
    const bound: Record<string, string> = {};
    const apart = new Set(Object.values(hearts).filter(h => !h.endsWith('_green')));
    for (const r of requests) {
      for (const [name, value] of Object.entries(r.imports ?? {})) {
        const m = this.asked.exec(value);
        if (m) { r.imports![name] = `${m[1]}.${hearts[`${m[2]}_${m[3]}`] ?? `${m[2]}_green`}`; }
        const id = r.imports![name]!.split('.').at(-1)!;
        if (apart.has(id)) { bound[id] = id; }
      }
    }
    return bound;
  }
}
