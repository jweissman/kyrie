import { expect, it, spyOn } from 'bun:test';
import { Narrator } from '../../src/presentation/narrator';
import { Tiny } from '../support/tiny';

// A tiny world's page is drawn when it is read, as it stood then, and not where another takes its place (OR-14217).
it('draws a page once it is read, and before the next command, and none that another takes the place of', async () => {
  const shown = spyOn(Narrator, 'shown');
  try {
    const t = await Tiny.start(`Place yard "the yard" is room. Place lane "the lane" is room.
      Passage gate "the gate" is passage between yard and lane. Thing jar "the jar" at lane { State whole "A jar.". }
      Company party "You" of 1 at yard. Relation found(entity).
      Objective aim when not found(jar) toward jar "Find the jar.". Goal false.`, { horizon: ['probing'] });
    const drawn = async (act: () => unknown) => { shown.mockClear(); await act(); return shown.mock.calls.length; };
    expect(await drawn(() => t.follow('aim'))).toBe(0);
    expect(await drawn(() => t.glance && t.screen && t.leaf)).toBe(1);
    expect(t.screen.place?.name).toBe('the yard');
    expect(await drawn(() => t.perform('go(t__gate,t__lane)'))).toBe(0);
    expect(await drawn(() => t.perform('go(t__gate,t__yard)'))).toBe(1);
    // Whoever takes the game in hand finds the page drawn as it stood; of a walk, the last page alone is.
    expect(await drawn(() => t.campaign)).toBe(1);
    const walk = ['lane', 'yard', 'lane'].map(to => `go(t__gate,t__${to})`);
    expect(await drawn(async () => (await t.through(...walk)).leaf)).toBe(1);
    expect(t.screen.place?.name).toBe('the lane');
  } finally { shown.mockRestore(); }
});
