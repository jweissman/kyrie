import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { ScreenModel } from '../../src/ui/screen-model';
import { Companions } from '../../src/presentation/companions';

const start: typeof Tiny.start = (kyr, options = {}) => Tiny.start(kyr, { horizon: [], ...options });

// The company is the one who plays and at most three companions (the owner's ruling, 5 December). Full, a fourth
// offer is drawn and says so, is not offered as a command, and no one already in the company is dropped.
const names = ['cyril', 'dara', 'emer', 'fenn'];
const inn = `
  Place taproom "the taproom" is room at 0, 0.
  Company party "You" of 1 at taproom.
  ${names.map(n => `Person ${n} "${n[0]!.toUpperCase()}${n.slice(1)}" at taproom { Role "a sword for hire". Ancestry human. Calling warrior. Peaceable. Pronouns she. }
  Initially Assert willing(${n}, party). Initially Set hire(${n}) to 0.`).join('\n  ')}`;
const recruit = (s: ReturnType<typeof ScreenModel.build>, who: string) =>
  s.people.flatMap(p => p.acts).find(a => a.does === 'recruit' && a.label.includes(who));
describe('a company of four', () => {
  it('takes three companions, then says it is full and takes no fourth', async () => {
    const t = await start(inn);
    for (const who of ['Cyril', 'Dara', 'Emer']) {
      const act = recruit(ScreenModel.build(t.campaign), who);
      expect(act?.command).toBeDefined();
      await t.perform(act!.command!);
    }
    expect(t.campaign.fighters).toHaveLength(4);
    const fourth = recruit(ScreenModel.build(t.campaign), 'Fenn');
    expect(fourth?.command).toBeUndefined();
    expect(fourth?.disabled).toMatch(/company is full/);
    expect(t.campaign.offered().some(a => a.schema === 'recruit')).toBe(false);
    expect(t.campaign.fighters).toHaveLength(4);
    // Nor is she held up as one who might join, or as help for an aim: the gold had led to and fro to such a one
    // (OR-10900).
    expect(Companions.possible(t.campaign).size).toBe(0);
    expect(t.glance.acts.filter(a => a.why === 'companion' || a.why === 'help')).toEqual([]);
    // One told to stay behind makes room, and the fourth can be asked again.
    const stay = t.campaign.offered().find(a => a.schema === 'hold_here');
    expect(stay).toBeDefined();
    await t.perform(stay!.id);
    expect(Companions.possible(t.campaign).size).toBeGreaterThan(0);
    expect(recruit(ScreenModel.build(t.campaign), 'Fenn')?.command).toBeDefined();
  });
});
