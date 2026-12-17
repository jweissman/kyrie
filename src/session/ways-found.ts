import { ModuleWriter, type World } from 'kyr-lang';

// The ways from one place to others for a company, by the passages it can take as the world stands (Journey.way; the
// curious player's rooms not yet seen): breadth first, a way that crosses nothing in spate where there is one, else
// through the water. One search from the start for every place asked, where a search for each had walked the whole
// world again for each place with no way to it (800 ms a step of the curious player in a province).
export class WaysFound {
  // Each place's way, as the passages taken and the places come to; a place with no way is left out.
  static of(world: World, start: string, targets: readonly string[], company = 'party'): Map<string, [string, string][]> {
    const out = new Map<string, [string, string][]>();
    if (!targets.length) { return out; }
    const from = WaysFound.links(world);
    for (const dry of [true, false]) {
      const left = targets.filter(t => !out.has(t));
      if (!left.length) { break; }
      const came = WaysFound.searched(world, from, { start, targets: left, company, dry });
      for (const t of left.filter(t => came.has(t))) {
        const steps: [string, string][] = [];
        for (let at = t; at !== start; at = came.get(at)![0]) { steps.unshift([came.get(at)![1], at]); }
        out.set(t, steps);
      }
    }
    return out;
  }
  // The passages out of each place, in the world's order.
  private static links(world: World): Map<string, string[][]> {
    const from = new Map<string, string[][]>();
    for (const r of world.related('connects')) {
      const at = r.args[1]!;
      if (!from.has(at)) { from.set(at, []); }
      from.get(at)!.push(r.args as string[]);
    }
    return from;
  }
  // Breadth first from the start until every place asked is come to, or there is nowhere left: each place's way in.
  private static searched(world: World, from: Map<string, string[][]>, { start, targets, company, dry }:
    { start: string; targets: readonly string[]; company: string; dry: boolean }): Map<string, [string, string]> {
    const came = new Map<string, [string, string]>([[start, ['', '']]]);
    let unfound = new Set(targets).size - (targets.includes(start) ? 1 : 0);
    for (const queue = [start]; queue.length && unfound > 0;) {
      const here = queue.shift()!;
      for (const l of (from.get(here) ?? []).filter(r => !came.has(r[2]!)
        && WaysFound.usable(world, r[0]!, company, r[2]!) && !(dry && WaysFound.wet(world, r[0]!)))) {
        came.set(l[2]!, [here, l[0]!]); queue.push(l[2]!);
        if (targets.includes(l[2]!)) { unfound--; }
      }
    }
    return came;
  }
  private static wet(world: World, way: string): boolean {
    return world.declares('hazardous') && world.test(ModuleWriter.call('hazardous', way));
  }
  private static usable(world: World, way: string, company: string, to: string): boolean {
    const call = ModuleWriter.call, into = !world.declares('equippedInto') || world.test(call('equippedInto', company, way, to));
    return into && world.test(call('equippedFor', company, way)) && world.test(call('visibleTo', way, company))
      && !world.test(call('barredFor', way, company)) && !world.test(call('unopened', way))
      && !world.test(call('watchedAgainst', way, company));
  }
}
