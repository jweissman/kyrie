import { describe, expect, it, spyOn } from 'bun:test';
import { FactLineage } from '../src/fact-lineage';
import { SharedFacts } from '../src/shared-facts';
import { KeptReading, ModuleParser, ModuleWriter, Stamps, World, type Change } from 'kyr-lang';

// A world's lists read off their lines (FactLineage) read as the whole lists do: the facts by an argument, in the
// order the lists hold them; what an exclusive assert displaces; what differs between two worlds; and the change
// lines between them. The oracle is the same writes made with no list given a line (afresh), every view read from
// the whole list as before; the writes are many, over many worlds, so that lines are copied, grow past their most and
// are rooted again, and worlds of one root and of different roots are compared.
const things = Array.from({ length: 24 }, (_, i) => `t${i}`), places = ['p0', 'p1', 'p2', 'p3', 'p4'];
const m = ModuleParser.parse(`Module w "W" { Kind thing. Kind place.
  Relation at(thing, place) exclusive. Relation tag(thing, thing). Relation lit(thing). Measure count(thing).
  ${things.map(t => `Entity ${t}: thing "${t}".`).join(' ')} ${places.map(p => `Entity ${p}: place "${p}".`).join(' ')} }`);
// The walk's seeded draws (an instance), and its helpers: a call written, a random change, a line of worlds walked, a
// world read, and what differs between two worlds.
class Lineage {
  private n = 7;
  next(k: number): number { this.n = (this.n * 1103515245 + 12345) % 2147483648; return this.n % k; }
  pick<T>(xs: readonly T[]): T { return xs[this.next(xs.length)]!; }
  static readonly names = ['at', 'tag', 'lit', 'count'];
  static call(name: string, ...args: string[]) { return ModuleWriter.call(name, ...args); }
  static change(d: Lineage): Change {
    const t = d.pick(things), kind = d.next(7), call = this.call.bind(this);
    if (kind < 3) { return { kind: 'assert', call: call('at', t, d.pick(places)) }; }
    if (kind === 3) { return { kind: d.next(2) ? 'assert' : 'retract', call: call('tag', t, d.pick(things)) }; }
    if (kind === 4) { return { kind: d.next(2) ? 'assert' : 'retract', call: call('lit', t) }; }
    if (kind === 5) { return { kind: 'retract', call: call('at', t, d.pick(places)) }; }
    return { kind: d.next(3) ? 'increase' : 'set', call: call('count', t), value: ModuleWriter.number(d.next(3)) };
  }
  static walk(afresh: boolean): World[] {
    // Its stamps kept to an earlier one only while two names are written since, so that two worlds are often of one
    // earlier stamps, or one the other's, or of neither (see Stamps.written).
    FactLineage.afresh = afresh; Stamps.few = 2;
    try {
      const d = new Lineage(), worlds = [new World(m)];
      for (let i = 0; i < 160; i++) {
        const from = worlds[i > 8 && d.next(5) === 0 ? i - d.next(8) : i]!;
        worlds.push(from.apply(Array.from({ length: 1 + d.next(i % 17 === 0 ? 120 : 6) }, () => this.change(d))));
      }
      return worlds;
    } finally { FactLineage.afresh = false; Stamps.few = 64; }
  }
  static read(w: World) {
    return {
      at: things.map(t => w.related('at', t).map(World.format)),
      in: places.map(p => w.relatedTo('at', p).map(World.format)),
      tag: things.map(t => w.related('tag', t).map(World.format)), by: things.map(t => w.relatedTo('tag', t).length),
      lit: w.related('lit').map(World.format), count: things.map(t => w.measuresOf(t).map(x => `${x.value}`)),
    };
  }
  static differ(a: World, b: World) { return b.differing(a, this.names).map(World.format).sort(); }
  // Who is at a place and with what, read afresh: what a kept reading of the key must give.
  static fresh(w: World, key: { t: string; p: string }) {
    return [...w.related('at', key.t).map(World.format), w.relatedTo('tag', key.t).length,
      ...w.relatedTo('at', key.p).map(World.format)];
  }
}
const call = Lineage.call.bind(Lineage), names = Lineage.names;

describe('a world read off its lists\' lines', () => {
  const lined = Lineage.walk(false), whole = Lineage.walk(true);
  it('holds and reads every list as the whole list does', () => {
    for (const [i, w] of lined.entries()) { expect(Lineage.read(w)).toEqual(Lineage.read(whole[i]!)); }
  });
  it('tells what differs between two worlds, and their change lines, as going through every fact does', () => {
    for (let i = 1; i < lined.length; i++) {
      for (const j of [i - 1, Math.max(0, i - 5), Math.floor(i / 2)]) {
        expect(Lineage.differ(lined[j]!, lined[i]!)).toEqual(Lineage.differ(whole[j]!, whole[i]!));
        expect(lined[i]!.changes(lined[j]!)).toEqual(whole[i]!.changes(whole[j]!));
      }
    }
  });
  it('tells the changes that make one world another, in the order the whole lists give them', () => {
    for (let i = 1; i < lined.length; i++) {
      for (const j of [i - 1, Math.max(0, i - 5), Math.floor(i / 2)]) {
        expect(lined[i]!.changesSince(lined[j]!)).toEqual(whole[i]!.changesSince(whole[j]!));
        expect(lined[j]!.changesSince(lined[i]!)).toEqual(whole[j]!.changesSince(whole[i]!));
      }
    }
  });
  it('tells them of one thing moved without going through where every other is', () => {
    const before = new World(m).apply(things.map(t => ({ kind: 'assert' as const, call: call('at', t, 'p0') })));
    const after = before.apply([{ kind: 'assert', call: call('at', 't3', 'p1') }]);
    const through = spyOn(SharedFacts.prototype, 'entries');
    try {
      expect(after.changesSince(before).map(c => [c.kind, World.format(c.call)]))
        .toEqual([['retract', 'at(t3, p0)'], ['assert', 'at(t3, p1)']]);
      expect(through).not.toHaveBeenCalled();
    } finally { through.mockRestore(); }
  });
  it('tells the names two worlds have written differently, as comparing every name does', () => {
    // Off the names written since an earlier world's stamps (Stamps.written), for worlds one of the other's line, of
    // one earlier world, and of neither (branched long before).
    for (let i = 1; i < lined.length; i++) {
      for (const j of [i - 1, Math.max(0, i - 5), Math.floor(i / 2), 0]) {
        const [a, b] = [lined[i]!, lined[j]!], differ = names.filter(n => a.stamp(n) !== b.stamp(n));
        expect(new Set(a.stamping.written(b.stamping, true))).toEqual(new Set(differ));
        expect(new Set(a.stamping.written(b.stamping))).toEqual(new Set(differ.filter(n => a.stamp(n))));
      }
    }
  });
});
describe('a world\'s lines, kept and rooted again', () => {
  const lined = Lineage.walk(false);
  it('tells two worlds each written since one earlier one apart by what each wrote', () => {
    const w = new World(m), a = w.apply([{ kind: 'assert', call: call('at', 't0', 'p0') }]);
    const b = w.apply([{ kind: 'assert', call: call('lit', 't1') }]);
    expect(new Set(a.stamping.written(b.stamping, true))).toEqual(new Set(['at', 'lit']));
    expect(a.stamping.written(b.stamping)).toEqual(['at']);
  });
  it('tells which facts were put back in another place, the rest listed in one order in both', () => {
    let told = 0;
    for (let i = 1; i < lined.length; i++) {
      for (const j of [i - 1, Math.max(0, i - 5), Math.floor(i / 2)]) {
        const [was, is] = [lined[j]!.held('at')[0], lined[i]!.held('at')[0]], moved = FactLineage.moved(was, is);
        if (!moved) { continue; }
        const [early, late] = [[was, is], [is, was]].map(([a, b]) => [...a?.keys() ?? []]
          .filter(k => b?.has(k) && !moved.includes(k)));
        expect(early).toEqual(late);
        told += moved.length;
      }
    }
    expect(told).toBeGreaterThan(20);
  });
  it('keeps a reading only while what it picked is as it was', () => {
    // Readings that pick a few facts of where everyone is (who is at a place among them, in the order the list holds
    // them, which a fact put back changes), kept from world to world along each one's line: each kept value is what
    // reading it afresh gives, and some are kept.
    const keys = things.slice(0, 6).map((t, i) => ({ t, p: places[i % 5]! }));
    let kept = 0;
    for (const w of lined) {
      for (const key of keys) {
        let ran = false;
        const value = KeptReading.memo(w, key, () => { ran = true; return Lineage.fresh(w, key); });
        if (!ran) { kept++; }
        expect(value).toEqual(Lineage.fresh(w, key));
      }
    }
    expect(kept).toBeGreaterThan(100);
  });
  it('gives a list copied to be written a line, and roots it again once much is written', () => {
    const w = new World(m).apply([{ kind: 'assert', call: call('at', 't0', 'p0') }]);
    const next = w.apply([{ kind: 'assert', call: call('at', 't1', 'p1') }]);
    const held = next.held('at')[0]!, line = FactLineage.of(held)!;
    // Of the line begun where there were none: rooted at nothing, both written since.
    expect(line.root).toBe(FactLineage.empty);
    expect([...line.added.keys()]).toEqual([World.key(call('at', 't0', 'p0')), World.key(call('at', 't1', 'p1'))]);
    // A list's line holds what differs from its root, no more: from a world with everyone somewhere, every one of
    // them moved is a fact taken from the root and one added, until the line is past its most and rooted again.
    const placed = new World(m, { relations: things.map(t => call('at', t, 'p0')), measures: [] });
    let far = placed;
    for (const t of things) { far = far.apply([{ kind: 'assert', call: call('at', t, 'p1') }]); }
    const root = placed.held('at')[0];
    expect(FactLineage.of(far.held('at')[0])!.root).toBe(root!);
    far = far.apply([{ kind: 'assert', call: call('at', 't0', 'p2') }]);
    expect(FactLineage.of(far.held('at')[0])!.root).not.toBe(root!);
    expect(far.relatedTo('at', 'p1').length).toBe(23);
  });
});
