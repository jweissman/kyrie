import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { ModuleWriter } from 'kyr-lang';
import { Itineraries } from '../../src/presentation/itinerary';
import type { Campaign } from '../../src/campaign/campaign';
import { Played } from '../support/played';

// A walk about the town is said to take what it takes: the town's walks had counted every step as ten minutes, and
// said twenty to the quarry pit by the green, a minute and five off (round 7: "everything is 20 minutes"; the
// register's NM-09). A town of five rooms along its street, each way its own minutes (OR-7494: kahitude had drawn a
// whole country for it).
const town = `
  Place hythe "Hythe" is settlement.
  Place green "the green" is room within hythe at 0, 0 outdoors.
  Place lane "the lane" is room within hythe at 1, 0 outdoors.
  Place quay "the quay" is room within hythe at 2, 0 outdoors.
  Place mill "the mill" is room within hythe at 3, 1 outdoors.
  Place smithy "the smithy" is room within hythe at 5, 2 outdoors.
  Passage a "the green's edge" is path between green and lane.
  Passage b "the quay steps" is path between lane and quay.
  Passage c "the mill race" is path between quay and mill.
  Passage d "the smithy yard" is path between mill and smithy.
  Company party "You" of 1 at green.
  Initially Set travelMinutes(a) to 4. Initially Set travelMinutes(b) to 5. Initially Set travelMinutes(c) to 3.
  Initially Set travelMinutes(d) to 12.`;
// The minutes the game has spent, its whole watches and the minutes since the last.
const spent = (c: Campaign) => c.world.number(ModuleWriter.call('watch', 'clock')) * 10 + (c.readout.minutes ?? 0);
describe('a walk about the town', () => {
  it('is said to take the minutes it spends', async () => {
    const t = await Tiny.start(town, { horizon: [] }), c = t.campaign;
    // The town walked once, its rooms known, and back on the green.
    for (const [way, to] of [['a', 'lane'], ['b', 'quay'], ['c', 'mill'], ['d', 'smithy'], ['d', 'mill'], ['c', 'quay'],
      ['b', 'lane'], ['a', 'green']]) { await Played.leg(t.session, `go(t__${way},t__${to})`); }
    const around = Itineraries.around(c);
    expect(new Set(around.map(p => p.minutes)).size).toBeGreaterThan(2);
    const plan = around[0]!, before = spent(c);
    expect(plan.minutes).toBeLessThan(20);
    await Played.leg(t.session, `travel:${plan.id}`);
    expect(c.world.one('at', 'party')).toBe(plan.id);
    expect(spent(c) - before).toBe(plan.minutes);
  });
});
