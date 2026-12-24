import { type Entity, EntityIndex, type Module, Spatial } from 'kyr-lang';

interface Way { passage: string; from: string; to: string }

// How many storeys under the ground a place is (the owner, 4 November: the page should say how deep below the town
// the company has gone): as its author says ("underground 2 down"); otherwise reckoned from the open air, or from a
// place whose depth its author gives, one more for each stair, steps, ladder or shaft taken, and for each level of a
// site below the one before; the least any way to it gives. Nothing for a place above the ground. Read from the map
// as it is laid (the module's own ways, as HexBoundary reads them), never from what has come to pass in the world.
export class Depth {
  private static readonly down = new Set(['way_stair', 'way_steps', 'way_ladder', 'way_shaft']);
  // Reckoned once for a module's places: the ways between them do not change from one command to the next. Kept by the
  // module's own entities, not the company's names for them (ObservationText.presented, made again whenever it learns
  // a name), which differ only in their names: reckoned again in the crypt for every act it learned anything (OR-91).
  private static readonly cache = new WeakMap<readonly Entity[], Map<string, number>>();
  private constructor(private readonly entities: Map<string, Entity>, private readonly module: Module) {}
  // How deep, as every client says it: in levels, by their number (the owner, 29 November: "4 levels down", where
  // "4 storeys down" had been read as a building's: "down 4 what, stories?").
  static said(depth: number): string { return `${depth} ${depth === 1 ? 'level' : 'levels'} down`; }
  // The dungeon proper, and which of its levels: under the ground in a site laid out in levels, never a cellar under a
  // house (OR-11134; the owner, 28 December: "it's not obvious where you really are, if you've found the dungeon
  // proper"). Under any other ground, how deep. Nothing above it.
  static dungeon(entities: Map<string, Entity>, id: string): boolean {
    return entities.get(id)?.space?.shelter === 'underground'
      && Spatial.ancestry(entities, id).some(e => e.space?.kind === 'level');
  }
  static where(place: { depth?: number; dungeon?: boolean }): string | undefined {
    return !place.depth ? undefined : place.dungeon ? `Dungeon, level ${place.depth}` : this.said(place.depth);
  }
  static of(entities: Map<string, Entity>, module: Module, id: string): number | undefined {
    if (entities.get(id)?.space?.shelter !== 'underground') { return undefined; }
    let depths = this.cache.get(module.entities);
    if (!depths) { depths = new Depth(entities, module).reckon(); this.cache.set(module.entities, depths); }
    return Math.max(1, depths.get(id) ?? 1);
  }
  // Which of a dungeon's levels a place is on; none, for any other ground.
  static level(module: Module, id: string): number | undefined {
    const { byId } = EntityIndex.of(module.entities);
    return this.dungeon(byId, id) ? this.of(byId, module, id) : undefined;
  }
  private laid(relation: string): string[][] {
    return this.module.initial.flatMap(c => c.kind === 'assert' && c.call.name === relation ? [[...c.call.args]] : []);
  }
  private under(id: string): boolean { return this.entities.get(id)?.space?.shelter === 'underground'; }
  private said(id: string): number | undefined { return this.entities.get(id)?.space?.depth; }
  private reckon(): Map<string, number> {
    const ways: Way[] = this.laid('connects').map(([passage, from, to]) => ({ passage: passage!, from: from!, to: to! }))
      .filter(w => this.under(w.to));
    const goesDown = new Set(this.laid('passageKind').flatMap(([way, kind]) => Depth.down.has(kind ?? '') ? [way!] : []));
    const depths = new Map<string, number>();
    for (const w of ways) {
      if (!this.under(w.from)) { depths.set(w.from, 0); }
      for (const end of [w.from, w.to]) { if (this.said(end) !== undefined) { depths.set(end, this.said(end)!); } }
    }
    // Relaxed until nothing comes nearer the surface: a way adds what it goes down by.
    for (let changed = true, rounds = 0; changed && rounds < 64; rounds++) {
      changed = false;
      for (const w of ways) {
        const from = depths.get(w.from);
        if (from === undefined || this.said(w.to) !== undefined) { continue; }
        const to = from + this.drop(w, goesDown.has(w.passage) ? 1 : 0);
        if (to < (depths.get(w.to) ?? Infinity)) { depths.set(w.to, to); changed = true; }
      }
    }
    return depths;
  }
  private levelOf(id: string): Entity | undefined {
    return Spatial.ancestry(this.entities, id).find(e => e.space?.kind === 'level');
  }
  // From a level of a site to another, as many storeys as the levels between; from outside a site's levels into one
  // below its first (a delver's way down from the way in: DeepShortcuts), as many as that level is below the first,
  // so that a rope in a shaft to the third level is not said to come out on the second's storey.
  private drop(w: Way, kind: number): number {
    const [a, b] = [this.levelOf(w.from), this.levelOf(w.to)];
    if (b && (!a || (a.id !== b.id && a.space?.parent === b.space?.parent))) {
      const levels = this.levels(b.space?.parent);
      return a ? Math.max(1, levels.indexOf(b) - levels.indexOf(a)) : Math.max(kind, levels.indexOf(b));
    }
    return kind;
  }
  // The levels of each site, in the order the entities list them, gathered once for a reckoning: each way down had
  // gone through every entity of the world for them (OR-1362: a fifth of the screen's place, on a world grown).
  private levelsOf?: Map<string | undefined, Entity[]>;
  private levels(parent: string | undefined): Entity[] {
    if (!this.levelsOf) {
      this.levelsOf = new Map();
      for (const e of this.entities.values()) {
        if (e.space?.kind !== 'level') { continue; }
        const at = this.levelsOf.get(e.space.parent);
        if (at) { at.push(e); } else { this.levelsOf.set(e.space.parent, [e]); }
      }
    }
    return this.levelsOf.get(parent) ?? [];
  }
}
