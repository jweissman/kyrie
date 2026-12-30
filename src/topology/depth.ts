import { type Entity, EntityIndex, type Module, Spatial } from 'kyr-lang';
import { HexBoundary } from '../hex-boundary';

interface Way { passage: string; from: string; to: string }

// How many storeys under the ground a place is (the owner, 4 November: the page should say how deep below the town
// the company has gone): as its author says ("underground 2 down"); otherwise reckoned from the open air, or from a
// place whose depth its author gives, one more for each stair, steps, ladder or shaft taken, and for each level of a
// site below the one before; the least any way to it gives, and one at least by any way in from the open air (a climb
// in from a hillside had counted as none, and every level below it read one too few: OR-11155). Nothing for a place
// above the ground. Read from the map as it is laid (the module's own ways, as HexBoundary reads them), never from
// what has come to pass in the world.
export class Depth {
  private static readonly down = new Set(['way_stair', 'way_steps', 'way_ladder', 'way_shaft']);
  // Whether a way of a kind goes from one storey to another.
  static stair(kind: string): boolean { return this.down.has(`way_${kind}`); }
  private constructor(private readonly entities: Map<string, Entity>, private readonly module: Module) {}
  // How deep, as every client says it: in levels, by their number (the owner, 29 November: "4 levels down", where
  // "4 storeys down" had been read as a building's: "down 4 what, stories?").
  static said(depth: number): string { return `${depth} ${depth === 1 ? 'level' : 'levels'} down`; }
  // The dungeon proper, and which of its levels: under the ground in a site laid out in levels, never a cellar under a
  // house (OR-11134; the owner, 28 December: "it's not obvious where you really are, if you've found the dungeon
  // proper"), and called a floor, as they do (30 December, DR-618). Under any other ground, how deep. Nothing above it.
  // The number is the level's own place in its site, from the top, whatever way leads in to it (OR-11155).
  static level(module: Module, id: string): number | undefined {
    const { byId } = EntityIndex.of(module.entities);
    if (byId.get(id)?.space?.shelter !== 'underground') { return undefined; }
    const level = this.within(byId, id);
    return level && this.numbered(module).get(level.id);
  }
  static where(place: { depth?: number; dungeon?: number }): string | undefined {
    return place.dungeon ? `Dungeon, floor ${place.dungeon}` : place.depth ? this.said(place.depth) : undefined;
  }
  private static within(entities: Map<string, Entity>, id: string): Entity | undefined {
    return Spatial.ancestry(entities, id).find(e => e.space?.kind === 'level');
  }
  // Each site's levels under the ground, numbered from the top, in the order the module lists them (a later level is
  // deeper, as the ways between them are said: Passages.deeper); a keep's floors above the ground are not counted, nor
  // the one level under a house, which is its cellar (OR-11170).
  private static numbered(module: Module): Map<string, number> {
    const kept = this.kept(module);
    if (kept.numbers) { return kept.numbers; }
    const { byId } = EntityIndex.of(module.entities), below = new Set<string>(), numbers = new Map<string, number>();
    for (const e of module.entities) {
      if (e.space?.shelter === 'underground') { below.add(this.within(byId, e.id)?.id ?? ''); }
    }
    const sites = new Map<string, string[]>();
    for (const e of module.entities) {
      if (e.space?.kind !== 'level' || !below.has(e.id)) { continue; }
      const site = e.space.parent ?? '';
      sites.set(site, [...sites.get(site) ?? [], e.id]);
    }
    for (const [site, levels] of sites) {
      if (levels.length === 1 && byId.get(site)?.space?.kind === 'building') { continue; }
      levels.forEach((id, i) => numbers.set(id, i + 1));
    }
    kept.numbers = numbers;
    return numbers;
  }
  // Reckoned once for a module's places: the ways between them do not change from one command to the next. Kept with
  // the module, not by the company's names for its places (ObservationText.presented, made again whenever it learns a
  // name), which differ only in their names: reckoned again in the crypt for every act it learned anything (OR-91).
  private static kept(module: Module): { storeys?: Map<string, number>; numbers?: Map<string, number> } {
    return HexBoundary.laid(module, 'depths', () => ({}));
  }
  static of(entities: Map<string, Entity>, module: Module, id: string): number | undefined {
    if (entities.get(id)?.space?.shelter !== 'underground') { return undefined; }
    const kept = this.kept(module);
    kept.storeys ??= new Depth(entities, module).reckon();
    return Math.max(1, kept.storeys.get(id) ?? 1);
  }
  private under(id: string): boolean { return this.entities.get(id)?.space?.shelter === 'underground'; }
  private said(id: string): number | undefined { return this.entities.get(id)?.space?.depth; }
  // The module's facts gone through once, and what each way goes down by worked out once, before any is relaxed.
  private reckon(): Map<string, number> {
    const ways: Way[] = [], goesDown = new Set<string>();
    for (const { kind, call: { name, args } } of this.module.initial) {
      if (kind !== 'assert') { continue; }
      if (name === 'passageKind' && Depth.down.has(args[1] ?? '')) { goesDown.add(args[0]!); }
      if (name === 'connects' && this.under(args[2]!)) { ways.push({ passage: args[0]!, from: args[1]!, to: args[2]! }); }
    }
    const drops = ways.filter(w => this.said(w.to) === undefined).map(w => ({ from: w.from, to: w.to,
      by: this.drop(w, goesDown.has(w.passage) || !this.under(w.from) ? 1 : 0) }));
    const depths = new Map<string, number>();
    for (const w of ways) {
      if (!this.under(w.from)) { depths.set(w.from, 0); }
      for (const end of [w.from, w.to]) { if (this.said(end) !== undefined) { depths.set(end, this.said(end)!); } }
    }
    // Relaxed until nothing comes nearer the surface: a way adds what it goes down by.
    for (let changed = true, rounds = 0; changed && rounds < 64; rounds++) {
      changed = false;
      for (const w of drops) {
        const to = (depths.get(w.from) ?? Infinity) + w.by;
        if (to < (depths.get(w.to) ?? Infinity)) { depths.set(w.to, to); changed = true; }
      }
    }
    return depths;
  }
  // From a level of a site to another, as many storeys as the levels between; from outside a site's levels into one
  // below its first (a delver's way down from the way in: DeepShortcuts), as many as that level is below the first,
  // so that a rope in a shaft to the third level is not said to come out on the second's storey.
  private drop(w: Way, kind: number): number {
    const [a, b] = [Depth.within(this.entities, w.from), Depth.within(this.entities, w.to)];
    if (b && (!a || (a.id !== b.id && a.space?.parent === b.space?.parent))) {
      const numbers = Depth.numbered(this.module), to = numbers.get(b.id) ?? 0;
      return a ? Math.max(1, to - (numbers.get(a.id) ?? 0)) : Math.max(kind, to - (this.under(w.from) ? 1 : 0));
    }
    return kind;
  }
}
