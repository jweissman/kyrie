import { describe, expect, it } from 'bun:test';
import { World } from 'kyr-lang';
import { KeptJoins, type SlotHeld } from '../../src/campaign/kept-joins';
import { SlotsRead } from '../../src/campaign/slots-read';

// What a world holds back is kept with the game by the places, in each of its lists, of what stood when it would have
// come (KeptJoins). Those held back one after another stand among the same lists, which are read once for them all
// (OR-10803: a new life's first save had read each list again for each of thirty, up to 0.4 s in one piece, a press
// waiting behind it). Counted here on a list that says when it is gone through.
type At = Parameters<typeof KeptJoins.slot>;
class Listed extends Array<{ id: string }> {
  static read = 0;
  override entries() { Listed.read++; return super.entries(); }
}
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
      const stood = Listed.from(all.slice(0, 2)) as Listed, is = now(all);
      Listed.read = 0;
      expect([1, 2, 3].map(r => kept(slot(stood, r), is))).toEqual([[[0, 2]], [[0, 2]], [[0, 2]]]);
      expect(Listed.read).toBe(1);
      expect(kept(slot(stood, 4), now([all[3], ...all.slice(0, 3)]))).toEqual([[1, 3]]);
      expect(kept(slot(Listed.from([all[0]!, { id: 'gone' }]), 5), is)).toEqual([[0, 1], { x: { id: 'gone' } }]);
    } finally { World.named = named; }
  });
});
