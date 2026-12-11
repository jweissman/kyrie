import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// A figment, by the senses it fools (OR-8585; data/rules/figments.kyr): tried by a way whose sense it does not fool
// (probing's looking, listening, prodding, pushing), it is seen through and stays so, and what it hid opens; tried by a
// sense it fools, it is just as it seems. The SRD's illusions are this ladder: ghost sound fools hearing, silent image
// sight, minor image both, major image every sense.
const kyr = (fools: string) => `
  Place hall "the hall" is room at 0, 0.
  Place beyond "the room beyond" is room at 1, 0.
  Company party "You" of 1 at hall.
  Entity wall: fact "a wall of dressed stone".
  Initially Assert at(wall, hall). ${fools}
  Passage through "through the wall" is door between hall and beyond opening when seenThrough(wall).
  Goal false.`;
const start = (fools: string[]) => Tiny.start(kyr(fools.map(f => `Initially Assert fools(wall, ${f}).`).join(' ')),
  { horizon: ['figments'] });
type T = Awaited<ReturnType<typeof start>>;
const offered = (t: T) => t.journey.choices().map(c => c.command).filter(c => !/^wait/.test(c));
describe('a figment, by the senses it fools', () => {
  it('is just as it seems to a sense it fools, and seen through by one it does not, the way it hid opened', async () => {
    const t = await start(['sight']);
    await t.perform('look_closely(t__wall)');
    expect(offered(t)).not.toContain('go(t__through,t__beyond)');
    await t.perform('listen(t__wall)');
    expect(t.journey.holds('seenThrough', 'wall')).toBe(true);
    expect(offered(t)).toEqual(['go(t__through,t__beyond)']);
  });
  it('fooling sight and hearing, gives way to touch alone', async () => {
    const t = await start(['sight', 'hearing']);
    await t.perform('listen(t__wall)');
    expect(t.journey.holds('seenThrough', 'wall')).toBe(false);
    await t.perform('prod(t__wall)');
    expect(t.journey.holds('seenThrough', 'wall')).toBe(true);
  });
  it('fooling every sense, is not seen through by trying it', async () => {
    const t = await start(['sight', 'hearing', 'feeling']);
    for (const way of ['look_closely', 'listen', 'prod', 'push']) { await t.perform(`${way}(t__wall)`); }
    expect([t.journey.holds('seenThrough', 'wall'), offered(t)]).toEqual([false, []]);
  });
});
