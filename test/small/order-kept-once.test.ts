import { describe, expect, it, spyOn } from 'bun:test';
import { ModuleParser, ModuleWriter, World, WorldSlots } from 'kyr-lang';
import type { Campaign } from '../../src/campaign/campaign';
import { JoinOrder } from '../../src/campaign/join-order';
import { KeptJoins, type SlotHeld } from '../../src/campaign/kept-joins';
import { PlacedRead } from '../../src/campaign/placed-read';
import { SlotsRead } from '../../src/campaign/slots-read';

// What a world holds back is kept with the game by the places, in each of its lists, of what stood when it would have
// come (KeptJoins). Those held back one after another stand among the same lists, which are read once for them all
// (OR-10803: a new life's first save had read each list again for each of thirty, up to 0.4 s in one piece, a press
// waiting behind it). Counted here on a list whose first entry says when it is read.
type At = Parameters<typeof KeptJoins.slot>;
describe('the order of what is held back, kept with a game', () => {
  const keys: At[3] = { module: { entities: ['e', 'id'] }, definition: {}, read: new SlotsRead() }, world = {} as World;
  const all = ['a', 'b', 'c', 'd'].map(id => ({ id }));
  const now = (entities: unknown[]) => ({ module: { entities }, definition: {}, world,
    creatures: [] }) as unknown as At[2];
  const slot = (entities: unknown[], rank: number) => ({ module: { entities }, definition: {},
    world: [new Map(), new Map()], creatures: [], rank }) as unknown as SlotHeld;
  const kept = (s: SlotHeld, n: At[2]) => KeptJoins.slot('x', s, n, keys).module.entities;
  it('reads a list once for all that stand at it, and again where the game has grown', () => {
    const named = World.named; World.named = () => [new Map(), new Map()] as never;
    try {
      const stood = all.slice(0, 2), is = now(all);
      let read = 0;
      Object.defineProperty(stood, 0, { get: () => { read++; return all[0]; } });
      expect([1, 2, 3].map(r => kept(slot(stood, r), is))).toEqual([[[0, 2]], [[0, 2]], [[0, 2]]]);
      expect(read).toBe(1);
      expect(kept(slot(stood, 4), now([all[3], ...all.slice(0, 3)]))).toEqual([[1, 3]]);
      expect(kept(slot([all[0], { id: 'gone' }], 5), is)).toEqual([[0, 1], { x: { id: 'gone' } }]);
      expect(kept(slot([all[0], { id: 'gone' }, ...all.slice(1)], 6), is))
        .toEqual([[0, 1], { x: { id: 'gone' } }, [1, 4]]);
    } finally { World.named = named; }
  });
  // Read ahead while the player reads (JoinOrder.ahead), it is not read again by the keep, which a press waits behind
  // (OR-12924: some fifty milliseconds of a new life's first press).
  it('finds what was read ahead of it as it was read', () => {
    const named = World.named; World.named = () => [new Map(), new Map()] as never;
    try {
      const joins = new JoinOrder(), store = { live: [] }, entities = [...all];
      const at = { module: { entities }, definition: {}, world, store } as unknown as Parameters<JoinOrder['slot']>[2];
      let read = 0;
      joins.slot('x', 1, at); joins.slot('y', 2, at);
      entities.push({ id: 'e' });
      Object.defineProperty(entities, 0, { get: () => { read++; return all[0]; } });
      const c = { joins, module: at.module, world,
        tickState: { definition: {}, creatures: store } } as unknown as Campaign;
      expect([...JoinOrder.ahead(c)]).toHaveLength(2);
      expect(read).toBe(1);
      expect(JoinOrder.keptOf(c).joins!.slots.map(x => x.module.entities)).toEqual([[[0, 4]], [[0, 4]]]);
      expect(read).toBe(1);
    } finally { World.named = named; }
  });
  // And what was placed is named again only where its name has been written since it was last kept (OR-12924: twenty
  // thousand entries named at every keep, for the few an act writes).
  it('names again only what was placed of a name written since', () => {
    const assert = (name: string, x: string) => ({ kind: 'assert' as const, call: ModuleWriter.call(name, x) });
    const retract = (name: string, x: string) => ({ ...assert(name, x), kind: 'retract' as const });
    const begun = assert('held', 'a'), m = ModuleParser.parse(`Module w "W" { Kind thing. Relation at(thing).
      Relation seen(thing). Relation held(thing). ${['a', 'b', 'c'].map(t => `Entity ${t}: thing "${t}".`).join(' ')} }`);
    m.initial.push(begun);
    const world = new World(m).apply(['at', 'seen'].flatMap(name => ['a', 'b'].map(x => assert(name, x))));
    const [a, b, seen] = [...world.related('at'), ...world.related('seen')];
    const read = new PlacedRead(new Map<unknown, number>([['n:at', 1], [a, 1], [b, 2], [seen, 1], [begun, 1]]), 2);
    const named = spyOn(WorldSlots, 'entryAt');
    try {
      const first = read.kept(world, m);
      expect(first).toEqual({ ranks: [['n:at', 1]], listed: [['initial', 0, 1]],
        entries: [[['f', 'at', World.key(a!)], 1], [['f', 'seen', World.key(seen!)], 1]] });
      expect(read.kept(world.apply([assert('held', 'c')]), m)).toBe(first);
      expect(named.mock.calls.map(c => c[0])).toEqual(['fat', 'fseen']);
      const gone = world.apply([retract('seen', 'a')]);
      expect(read.kept(gone, m).entries).toEqual(first.entries.slice(0, 1));
      expect(read.kept(gone.apply([retract('at', 'b')]), m).entries).toEqual(first.entries.slice(0, 1));
      expect(named.mock.calls.map(c => c[0])).toEqual(['fat', 'fseen', 'fat']);
    } finally { named.mockRestore(); }
  });
});
