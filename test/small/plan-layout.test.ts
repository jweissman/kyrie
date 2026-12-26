import { describe, expect, it } from 'bun:test';
import { ModuleParser, type Module } from 'kyr-lang';
import { PlanLayout, type Cell, type Tie } from '../../src/topology/plan-layout';
import { PlanPlaces } from '../../src/topology/plan-places';

// Where places stand on a plan is worked out from the ways between them, never written (DR-315, OR-9202).
describe('a plan laid out from its ways', () => {
  const tie = (words: string, how: Partial<Tie> = {}): Tie => {
    const [a, b] = words.split(' ') as [string, string];
    return { a, b, ...how };
  };
  const names = (ties: readonly Tie[]) => [...new Set(ties.flatMap(t => [t.a, t.b]))];
  const near = (p: Cell, q: Cell) => Math.max(Math.abs(p[0] - q[0]), Math.abs(p[1] - q[1])) === 1;
  // A green with a ring of streets about it, an inn off one of them and its yard.
  const town = ['green inn', 'green shrine', 'green shop', 'shop lane', 'lane shrine', 'lane mill',
    'inn yard', 'yard stable'].map(w => tie(w));

  it('sets each place on a cell of its own, and what a way joins side by side', () => {
    const at = PlanLayout.of(names(town), town), cells = [...at.values()].map(String);
    expect(at.size).toBe(8);
    expect(new Set(cells).size).toBe(8);
    for (const { a, b } of town) { expect([a, b, near(at.get(a)!, at.get(b)!)]).toEqual([a, b, true]); }
  });
  it('is the same whatever order its places and ways are written in, and whichever way round', () => {
    const first = PlanLayout.of(names(town), town);
    const turned = [...town].reverse().map(({ a, b }) => ({ a: b, b: a }));
    expect(PlanLayout.of(names(town).reverse(), turned)).toEqual(first);
  });
  it('draws a way to the side it says, and the foot of a stair below its head', () => {
    const ties = [tie('hall gate', { runs: [0, -1] }), tie('hall garden', { runs: [1, 0] }),
      tie('hall cellar', { falls: 1 }), tie('vault cellar', { falls: -1 })];
    const at = PlanLayout.of(names(ties), ties), [x, y] = at.get('hall')!;
    expect(at.get('gate')).toEqual([x, y - 1]);
    expect(at.get('garden')).toEqual([x + 1, y]);
    expect(at.get('cellar')![1]).toBeGreaterThan(y);
    expect(at.get('vault')![1]).toBeGreaterThan(at.get('cellar')![1]);
  });
  it('refuses no set of ways: what cannot all be had is drawn as near as can be', () => {
    // Each north of the next, all the way round; and everything joined to everything.
    const round = [tie('a b', { runs: [0, -1] }), tie('b c', { runs: [0, -1] }), tie('c a', { runs: [0, -1] })];
    expect(new Set([...PlanLayout.of(['a', 'b', 'c'], round).values()].map(String)).size).toBe(3);
    const all = [...'abcdefgh'], every = all.flatMap((a, i) => all.slice(i + 1).map(b => ({ a, b })));
    expect(new Set([...PlanLayout.of(all, every).values()].map(String)).size).toBe(8);
    expect(PlanLayout.of(['alone', 'apart'], []).size).toBe(2);
    expect(PlanLayout.of([], []).size).toBe(0);
  });
  it('sets a place at the free cell nearest another, on the side asked', () => {
    expect(PlanLayout.beside([2, 2], new Set(), [0, 1])).toEqual([2, 3]);
    expect(PlanLayout.beside([2, 2], new Set(['2,3', '3,3', '1,3']), [0.1, 1])).toEqual([3, 2]);
  });
});

describe('a module\'s plan', () => {
  const read = (kyr: string): Module => ModuleParser.parse(`Module t "T" { ${kyr} Goal false. }`);
  const plan = (module: Module) => PlanPlaces.of(module, 'spec', () => new Map(module.entities
    .filter(e => e.space?.kind === 'room' && e.id !== 'road').map(e => [e.id, e.id])));
  const rooms = (...ids: string[]) => ids.map(id => `Place ${id} "the ${id}" is room.`).join(' ');
  const open = `${rooms('road', 'hall', 'court', 'store', 'loft')}
    Passage drive "the drive" is path between road and hall. Passage a "a door" is door between hall and court.
    Passage b "a door" is door between hall and store. Passage c "a door" is door between store and loft.`;
  const known = ['hall', 'court', 'store', 'loft'];

  it('stands as it stood when a hidden way is found, the place behind it outside what was drawn', () => {
    const before = plan(read(open));
    const after = plan(read(`${open} Entity heard: fact "A draught.". ${rooms('priest')}
      Passage hole "a panel" is door between court and priest hidden until heard.`));
    for (const id of known) { expect([id, after.get(id)]).toEqual([id, before.get(id)!]); }
    expect(after.has('priest')).toBe(true);
    expect([...before.values()].map(String)).not.toContain(String(after.get('priest')));
  });
  it('takes a side from the way that says it, and depth from the places', () => {
    const at = plan(read(`${rooms('road', 'hall', 'gate')} Place crypt "the crypt" is room underground.
      Passage drive "the drive" is path between road and hall.
      Passage out "the north gate" is gate between hall and gate running north.
      Passage down "the steps" is steps between hall and crypt.`));
    expect(at.get('gate')![1]).toBeLessThan(at.get('hall')![1]);
    expect(at.get('crypt')![1]).toBeGreaterThan(at.get('hall')![1]);
  });
  it('sets a place made in play beside the one it was made from, and moves nothing', () => {
    const module = read(open), was = plan(module), now = PlanPlaces.with(was, [...known, 'shelter'], [['loft', 'shelter']]);
    expect(near(now.get('shelter')!, now.get('loft')!)).toBe(true);
    for (const id of known) { expect(now.get(id)).toEqual(was.get(id)!); }
  });
  // Most acts of a new life in a town had laid its plan out again, for a ware or a report the world had come to hold.
  it('is laid out once, and again only when there is another place or way', () => {
    const module = read(open), more = read(`${rooms('priest')} Entity bell: item "a bell".`), was = plan(module);
    module.entities.push(more.entities.find(e => e.id === 'bell')!);
    expect(plan(module)).toBe(was);
    module.entities.push(more.entities.find(e => e.id === 'priest')!);
    expect(plan(module)).not.toBe(was);
  });
  const near = (p: Cell, q: Cell) => Math.max(Math.abs(p[0] - q[0]), Math.abs(p[1] - q[1])) === 1;
  it('refuses a side that is no side, at its line', () => {
    expect(() => read(`${rooms('a', 'b')} Passage up "a way" between a and b running up.`)).toThrow(/runs up: say which side/);
  });
});
