import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// The compass stands on the rail only where a way on is open (OR-10025; the careful reader's second run, P44): in the
// oubliette's pit, lit, the grate bolted above, "The compass" was pressed and nothing changed, its Go opening on no way
// to take. Every way shut, there is no compass; a way opened, there is.
const pit = `
  Place pit "the pit" is room at 0, 0 underground 1 down.
  Place cellar "the cellar" is room at 1, 0 underground 1 down.
  Passage grate "the grate" is door between pit and cellar.
  Company party "You" of 1 at pit.
  Thing bolt "the bolt" on grate {
    State shut blocking "The grate is bolted from above.".
    State drawn "The bolt is drawn back.".
    Change draw "Draw the bolt" from shut to drawn.
  }
  Goal false.`;
describe('the compass', () => {
  it('stands where a way on is open, and not where every way is shut', async () => {
    const t = await Tiny.start(pit, { horizon: ['probing'], party: [{ name: 'Gytha', raceId: 'human', classId: 'ranger' }] });
    expect(t.screen.exits.every(e => e.blocked)).toBe(true);
    expect(t.glance.rail?.tools).toEqual(['book']);
    await t.play('Draw the bolt');
    expect(t.glance.rail?.tools).toEqual(['compass', 'book']);
  });
});
