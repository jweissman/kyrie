import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { Tiny } from '../support/tiny';
import { Contradictions } from '../../src/autoplay/contradictions';

// The world's contradictions found from its facts and creatures alone (trust, the owner, 13 December): a world as play
// leaves it holds none; each family planted is found, by its kind (the census: scripts/census/contradictions.ts).
const world = `
  Place yard "the yard" is room at 0, 0.
  Place lane "the lane" is room at 1, 0.
  Passage arch "the arch" is path between lane and yard.
  Company party "You" of 1 at lane.
  Person pip "Pip" at yard { Peaceable. }
  Goal false.`;
type Writable = { world: { apply(c: unknown[]): unknown }; commit(w: unknown): void };
const planted = (t: Tiny, changes: { kind: 'assert' | 'retract'; call: ReturnType<typeof ModuleWriter.call> }[]) => {
  const c = t.campaign as unknown as Writable;
  c.commit(c.world.apply(changes));
};
describe('the contradictions of a world', () => {
  it('are none in a world as play leaves it, and each planted is found by its kind', async () => {
    const t = await Tiny.start(world, { horizon: ['inhabitants'] });
    expect(Contradictions.of(t.campaign)).toEqual([]);
    planted(t, [{ kind: 'assert', call: ModuleWriter.call('dead', 't__pip') }]);
    expect(Contradictions.of(t.campaign).map(x => x.kind)).toEqual(['dead-alive']);
    planted(t, [{ kind: 'retract', call: ModuleWriter.call('dead', 't__pip') },
      { kind: 'assert', call: ModuleWriter.call('travelsWith', 't__pip', 'party') }]);
    expect(Contradictions.of(t.campaign).map(x => x.kind)).toEqual(['travels-apart']);
  });
});
