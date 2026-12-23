import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// `Device <kind>` on a Person means what it says (OR-4910): before, it parsed, checked and was written back, and the
// person was made exactly as `Species <kind>` made them, so `Device wolf` was a wolf and `Species turret` a turret.
// Now it is a claim the catalog checks: a device is one it keeps (data/catalog/devices.json), and a creature is never
// written as one.
const hall = (body: string) => `Place hall "the hall" is room at 0, 0. Company party "You" of 1 at hall.
  Person engine "the engine" at hall { Role "an engine of the makers". ${body} Level 2. }`;
const start = (body: string) => Tiny.start(hall(body), { horizon: ['conflict'] });
describe('a device claimed by its author', () => {
  it('is set where it stands when the catalog keeps it', async () => {
    const t = await start('Device turret.');
    expect(t.session.campaign.state.creatures.find(c => c.id.endsWith('engine_person'))?.raceId).toBe('turret');
  });
  it('is refused when the catalog keeps no such device, and a device written as a creature is refused', async () => {
    await expect(start('Device wolf.')).rejects.toThrow('Device wolf, but the catalog keeps no such device');
    await expect(start('Species turret.')).rejects.toThrow('a turret is a device, not a creature');
  });
});
