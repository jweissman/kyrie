import type { BundleRequest } from '../campaign/module-bundle';

// A module's place in a town opening off the heart of the quarter it belongs to, not off the green (OR-8150; ways
// follow topology, OR-8098): a scenario binds it by `@<town>.<quarter>_quarter` (the circus's tober
// `@a.edge_quarter`, its gangway `@a.waterside_quarter`), which names nothing until the country is written, since a
// town's quarters are laid on the places it was written with (RegionQuarters). Once it is, each such import is bound
// to that quarter's heart as the country says it (heartOf: the home fields, the waterside, the market street), and
// where the town has no such quarter, to its green, as before.
export class QuarterImports {
  private static readonly asked = /^(.*)\.(\w+?)_([a-z]+)_quarter$/;
  private static readonly heart = /heartOf\((\w+?)_q_([a-z]+), (\w+)\)/g;
  // Each request's quarter imports bound, by the country's files under root (its region's, text or values alike).
  static bind(requests: readonly BundleRequest[], files: Record<string, string>, root: string): void {
    const hearts = new Map<string, string>(), own = `${root}/region/`;
    for (const [path, text] of Object.entries(files)) {
      if (!path.startsWith(own)) { continue; }
      for (const m of text.matchAll(this.heart)) { hearts.set(`${m[1]}_${m[2]}`, m[3]!); }
    }
    const bound = new Set<string>(), heartIds = new Set([...hearts.values()].filter(h => !h.endsWith('_green')));
    for (const r of requests) {
      for (const [name, value] of Object.entries(r.imports ?? {})) {
        const m = this.asked.exec(value);
        if (m) { r.imports![name] = `${m[1]}.${hearts.get(`${m[2]}_${m[3]}`) ?? `${m[2]}_green`}`; }
        // Bound now or on the country's first writing (the inn's count writes it again).
        const id = r.imports![name]!.split('.').at(-1)!;
        if (heartIds.has(id)) { bound.add(id); }
      }
    }
    this.exported(files, `${own}module.json`, bound);
  }
  // The hearts bound to, exported by the country's module, so that a scenario's module may import them.
  private static exported(files: Record<string, string>, manifest: string, hearts: Set<string>): void {
    const text = files[manifest];
    if (!hearts.size || !text) { return; }
    const m = JSON.parse(text) as { exports?: Record<string, string> };
    m.exports = { ...m.exports, ...Object.fromEntries([...hearts].map(h => [h, h])) };
    files[manifest] = JSON.stringify(m);
  }
}
