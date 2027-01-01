import { describe, expect, it } from 'bun:test';
import { MillAlone } from './support/mill-alone';
import { MillWalk } from './support/mill-walk';

// One of the company parted with in the mill is told by the mill's walk (test/mill-dead-ends) as left behind, and not
// by which of its rooms he was left in, which nothing in the mill reads. By each room, the walk had over 22,000 states
// where there had been 5,753 (31 December, as parting became an act apart from bidding somebody wait: OR-14251). What
// is told apart is counted here, and not how long it takes.
const aled = 'oubliette__miller';
const leads = ['To the wheel cellar', 'Up to the grinding floor', 'To the sack loft'];
describe('one of the company parted with in the mill', () => {
  it('is left behind, whichever room it is, and along again for the asking', async () => {
    const t = await MillAlone.freed();
    const told = () => MillWalk.key(t.campaign).split(', ').find(part => part.startsWith('Aled'));
    const rooms: string[] = [], said: (string | undefined)[] = [];
    for (const way of leads) {
      await t.play(way);
      const room = t.where()!;
      expect(told()).toBe('Aled along');
      await t.perform(`part_with(party,${aled})`);
      rooms.push(t.where(aled)!); said.push(told());
      await t.perform(`recruit(party,${aled},${room})`);
    }
    expect(told()).toBe('Aled along');
    expect(rooms).toEqual(['cellar', 'stones', 'loft'].map(r => `oubliette__${r}`));
    expect(said).toEqual(rooms.map(() => 'Aled left behind'));
  }, 20_000);
});
