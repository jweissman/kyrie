import { Caches } from './caches';
import type { Call, WorldDefinition } from './world-definition';
import { EntityIndex } from './entity-index';
import { QueryIndex } from './query-index';

// What of a world a reading of how strong something is asks (World, whose module imports this one).
interface Spread { readonly module: WorldDefinition; relates(name: string): boolean; test(call: Call): boolean;
  number(call: Call): number; one(name: string, first: string): string | undefined;
  related(name: string, first?: string): readonly Call[] }

// What is let loose in a place goes along its ways, weaker by each and less through what is shut, and dies away
// (OR-13580, DR-581): sound, smoke, a smell. A module says how far an element goes in ways (goesFar(smoke)), who or
// what gives it off where it stands (gives(badger, snoring)) or that it is loose in a place (exposedTo(cellar, sonic));
// and how strong it is at a place, strongAt(giver, element, place), is worked out as it is read, as a die is
// (World.die), and never kept: a door shut or a giver walked off is so in the next reading, and a world where nothing
// is loose has nothing worked out. Read outward from the giver, no further than it goes, along every way between two
// places (connects), whichever way people can go by it: what is under a drop is heard at the head of it.
export class Spreading {
  static readonly measure = 'strongAt';
  // What a reading of it turns on, of what a module declares (see Reads).
  static readonly reads = ['gives', 'exposedTo', 'goesFar', 'givesFrom', 'givesUntil', 'at', 'on', 'inside', 'connects',
    'travelTime', 'watch', 'barred'];
  // How far what someone gives off goes where its element does not say: to the next place, by an open way.
  static readonly near = 2;
  // The longest way it goes by, in watches of ten minutes: half an hour's.
  private static readonly longest = 3;
  // How many places readings have looked out from: what a spec counts, so that what costs nothing is seen to.
  static looked = 0;
  private static call(name: string, ...args: string[]): Call { return { kind: 'call', name, args }; }
  private static value(world: Spread, name: string, ...args: string[]): number {
    return world.module.measures.some(m => m.name === name) ? world.number(this.call(name, ...args)) : 0;
  }
  static at(world: Spread, [giver, element, place]: readonly string[]): number {
    const strength = this.strength(world, giver!, element!);
    const from = strength > 0 ? this.where(world, giver!) : [];
    if (!from.length) { return 0; }
    // Since when it has gone beyond where it was let loose, one way a watch; at once, where that is not said.
    const since = this.value(world, 'givesFrom', giver!, element!), now = this.value(world, 'watch', 'clock');
    const most = Math.min(strength - 1, since ? Math.max(0, now - since + 1) : Infinity);
    const far = this.ways(world, from, place!, most);
    return far === undefined ? 0 : strength - far;
  }
  // How strong it is where it is given off: as far as it goes, and no more than the watches it has left.
  private static strength(world: Spread, giver: string, element: string): number {
    const goes = this.value(world, 'goesFar', element);
    if (world.relates('gives') && world.test(this.call('gives', giver, element))) {
      const until = this.value(world, 'givesUntil', giver, element);
      return Math.min(goes || this.near, until ? until - this.value(world, 'watch', 'clock') : Infinity);
    }
    return goes && world.relates('exposedTo') && this.isPlace(world, giver)
      && world.test(this.call('exposedTo', giver, element)) ? goes : 0;
  }
  private static isPlace(world: Spread, id: string): boolean {
    return EntityIndex.of(world.module.entities).byId.get(id)?.type === 'place';
  }
  // Where a giver is: itself, a place; both ends of the way it is on; else where it stands, or what it is in does.
  private static where(world: Spread, giver: string): string[] {
    let at: string | undefined = giver;
    for (let depth = 0; at && depth < 4; depth++) {
      if (this.isPlace(world, at)) { return [at]; }
      const way = world.related('on', at)[0]?.args[1];
      if (way) { return world.related('connects', way).flatMap(c => c.args.slice(1)); }
      at = world.one('at', at) ?? (world.relates('inside') ? world.one('inside', at) : undefined);
    }
    return [];
  }
  // How many ways it is from one place to another, a shut one counting two, where that is no more than `most`.
  private static ways(world: Spread, from: string[], to: string, most: number): number | undefined {
    const seen = new Set<string>(), shut = !!QueryIndex.of(world.module, 'barred');
    const reached: string[][] = [from];
    for (let far = 0; far <= most; far++) {
      for (const place of reached[far] ?? []) {
        if (seen.has(place)) { continue; }
        if (place === to) { return far; }
        seen.add(place);
        if (far === most) { continue; }
        this.looked++;
        for (const [way, next] of this.beside(world, place)) {
          if (seen.has(next) || this.value(world, 'travelTime', way) > Spreading.longest) { continue; }
          const cost = far + (shut && world.test(this.call('barred', way)) ? 2 : 1);
          (reached[cost] ??= []).push(next);
        }
      }
    }
    return undefined;
  }
  // The ways of a place, each with the place at its other end: kept with the world's list of them, which stays the same
  // list until a way is made or lost.
  private static readonly besides = Caches.make<readonly Call[], Map<string, [string, string][]>>({ name: 'ways beside',
    layer: 'kyr', scope: 'process', weigh: Spreading.weight, most: 4 });
  private static weight(this: void, all: readonly Call[]): number { return 64 + all.length * 48; }
  private static beside(world: Spread, place: string): readonly [string, string][] {
    const all = world.related('connects');
    let by = this.besides.get(all);
    if (!by) {
      by = new Map(); this.besides.set(all, by);
      for (const { args: [way, from, to] } of all) {
        for (const [a, b] of [[from!, to!], [to!, from!]] as const) {
          const those = by.get(a) ?? [];
          if (!those.some(([w, p]) => w === way && p === b)) { those.push([way!, b]); }
          by.set(a, those);
        }
      }
    }
    return by.get(place) ?? [];
  }
}
