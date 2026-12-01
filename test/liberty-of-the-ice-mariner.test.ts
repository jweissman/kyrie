import { describe, expect, it } from 'bun:test';
import { Pellam } from './support/pellam';

// The rest of these tests moved into the adventure's own specs (data/adventures/<id>/specs). Those left here are what
// the spec dialect cannot yet say: 2 the world set by fiat, or a loop (OR-5762).

// Jennet Fosdyke, a mariner's wife at the head of Hay Stairs: she waits
// for a husband in the Tolleth packet, asks the company to carry a letter (a map-kind item, as Mother Jago's is) toward
// Captain Bascom, and reacts to a company that carries something from the rock the packet calls at.
describe('The Liberty of the Ice: the mariner\'s wife', () => {

  it('says nothing of the rock to a company that has not been where the packet calls, and reads it from one that has', async () => {
    const g = await Pellam.start();
    await g.play('go:hay_stairs');
    expect(g.j.offers('Tell Jennet Fosdyke you have been to the rock')).toBe(false);
    g.j.give('pharos_rubbing');
    expect(g.j.offers('Tell Jennet Fosdyke you have been to the rock')).toBe(true);
    await g.play('Tell Jennet Fosdyke you have been to the rock');
    expect(g.page).toMatch(/Skerrow/);
    expect(g.holds('fosdykeEased', 'fosdyke')).toBe(true);
    await g.play('=+1');
    expect(g.page).toMatch(/Someone has written, with a finger in the snow/);
  }, 240000);

  it('hears a world event of the lens fitted to a ship, if the company has not already told her', async () => {
    const g = await Pellam.start();
    await g.play('go:hay_stairs');
    g.j.assert('befell', 'remainder_steadied');
    await g.play('=+1');
    expect(g.page).toMatch(/a lens went from a rock to a ship/);
  }, 240000);
});
