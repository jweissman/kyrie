import { afterEach, describe, expect, it } from 'bun:test';
// The parser first: Kyr's entry, loaded first, meets the language's inner cycle half-made (OR-542).
import { ModuleParser, KeptReading, ModuleWriter, World, type Change } from 'kyr-lang';
import { PresenterNode } from '../../src/presentation/presenter-graph';
import { KnownCountry } from '../../src/presentation/known-country';

// The presenter graph's node (OR-8596, the spike): a query of the frame keyed by what varies, held by the stamps of
// what it read and the versions of the nodes it asked, with early cutoff (src/presentation/presenter-graph.ts).
const m = ModuleParser.parse(`Module g "G" { Kind thing. Relation at(thing, thing). Relation sent(thing).
  Entity reeve: thing "the reeve". Entity miller: thing "the miller". Entity mill: thing "the mill".
  Entity green: thing "the green". Initially Assert at(reeve, green). Initially Assert at(miller, green). }`);
const call = ModuleWriter.call;
const move = (who: string, from: string, to: string): Change[] => [{ kind: 'retract', call: call('at', who, from) },
  { kind: 'assert', call: call('at', who, to) }];
const start = () => new World(m).apply(m.initial);
// Each node counts the times it is worked out.
const counted = () => {
  const times = { where: 0, placed: 0, said: 0 };
  // Where someone is: keyed by who.
  const where = new PresenterNode<string, string | undefined>('where', { key: who => who,
    read: (world, who) => { times.where++; return world.related('at', who)[0]?.args[1]; } });
  // Whether someone is anywhere, asking the node above: placed or not, whatever the place.
  const placed = new PresenterNode<string, boolean>('placed', { key: who => who,
    read: (world, who) => { times.placed++; return where.of(world, who) !== undefined; } });
  // Said of someone, from whether they are placed alone.
  const said = new PresenterNode<string, string>('said', { key: who => who,
    read: (world, who) => { times.said++; return placed.of(world, who) ? `${who} is about` : `${who} is gone`; } });
  return { times, where, placed, said };
};
afterEach(() => { PresenterNode.oracle = false; PresenterNode.keeping = true; });

describe('a node of the presenter graph', () => {
  it('keeps a value for each key, never one slot for every asker', () => {
    const { times, where } = counted(), w = start();
    expect([where.of(w, 'reeve'), where.of(w, 'miller'), where.of(w, 'reeve'), where.of(w, 'miller')])
      .toEqual(['green', 'green', 'green', 'green']);
    expect(times.where).toBe(2);
  });
  it('holds from one world to the next while nothing it read is written, and is worked out again where it is', () => {
    const { times, where } = counted(), w0 = start();
    where.of(w0, 'reeve');
    const w1 = w0.apply([{ kind: 'assert', call: call('sent', 'reeve') }, ...move('miller', 'green', 'mill')]);
    expect(where.of(w1, 'reeve')).toBe('green');
    expect(times.where).toBe(1);
    expect(where.of(w1.apply(move('reeve', 'green', 'mill')), 'reeve')).toBe('mill');
    expect(times.where).toBe(2);
  });
  it('cuts off early: a node it asked worked out again to an equal value holds the asker', () => {
    const { times, said } = counted(), w0 = start();
    expect(said.of(w0, 'reeve')).toBe('reeve is about');
    // The reeve moved: where is worked out again (another place), and placed (placed still, the same), and said holds.
    const w1 = w0.apply(move('reeve', 'green', 'mill'));
    expect(said.of(w1, 'reeve')).toBe('reeve is about');
    expect(times).toEqual({ where: 2, placed: 2, said: 1 });
    // Gone from everywhere: said is worked out again.
    expect(said.of(w1.apply([{ kind: 'retract', call: call('at', 'reeve', 'mill') }]), 'reeve')).toBe('reeve is gone');
    expect(times).toEqual({ where: 3, placed: 3, said: 2 });
  });
  it('is its own reads to a node asking it, and all of them to any other reading', () => {
    const { said } = counted(), w0 = start();
    // A reading that is no node, kept by the world's reads alone, reads what the nodes under it read.
    const outer = KeptReading.read(w0, () => said.of(w0, 'reeve'));
    expect(outer.kept?.reads).toContain('at');
    expect(KeptReading.holds(w0.apply(move('reeve', 'green', 'mill')), outer.kept!)).toBe(false);
  });
  // The nodes under it are found by their keys as what they read is noted: an ask that notes them again asks the keys
  // again (OR-12621: a screen asks the one search of the ways some fifty times).
  it('notes all under it once in each reading, however often it is asked there', () => {
    const w0 = start(), w1 = w0.apply(move('miller', 'green', 'mill'));
    let keys = 0;
    const where = new PresenterNode<string, number>('where', { key: who => { keys++; return who; },
      read: (world, who) => world.related('at', who).length });
    const said = new PresenterNode<string, string>('said', { key: who => who,
      read: (world, who) => `${who} ${where.of(world, who)}` });
    const noting = (read: () => void) => { keys = 0; read(); return keys; };
    const reading = (w: World, asks: number) => KeptReading.read(w, () => {
      for (let i = 0; i < asks; i++) { said.of(w, 'reeve'); }
    }).kept!;
    said.of(w0, 'reeve');
    expect(noting(() => said.of(w0, 'reeve'))).toBe(0);
    const once = noting(() => reading(w0, 1));
    expect(once).toBeGreaterThan(0);
    expect(noting(() => reading(w0, 5))).toBe(once);
    // Each reading is told all of it, one within another too, and in the next world.
    const outer = KeptReading.read(w0, () => { said.of(w0, 'reeve'); return reading(w0, 2); });
    for (const kept of [reading(w0, 1), reading(w1, 3), outer.kept!, outer.value]) {
      expect([kept.reads, [...kept.picks!.get('at')!]]).toEqual([['at'], ['0\u0000reeve']]);
    }
    // A reading of two worlds is told of each.
    expect(noting(() => KeptReading.read(w0, () => { said.of(w0, 'reeve'); said.of(w1, 'reeve'); })))
      .toBeGreaterThan(once);
  });
  it('is held by its oracle to the node worked out whole', () => {
    let n = 0;
    const drifting = new PresenterNode<string, number>('drifting', { key: k => k, read: () => n++ });
    const w = start();
    drifting.of(w, 'k');
    PresenterNode.oracle = true;
    expect(() => drifting.of(w, 'k')).toThrow('the drifting node kept is not the node worked out whole');
  });
  it('compares values by their shape, not their identity', () => {
    expect(PresenterNode.equal({ a: [1, { b: new Set(['x']) }] }, { a: [1, { b: new Set(['x']) }] })).toBe(true);
    expect(PresenterNode.equal({ a: [1, 2] }, { a: [1, 3] })).toBe(false);
    expect(PresenterNode.equal({ a: 1 }, { a: 1, b: undefined })).toBe(false);
  });
  it('reads what a part of the world kept for it read, though another reading asked that part first', () => {
    // The places told of are kept for each world (KnownCountry); read first outside the node (the screen asked them
    // before the chart), they were read by the node as nothing, and a place told of after held off the map (OR-8596).
    const k = ModuleParser.parse(`Module k "K" { Kind thing. Relation knows(thing, thing). Relation leadsTo(thing, thing).
      Entity party: thing "the company". Entity rumour: thing "a rumour". Entity barrow: thing "the barrow".
      Initially Assert leadsTo(rumour, barrow). }`);
    const told = new PresenterNode<string, readonly string[]>('told', { key: who => who,
      read: (world, who) => KnownCountry.of(world, who).told });
    const w0 = new World(k).apply(k.initial);
    expect(KnownCountry.of(w0, 'party').told).toEqual([]);
    expect(told.of(w0, 'party')).toEqual([]);
    expect(told.of(w0.apply([{ kind: 'assert', call: call('knows', 'party', 'rumour') }]), 'party')).toEqual(['barrow']);
  });
});
