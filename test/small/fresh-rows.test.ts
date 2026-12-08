import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { QuantityFresh } from '../../scripts/quantity/fresh-rows';

// The world gate's careful player reads the page's spent rows (the owner's ruling of 1 December: what has been done
// here with nothing new to give is grey and never one of the four; Spent): it does not walk again into a room it has
// left twice with nothing done there, nor try again what it tried, as s4's company had spent its fifth trip's steps
// going back through the haulage's emptied rooms. On a fragment: two rooms with nothing in them.
const world = `
  Place hall "the hall" is room at 0, 0.
  Place side "the side room" is room at 1, 0.
  Passage arch "the arch" is passage between hall and side.
  Company party "You" of 1 at hall.
  Goal false.`;
const party = [{ name: 'Wenna', raceId: 'human' as const, classId: 'warrior' as const }];
describe('the careful player\'s spent rows', () => {
  it('leaves out a way to a room left twice with nothing done there', async () => {
    const t = await Tiny.start(world, { party, horizon: ['probing'] });
    const rows = () => t.journey.choices().map(c => c.command);
    expect(QuantityFresh.ids(t, rows())).toContain('go(t__arch,t__side)');
    for (let i = 0; i < 2; i++) { await t.perform('go(t__arch,t__side)'); await t.perform('go(t__arch,t__hall)'); }
    const spent = QuantityFresh.spent(t);
    expect(spent.has('go(t__arch,t__side)')).toBe(true);
    expect(QuantityFresh.ids(t, rows())).not.toContain('go(t__arch,t__side)');
    expect(QuantityFresh.without(['a', 'b'], new Set(['b']))).toEqual(['a']);
  });
});
