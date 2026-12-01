import { describe, expect, it } from 'bun:test';
import { ModuleCompiler, ModuleParser, ModuleWriter, World, type Change, type Operator } from 'kyr-lang';
import { ActionSchemas } from '../../src/campaign/action-schemas';
import { KeptGroundings } from '../../src/campaign/kept-groundings';
import { Operators } from '../../src/campaign/operators';
import { Planner } from '../../src/campaign/planner';

// Some of an actor's schemas asked through the line the whole is asked through (OR-5412: KeptGroundings.all's only,
// Operators.legalOf): a journey's leg asks its ways, the attention the schemas its reasons read, the telling the
// topics that could pay. Those asked share their grounding with the whole asked after; what a write woke of the rest
// is kept pending, and asked by whoever asks it next. Held to grounding every act afresh in every world of a seeded
// walk, whichever is asked, a subset or the whole; and the whole asked after a subset grounds none of it again.
const module = new ModuleCompiler().instantiate(ModuleParser.parse(`Module lanes "Lanes" {
  Kind group. Kind place. Kind passage. Kind thing.
  Relation at(entity, place) exclusive. Relation connects(passage, place, place). Relation shut(passage).
  Relation lit(place). Relation portable(thing). Relation owns(group, thing). Relation keeper(group).
  Relation distinct(entity, entity).
  Entity party: group "Party". Entity bryn: group "Bryn".
  Entity hall: place "Hall". Entity yard: place "Yard". Entity cellar: place "Cellar".
  Entity door: passage "Door". Entity trap: passage "Trap".
  Entity cup: thing "Cup". Entity lamp: thing "Lamp".
  Initially Assert at(party, hall). Initially Assert at(bryn, yard). Initially Assert keeper(bryn).
  Initially Assert connects(door, hall, yard). Initially Assert connects(door, yard, hall).
  Initially Assert connects(trap, hall, cellar). Initially Assert connects(trap, cellar, hall).
  Initially Assert shut(trap). Initially Assert lit(hall). Initially Assert portable(cup). Initially Assert portable(lamp).
  Initially Assert at(cup, yard). Initially Assert at(lamp, hall).
  Action go(actor: group, way: passage, origin: place, destination: place) "Go by {way}" {
    Requires at(actor, origin) and connects(way, origin, destination) and not shut(way).
    On success { Assert at(actor, destination). }
  }
  Action open(actor: group, way: passage, site: place) "Open {way}" {
    Requires at(actor, site) and connects(way, site, ?beyond) and shut(way).
    On success { Retract shut(way). }
  }
  Action take(actor: group, thing: thing, site: place) "Take {thing}" {
    Requires at(actor, site) and lit(site) and at(thing, site) and portable(thing).
    On success { Assert owns(actor, thing). }
  }
  Action greet(actor: group, other: group, site: place) "Greet {other}" {
    Requires at(actor, site) and at(other, site) and keeper(other) and distinct(actor, other).
  }
  Action show(actor: group, thing: thing) "Show {thing}" { Requires owns(actor, thing). }
  Goal false.
}`), 'lanes').module;
const call = ModuleWriter.call;
const assert = (name: string, ...args: string[]): Change => ({ kind: 'assert', call: call(name, ...args) });
const retract = (name: string, ...args: string[]): Change => ({ kind: 'retract', call: call(name, ...args) });
const labels = ActionSchemas.labels(module);

class Lanes {
  static next(seed: { n: number }, n: number): number {
    seed.n = (Math.imul(seed.n, 1103515245) + 12345) >>> 0;
    return seed.n % n;
  }
  // A move, a door, someone coming or going, a light, a thing taken up or put down.
  static change(world: World, seed: { n: number }): Change[] {
    const places = ['hall', 'yard', 'cellar'], p = places[this.next(seed, 3)]!;
    const flip = (name: string, ...args: string[]) => [world.holds(World.key(call(name, ...args)))
      ? retract(name, ...args) : assert(name, ...args)];
    const kinds: (() => Change[])[] = [
      () => [retract('at', 'party', world.one('at', 'party')!), assert('at', 'party', p)],
      () => [retract('at', 'party', world.one('at', 'party')!), assert('at', 'party', p)],
      () => flip('shut', 'trap'), () => [retract('at', 'bryn', world.one('at', 'bryn')!), assert('at', 'bryn', p)],
      () => flip('lit', p), () => flip('owns', 'party', 'cup')];
    return kinds[this.next(seed, kinds.length)]!();
  }
  static afresh(world: World, only?: ReadonlySet<string>): string[] {
    return module.actions.filter(s => !only || only.has(s.id)).flatMap(schema => this.bindings(schema)
      .map(b => ActionSchemas.instance(schema, b, labels)).filter(op => Planner.applicable(world, op))
      .map(op => op.id));
  }
  private static bindings(schema: Operator): Record<string, string>[] {
    let rows: Record<string, string>[] = [{}];
    for (const p of schema.parameters ?? []) {
      const pool = p.name === 'actor' ? ['party'] : module.entities.filter(e => e.type === p.type).map(e => e.id);
      rows = rows.flatMap(row => pool.map(id => ({ ...row, [p.name]: id })));
    }
    return rows;
  }
}
// Each schema grounded by an actor's groundings (KeptGroundings.take), counted while f runs.
function counted<T>(f: () => T): { out: T; grounded: string[] } {
  type Take = (...a: Parameters<KeptGroundings['of']>) => unknown;
  const grounded: string[] = [], kept = KeptGroundings.prototype as unknown as { take: Take }, take = kept.take;
  kept.take = function (this: KeptGroundings, ...args: Parameters<KeptGroundings['of']>) {
    const [world, schema, actor, ground] = args;
    return take.call(this, world, schema, actor, () => { grounded.push(schema.id); return ground(); });
  };
  try { return { out: f(), grounded }; } finally { kept.take = take; }
}
const subsets: ReadonlySet<string>[] = [new Set(['go']), new Set(['take', 'show']), new Set(['greet', 'open'])];

describe('some of the schemas asked through the line the whole is', () => {
  it('give what grounding afresh gives, a subset or the whole, over seeded walks', () => {
    let checked = 0;
    for (const seed of [3, 11, 58, 1201, 4881]) {
      const r = { n: seed }, operators = new Operators(module);
      let world = new World(module).apply(module.initial);
      for (let step = 0; step < 100; step++) {
        // Mostly a subset (a journey's legs), now and then the whole (where it stops).
        const pick = Lanes.next(r, 5), only = subsets[pick];
        const ids = (only ? operators.legalOf(world, 'party', only) : operators.applicable(world, 'party')).map(o => o.id);
        expect({ seed, step, ids }).toEqual({ seed, step, ids: Lanes.afresh(world, only) });
        checked++;
        world = world.apply(Lanes.change(world, r));
      }
    }
    expect(checked).toBe(500);
  });
  it('shares what a subset grounds with the whole asked after it, and asks the rest a write woke', () => {
    const operators = new Operators(module), start = new World(module).apply(module.initial);
    operators.applicable(start, 'party');
    // Moved: the subset grounds its own schemas alone; the whole asked after grounds the rest, and none of those again.
    const moved = start.apply([retract('at', 'party', 'hall'), assert('at', 'party', 'yard')]);
    const some = counted(() => operators.legalOf(moved, 'party', new Set(['go', 'take'])));
    expect(new Set(some.grounded)).toEqual(new Set(['go', 'take']));
    const whole = counted(() => operators.applicable(moved, 'party'));
    expect(whole.grounded).not.toContain('go');
    expect(whole.grounded).not.toContain('take');
    expect(whole.grounded).toEqual(expect.arrayContaining(['greet', 'open']));
    expect(whole.out.map(o => o.id)).toEqual(Lanes.afresh(moved));
    // Woken in a world only a subset was asked in, and moved on unasked: still asked by the whole in the next.
    const lit = moved.apply([assert('lit', 'yard')]);
    operators.legalOf(lit, 'party', new Set(['go']));
    const on = lit.apply([assert('owns', 'party', 'lamp')]);
    const after = counted(() => operators.applicable(on, 'party'));
    expect(after.grounded).toEqual(expect.arrayContaining(['take', 'show']));
    expect(after.out.map(o => o.id)).toEqual(Lanes.afresh(on));
    expect(after.out.map(o => o.id)).toContain('take(party,cup,yard)');
  });
});
