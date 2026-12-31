import { type Module, type Operator, type World, type WorldRule, ModuleWriter } from 'kyr-lang';
import { ProcessMemo } from './process-memo';
import { ProcessOpenings } from './process-openings';
import type { ProcessSource, ProcessWait } from './process-view';
import { type WayClearing, WayClears } from './way-clears';

// What it takes to open a thing that bars a way, from the state it is in: whether the company has it, and all that any
// change of it asks for; and the place it stands at, where that is said.
// untold: it has all that some change asks for in the hand, but that change is one of something still to be learnt.
export interface WayOpening { able: boolean; needs: readonly string[]; at?: string; untold?: true }

// What bars a way now, as the world has it (OR-10374): the page, the aim's lead and what a place is shut by had each
// worked it out. Whether the company has stood before it, and what it is told of it, are the player's.
type At = Pick<ProcessSource, 'world'>;
export class WayBars {
  // The things in a state that blocks a way they are on, once a world.
  static blocking({ world: w }: At): ReadonlySet<string> {
    return ProcessMemo.once({ module: w.module, world: w }, 'blocking', () => new Set(w.relates('blocksWhen')
      ? w.related('blocksWhen').filter(b => w.test(ModuleWriter.call('state', b.args[0]!, b.args[1]!)))
        .map(b => b.args[0]!) : []));
  }
  // Whether an act would set something in a state that blocks its way (a wall built back up across the stair), and
  // not a step nearer to open than it stands: a gate's rusted pawl oiled, the wheel still to be turned (OR-12566).
  static bars({ world: w }: At, action: Operator): boolean {
    return w.relates('blocksWhen') && (action.success ?? []).some(c => c.kind === 'assert' && c.call?.name === 'state'
      && w.test(ModuleWriter.call('blocksWhen', ...c.call.args)) && !this.nearer(w, c.call.args[0]!, c.call.args[1]!));
  }
  private static nearer(w: World, thing: string, state: string): boolean {
    const now = w.one('state', thing);
    return !!now && this.toOpen(w, thing, state) < this.toOpen(w, thing, now);
  }
  // How many changes of a thing, one after another, bring it from a state to one that blocks no way; endless by none.
  private static toOpen(w: World, thing: string, state: string): number {
    const steps = w.related('changeOf').filter(r => r.args[1] === thing)
      .map(({ args: [how] }) => [w.one('changeFrom', how!), w.one('changeTo', how!)] as const);
    const far = new Map([[state, 0]]);
    for (const [at, n] of far) {
      if (!w.test(ModuleWriter.call('blocksWhen', thing, at))) { return n; }
      for (const [from, to] of steps) { if (from === at && to && !far.has(to)) { far.set(to, n + 1); } }
    }
    return Infinity;
  }
  // Whether an act would open a way from a place that a thing bars now, where that thing has no change of its own to be
  // opened by: the lever of a floor that turns to a forge's other bridges (OR-13736), a tree greeted by its name.
  static frees(at: At, from: string, action: Operator): boolean {
    const w = at.world, states = (action.success ?? []).filter(e => e.kind === 'assert' && e.call?.name === 'state');
    if (!states.length) { return false; }
    const shut = this.blocking(at);
    return states.some(({ call }) => {
      const [thing, state] = call!.args;
      return shut.has(thing!) && !this.opening(at, 'party', thing!)
        && !w.test(ModuleWriter.call('blocksWhen', thing!, state!))
        && w.relatedTo('connects', from).some(l => w.test(ModuleWriter.call('on', thing!, l.args[0]!)));
    });
  }
  // A thing on a way from one place to the next, in a state that blocks it (the speaking door, sealed).
  static thing(at: At, from: string, to: string): string | undefined {
    const w = at.world, things = this.blocking(at);
    if (!things.size || !w.relates('on')) { return undefined; }
    const ways = new Set(this.ways(w, from, to));
    return w.related('on').find(r => ways.has(r.args[1]!) && things.has(r.args[0]!))?.args[0];
  }
  // The same, or what a way there that opens only while a thing is so turns on, still shut (Passage … opening when
  // state(gear, turning)): AT-14, the barrow's winch had barred the stair, and the lead knew no bar.
  static at(at: At, from: string, to: string): string | undefined {
    const w = at.world;
    return this.thing(at, from, to) ?? this.ways(w, from, to)
      .flatMap(way => this.closed(at, way) ? this.turning(w.module).get(way) ?? [] : [])[0];
  }
  // What every way of the module's that opens so turns on (a winch's wheel, a lever).
  static works(module: Module): ReadonlySet<string> {
    return ProcessMemo.of(module, 'works', () => new Set([...this.turning(module).values()].flat()));
  }
  // What would open a thing, from the state it is in; none where nothing would.
  static opening({ world: w }: At, party: string, thing: string): WayOpening | undefined {
    const state = w.one('state', thing);
    const changes = w.related('changeOf').filter(r => r.args[1] === thing).map(r => r.args[0]!)
      .filter(c => !state || w.test(ModuleWriter.call('changeFrom', c, state)));
    if (!changes.length) { return undefined; }
    const at = w.one('at', thing), equipped = changes.filter(c => w.test(ModuleWriter.call('equippedFor', party, c)));
    // The rods of a lock rung in the order of twelve hour-names are no way in for whoever does not know the names.
    const able = equipped.some(c => !w.relates('changeKnows') || w.test(ModuleWriter.call('informedFor', party, c)));
    return { able, ...equipped.length && !able ? { untold: true } : {}, ...at ? { at } : {},
      needs: [...new Set(changes.flatMap(c => w.related('needs', c).map(r => r.args[1]!)))] };
  }
  // What stands elsewhere and opens a thing by a rule of its place, the thing having no change of its own: the wheel in
  // its room that drains the black water out of the hall (OR-11711), and what working it asks, from the state it is in.
  static gear(at: At, party: string, thing: string): WayOpening & { gear: string; at: string } | undefined {
    for (const gear of this.geared(at.world.module).get(thing) ?? []) {
      const opening = this.opening(at, party, gear);
      if (opening?.at) { return { ...opening, at: opening.at, gear }; }
    }
    return undefined;
  }
  // Each thing that a rule puts in a state that bars its way no more, with the others that rule asks the state of.
  private static geared(module: Module): ReadonlyMap<string, string[]> {
    return ProcessMemo.of(module, 'geared', () => {
      const out = new Map<string, string[]>(), blocks = (module.initial ?? []).filter(c => c.call.name === 'blocksWhen')
        .map(c => c.call.args), barring = new Set(blocks.map(([t]) => t!));
      for (const r of module.rules ?? []) {
        const freed = r.effects.flatMap(c => c.kind === 'assert' && c.call.name === 'state' && barring.has(c.call.args[0]!)
          && !blocks.some(b => b[0] === c.call.args[0] && b[1] === c.call.args[1]) ? [c.call.args[0]!] : []);
        for (const thing of freed) {
          out.set(thing, [...out.get(thing) ?? [], ...this.asked(r).filter(id => id !== thing)]);
        }
      }
      return out;
    });
  }
  // The things whose state a rule asks.
  private static asked(rule: WorldRule): string[] {
    const out: string[] = [];
    ModuleWriter.conditionCalls(rule.when, c => { if (c.name === 'state') { out.push(c.args[0]!); } return c; });
    return out;
  }
  // The way a rule opens, where it is one that does: a way that opens only while something holds (Passage … opening
  // when …) is kept shut by a fact, unopened(way), and what opens it takes that fact away (WorldConstructs.opening;
  // OR-9547: never known by how the rule's id is spelled).
  static opened(rule: WorldRule): string | undefined {
    return rule.effects.find(c => c.kind === 'retract' && c.call.name === this.shut)?.call.args[0];
  }
  static readonly shut = 'unopened';
  // Whether a way is shut now that opens only while something is so.
  static closed({ world }: At, passage: string): boolean {
    return world.test(ModuleWriter.call(this.shut, passage));
  }
  // The acts that wait out a way shut now that opens at its hour (the ebb off a causeway), each where it is done.
  static waits(at: At, passage: string): readonly ProcessWait[] {
    return this.closed(at, passage) ? ProcessOpenings.way({ world: at.world, module: at.world.module }, passage) : [];
  }
  // The wait that opens a way shut now, where all that keeps it so is the hour (OR-10860: the ford road, its gate kept
  // by day and unwatched at night): were it night, or day again, a rule that opens it would hold. The common waits,
  // had anywhere, so the place to wait is where the way starts.
  static hour(at: At, passage: string): 'wait_for_dark' | 'wait_for_light' | undefined {
    const w = at.world, night = ModuleWriter.call('dark');
    if (!w.relates('dark') || !this.closed(at, passage)) { return undefined; }
    const dark = w.test(night), turned = w.apply([{ kind: dark ? 'retract' : 'assert', call: night }]);
    const opens = (w.module.rules ?? []).some(r => this.opened(r) === passage && turned.test(r.when));
    return opens ? dark ? 'wait_for_light' : 'wait_for_dark' : undefined;
  }
  // What clears a way from one place to the next, where every way there opens only while something is so and is shut
  // now: the first of them that something would (WayClears).
  static clearing(at: ProcessSource, from: string, to: string): WayClearing | undefined {
    const ways = this.ways(at.world, from, to);
    if (!ways.length || !ways.every(way => this.closed(at, way))) { return undefined; }
    return ways.map(way => WayClears.of(at, way, at.module.rules?.find(r => this.opened(r) === way))).find(Boolean);
  }
  private static ways(w: World, from: string, to: string): string[] {
    return w.relatedTo('connects', from).filter(l => l.args[2] === to).map(l => l.args[0]!);
  }
  // Each way that opens only while a thing is so, with the things its rule asks the state of.
  private static turning(module: Module): ReadonlyMap<string, string[]> {
    return ProcessMemo.of(module, 'turning', () => {
      const out = new Map<string, string[]>();
      for (const r of module.rules ?? []) {
        const way = this.opened(r);
        if (way) { out.set(way, this.asked(r)); }
      }
      return out;
    });
  }
}
