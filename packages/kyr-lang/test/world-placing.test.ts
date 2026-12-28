import { describe, expect, it } from 'bun:test';
import { ModuleParser, ModuleWriter, World, WorldSlots, type Change, type Placing } from 'kyr-lang';

// What a world is given late (a placement held back and taken up, OR-7850) placed where a world that had it from the
// first holds it (World.placed): its facts after what the world held at the placement's slot and holds still, its
// names after the names held there, and before what came after the slot, so that a world listed in the order it holds
// its facts (a receipt's, a save's) is listed as the world installed whole lists it. Two placements of one slot, taken
// up in either order, stand in the order they would have joined; and a clock wound back to catch one up leaves every
// name the world held where it stood.
const m = ModuleParser.parse(`Module w "W" { Kind thing. Kind place.
  Relation at(thing, place). Relation seen(thing). Relation held(thing). Measure count(thing).
  ${['a', 'b', 'c', 'h', 'k'].map(t => `Entity ${t}: thing "${t}".`).join(' ')}
  ${['p', 'q', 'r'].map(p => `Entity ${p}: place "${p}".`).join(' ')} }`);
class Placed {
  static assert(name: string, ...args: string[]): Change { return { kind: 'assert', call: ModuleWriter.call(name, ...args) }; }
  static retract(name: string, ...args: string[]): Change { return { kind: 'retract', call: ModuleWriter.call(name, ...args) }; }
  static listed(w: World): string[] {
    return [...w.view.relations.map(World.format), ...w.view.measures.map(x => `${World.format(x.call)}=${x.value}`)];
  }
  // Each placement's rank, as JoinOrder keeps it: what was placed so, and by which.
  static placing(ranks: Map<unknown, number>, rank: number): Placing {
    return { earlier: this.earlier.bind(this, ranks, rank), earlierName: this.earlierName.bind(this, ranks, rank),
      placed: this.placed.bind(this, ranks, rank), placedName: this.placedName.bind(this, ranks, rank) };
  }
  static earlier(ranks: Map<unknown, number>, rank: number, k: unknown): boolean {
    return (ranks.get(k) ?? Infinity) < rank;
  }
  static earlierName(ranks: Map<unknown, number>, rank: number, n: string): boolean { return this.earlier(ranks, rank, `n:${n}`); }
  static placed(ranks: Map<unknown, number>, rank: number, k: unknown) { ranks.set(k, rank); }
  static placedName(ranks: Map<unknown, number>, rank: number, n: string) { ranks.set(`n:${n}`, rank); }
}
const { assert, retract } = Placed;
// What the world held at the slot; a module after it; then a command, which writes seen(a) again (last).
const slot = new World(m).apply([assert('at', 'a', 'p'), assert('at', 'b', 'p'), assert('seen', 'a'), assert('seen', 'b')]);
const later = [assert('at', 'c', 'q'), assert('held', 'c')];
const command = [retract('seen', 'a'), assert('seen', 'a')];
const h = [assert('at', 'h', 'r'), assert('seen', 'h'), assert('held', 'h'), { kind: 'set', call: ModuleWriter.call('count', 'h'),
  value: ModuleWriter.number(2) } as Change];
const k = [assert('at', 'k', 'r'), assert('held', 'k')];
describe('a world given late what it would have held from the first', () => {
  it('holds it where the world installed whole holds it', () => {
    const whole = slot.apply(h).apply(later).apply(command);
    const before = slot.apply(later).apply(command), now = before.apply(h);
    expect(Placed.listed(now)).not.toEqual(Placed.listed(whole));
    expect(Placed.listed(now.placed(before, slot, Placed.placing(new Map(), 1)))).toEqual(Placed.listed(whole));
  });
  it('holds two of one slot in their order, taken up in either', () => {
    const whole = slot.apply(h).apply(k).apply(later).apply(command), before = slot.apply(later).apply(command);
    const taken: [Change[], number][][] = [[[h, 1], [k, 2]], [[k, 2], [h, 1]]];
    for (const [[first, one], [second, two]] of taken as [[Change[], number], [Change[], number]][]) {
      const ranks = new Map<unknown, number>();
      const placed = before.apply(first).placed(before, slot, Placed.placing(ranks, one));
      const both = placed.apply(second).placed(placed, slot, Placed.placing(ranks, two));
      expect(Placed.listed(both)).toEqual(Placed.listed(whole));
    }
  });
  it('holds it so in a world opened again, its slot kept with the game and found again', () => {
    const whole = slot.apply(h).apply(later).apply(command), before = slot.apply(later).apply(command);
    // Kept by the world as it stood (its facts, and its slot by what it holds still), and opened from them.
    const kept = WorldSlots.kept(slot, before), opened = new World(m, structuredClone(before.view));
    expect(kept.relations.find(([name]) => name === 'seen')).toEqual(['seen', [[0, 1]]]);
    const found = WorldSlots.found(JSON.parse(JSON.stringify(kept)) as typeof kept, opened), now = opened.apply(h);
    expect(Placed.listed(now)).not.toEqual(Placed.listed(whole));
    expect(Placed.listed(now.placed(opened, found, Placed.placing(new Map(), 1)))).toEqual(Placed.listed(whole));
    const entry = before.related('seen')[0]!;
    const name = WorldSlots.nameOf(entry)!, [key] = [...WorldSlots.entriesOf(before, name)!].find(e => e[1] === entry)!;
    expect(WorldSlots.entry(opened, WorldSlots.entryAt(name, key))).toEqual(entry);
    // The same map of them until one is written.
    expect(WorldSlots.entriesOf(before.apply([assert('at', 'k', 'r')]), name)).toBe(WorldSlots.entriesOf(before, name)!);
    expect(WorldSlots.entriesOf(before.apply(command), name)).not.toBe(WorldSlots.entriesOf(before, name)!);
  });
  it('leaves the names it held where they stood, a name emptied and written again', () => {
    const before = slot.apply(later);
    const after = before.apply([retract('at', 'a', 'p'), retract('at', 'b', 'p'), retract('at', 'c', 'q')])
      .apply([assert('at', 'a', 'p'), assert('at', 'b', 'p'), assert('at', 'c', 'q')]);
    expect(after.relationNames()).toEqual(['seen', 'held', 'at']);
    expect(after.placed(before).relationNames()).toEqual(['at', 'seen', 'held']);
  });
});
