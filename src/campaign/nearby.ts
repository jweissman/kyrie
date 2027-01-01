import { type World, KyrObservations, type KyrSeen, ModuleWriter, QueryIndex, WorldMemo, WorldReads } from 'kyr-lang';
import { AwaitedWord } from './awaited-word';

interface Near { near: Set<string>; beside: Set<string> }
// What stands at a place, and what is inside an open container there (see Nearby.there).
export interface There { at: ReadonlySet<string>; opened: ReadonlySet<string> }

// What a company is near, and the ways it stands beside, wherever it stands: each read from the indexes of what is
// where it is (relatedTo), once for a world and a company, where Anchoring.perceives asks of one thing at a
// time. A country's observations near a thing or beside a way are a thousand and more, each had been a search of
// where the company stands and whether the thing is near it (OR-91's profile: twice an act, about 15 ms each). What is
// near is what Anchoring.nearness says is: where it is; travelling with someone where they are; guarding a way
// from its far end; carried by one of a company where the company is; set on a way from here; inside an open
// container here. Beside: a way from here.
export class Nearby {
  // The setting's relation the language's reader of observations asks for (KyrObservations.read, given Nearby as its
  // ObservationSetting): whether a thing is near the company.
  static near(world: World, actor: string, thing: string): boolean { return this.of(world, actor).near.has(thing); }
  // What the company perceives where it stands, by the language's reader: the act's own telling and the page's asked it
  // of one world, each going through every line of the place. Read once, and kept while nothing it read of the world
  // is written (OR-13452).
  private static readonly lines = new WorldMemo<readonly KyrSeen[]>(true);
  static seen(world: World, actor: string, dark: boolean): readonly KyrSeen[] {
    return this.lines.of(world, `${actor}|${dark}`, () => AwaitedWord.kept(world,
      KyrObservations.read(world, actor, dark, Nearby)));
  }
  // What it read is noted again where it is used again inside a reading under way (see WorldReads).
  private static readonly kept = new WeakMap<World, Map<string, ReturnType<typeof WorldReads.of<Near>>>>();
  static of(world: World, actor: string): Near {
    const kept = this.kept.get(world) ?? new Map<string, ReturnType<typeof WorldReads.of<Near>>>();
    this.kept.set(world, kept);
    const had = kept.get(actor);
    if (had) {
      if (had.reads) { WorldReads.note(had.reads, had.picks); } else { WorldReads.all(); }
      return had.value;
    }
    const found = WorldReads.of(() => {
      const near: Near = { near: new Set(), beside: new Set() };
      for (const here of world.related('at', actor).map(r => r.args[1]!)) { this.read(world, here, near); }
      return near;
    });
    kept.set(actor, found);
    return found.value;
  }
  private static read(world: World, here: string, found: Near) {
    const { near, beside } = found, at = this.firsts(world, 'at', here), ways = world.relatedTo('connects', here);
    for (const e of at) { near.add(e); }
    if (world.relates('travelsWith')) { for (const w of at) { this.add(near, this.firsts(world, 'travelsWith', w)); } }
    if (world.relates('guards')) {
      for (const c of ways) {
        for (const e of this.firsts(world, 'guards', c.args[0]!)) {
          if (world.test(ModuleWriter.call('at', e, c.args[2]!))) { near.add(e); }
        }
      }
    }
    if (world.relates('ownedItem') && world.relates('memberOf')) {
      for (const company of at) {
        for (const bearer of this.firsts(world, 'memberOf', company)) {
          this.add(near, this.firsts(world, 'ownedItem', bearer));
        }
      }
    }
    for (const c of ways) { beside.add(c.args[0]!); }
    if (world.relates('on')) { for (const c of ways) { this.add(near, this.firsts(world, 'on', c.args[0]!)); } }
    if (world.relates('inside')) {
      for (const box of at) {
        if (!world.test(ModuleWriter.call('shut', box))) { this.add(near, this.firsts(world, 'inside', box)); }
      }
    }
  }
  // Whatever stands in a relation to this one (at(?, here)).
  private static firsts(world: World, name: string, second: string): string[] {
    return world.relatedTo(name, second).map(r => r.args[0]!);
  }
  private static add(to: Set<string>, ids: readonly string[]) { for (const id of ids) { to.add(id); } }
  // Whatever stands at a place (at(?, place)), read once for whoever asks of many where each of them is.
  static standing(world: World, place: string): ReadonlySet<string> { return new Set(this.firsts(world, 'at', place)); }
  // Whatever stands at a place, as asking at(thing, place) of each would find it, and whatever is inside an open
  // container of those (as within finds it), read once for everyone who could be there (Presence: OR-8596, some 940
  // questions a still turn of the golden walk); nothing read ahead (each asked) where the world has no at or a query
  // answers it.
  static there(world: World, place: string): There | undefined {
    if (!world.relates('at') || QueryIndex.of(world.module, 'at')) { return undefined; }
    const at = this.standing(world, place);
    return { at, opened: this.opened(world, at) };
  }
  // Whatever is inside an open container among these (those standing at a place): within, for all of them at once.
  private static opened(world: World, there: ReadonlySet<string>): ReadonlySet<string> {
    const out = new Set<string>();
    if (!world.relates('inside')) { return out; }
    for (const box of there) {
      const inside = world.relatedTo('inside', box);
      if (inside.length && !world.test(ModuleWriter.call('shut', box))) { for (const r of inside) { out.add(r.args[0]!); } }
    }
    return out;
  }
  // Inside an open container that stands at the place.
  static within(world: World, entity: string, place: string): boolean {
    if (!world.relates('inside')) { return false; }
    return world.related('inside', entity).some(r => world.test(ModuleWriter.call('at', r.args[1]!, place))
      && !world.test(ModuleWriter.call('shut', r.args[1]!)));
  }
}
