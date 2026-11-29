import { describe, expect, it } from 'bun:test';
import { Tiny } from '../../support/tiny';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Character › A ward raised before going on (OR-2662).
// A seer of seven hit points had Inertial Armour (a field of the will as good as a mail coat, for an hour) offered from
// the start, and the page never led it: she walked down into the barrow's halls bare, and died at the stair foot. Now,
// where the way on goes down into a level not yet seen, or into a danger the company reckons, and one of the company
// can raise a lasting ward on the one who plays who bears none, the page leads it first; raised, the way on is led.
// Any calling's ward (FieldUse.safe, and harder to hit), never a mystic's alone; a calling with none is led on as ever.
const world = `
  Place top "the back-stone" is room at 0, 0 underground 1 down.
  Place foot "the foot of the stair" is room at 1, 0 underground 2 down.
  Passage stair "the stair" is stair between top and foot.
  Company party "You" of 1 at top.
  Goal false.`;
const as = (classId: 'mystic' | 'warrior', traits: string[] = []) => [{ name: 'Aud', raceId: 'human' as const, classId,
  traits }];
const labels = (t: Tiny) => { t.look(); return t.glance.acts.map(a => a.label); };

describe('Character › A ward raised before going on', () => {
  it('leads a seer\'s ward before the way down into a level not seen, and the way once it is raised', async () => {
    const t = await Tiny.start(world, { party: as('mystic', ['seer']), horizon: ['care'] });
    expect(labels(t)[0]).toBe('Aud: raise Inertial Armour');
    expect(t.glance.acts[0]!.command).toBe('field_spell(t__member_party_1,inertial_armor,t__member_party_1)');
    await t.perform(t.glance.acts[0]!.command!);
    // Warded, nothing more is raised: the way down is led.
    expect(labels(t).some(l => /raise/.test(l))).toBe(false);
    expect(t.glance.acts.some(a => a.command?.startsWith('go(t__stair,'))).toBe(true);
  });
  it('leads no ward where nothing new lies on the way, nor for a calling without one', async () => {
    const up = await Tiny.start(world.replace('of 1 at top', 'of 1 at foot'), { party: as('mystic', ['seer']),
      horizon: ['care'] });
    expect(labels(up).some(l => /raise/.test(l))).toBe(false);
    const warrior = await Tiny.start(world, { party: as('warrior'), horizon: ['care'] });
    expect(labels(warrior).some(l => /raise/.test(l))).toBe(false);
    expect(warrior.glance.acts.some(a => a.command?.startsWith('go(t__stair,'))).toBe(true);
  });
});
