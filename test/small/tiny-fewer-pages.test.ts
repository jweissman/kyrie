import { expect, it, spyOn } from 'bun:test';
import { Narrator } from '../../src/presentation/narrator';
import { Tiny } from '../support/tiny';

// A tiny world draws every page, and fewer where a spec asks (OR-14217): one for a start and the aim followed from it,
// none for a start it acts from at once (unread), and of a walk the last alone.
it('draws one page for a start with its aim, and one for a walk, where each act draws its own', async () => {
  const shown = spyOn(Narrator, 'shown');
  const drawn = async <T>(act: () => Promise<T>): Promise<[T, number]> => {
    shown.mockClear(); const came = await act(); return [came, shown.mock.calls.length];
  };
  try {
    const kyr = `Place yard "the yard" is room. Place lane "the lane" is room.
      Passage gate "the gate" is passage between yard and lane. Thing jar "the jar" at lane { State whole "A jar.". }
      Company party "You" of 1 at yard. Relation found(entity).
      Objective aim when not found(jar) toward jar "Find the jar.". Goal false.`;
    const [t, one] = await drawn(() => Tiny.start(kyr, { horizon: ['probing'], follow: 'aim' }));
    expect(one).toBe(1);
    expect((await drawn(() => Tiny.start(kyr, { horizon: ['probing'], unread: true })))[1]).toBe(0);
    const walk = ['lane', 'yard', 'lane'].map(to => `go(t__gate,t__${to})`);
    expect((await drawn(() => t.through(...walk)))[1]).toBe(1);
    expect(t.where()).toBe('t__lane');
    const [u, each] = await drawn(async () => (await Tiny.start(kyr, { horizon: ['probing'] })).follow('aim'));
    expect([each, (await drawn(async () => { for (const go of walk) { await u.perform(go); } }))[1]]).toEqual([2, 3]);
    // And what may be done there is the same either way; that the aim waits is not said again to one who was told.
    expect(t.glance.acts).toEqual(u.glance.acts);
  } finally { shown.mockRestore(); }
});
