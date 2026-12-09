import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import type { Act } from '../../src/presentation/screen-types';

// What a herb is for is said where it is offered, as in the pack (OR-6188, split from FH-14): willow bark sold by the
// herb-wife and gathered from the willows had said nothing of the fever it breaks.
const bank = `
  Place vale "the vale" is settlement.
  Place bank "the river bank" is room within vale at 0, 0 outdoors.
  Company party "You" of 1 at bank.
  Thing willows "the willows" at bank is scenery { State leaning "Willows lean out over the water.". }
  Initially Assert grows(willows).
  Item bark "some willow bark" is willow_bark in willows.
  Initially Assert crop(bark, willows).
  Person mabel "Mabel" at bank { Role "a herb-wife". Ancestry human. Peaceable. Pronouns she.
    Sells willow_bark for 2 coin from 2. }
  Goal false.`;
const all = (acts: Act[]): Act[] => acts.flatMap(a => [a, ...all(a.children ?? [])]);
const fever = 'Steeped, it breaks a fever; chewed, it eases a hurt a little.';

describe('a herb', () => {
  it('says what it is for where it is sold, gathered and carried', async () => {
    const t = await Tiny.start(bank, { horizon: ['growing', 'services'],
      party: [{ name: 'Wenna', raceId: 'human', classId: 'ranger' }] });
    t.journey.coin(20); t.look();
    const sold = all(t.screen.people.flatMap(p => p.acts)).find(a => /willow bark — 2 coin/.test(a.label));
    expect(sold?.about).toContain(fever);
    const gathered = all(t.screen.things.flatMap(x => x.acts)).find(a => /^Gather some willow bark/.test(a.label));
    expect(gathered?.about).toContain(fever);
    await t.play('Gather some willow bark');
    const carried = t.screen.items.find(i => i.kind === 'willow_bark');
    expect(carried?.description).toContain(fever);
    expect(carried?.kept).toBe('for one who is hurt · none of you is now');
  });
});
