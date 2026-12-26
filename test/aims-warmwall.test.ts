import { describe, expect, it } from 'bun:test';
import { AdventureLed } from './support/adventure-led';

// The Warm Wall, from the drove road by the page alone: the failing spring shown to both its keepers, the duet and the
// word that turn the two wheels, the man on the step brought in, what he knows told, the wall opened, and Maud Veale,
// who gives a cot on whichever side of it the company likes.
describe('the aims of the Warm Wall', () => {
  it('carry a company from the cold spring to a door in the wall, and to Maud after it', async () => {
    const led = await (await AdventureLed.start('warmwall')).until('maud_draught');
    expect(led.aims).toEqual(['wall_spring', 'wall_maud', 'wall_nesta', 'wall_duet', 'wall_song', 'wall_wheels', 'wall_word',
      'wall_why', 'wall_green', 'wall_pear', 'wall_step', 'wall_bar', 'wall_osric', 'wall_tell', 'wall_bed', 'wall_maul',
      'wall_arch', 'wall_told']);
    expect(led.did).toContain('maud_draught');
    expect(led.reached).toEqual(['door_in_the_wall']);
    expect(led.aimless).toBeLessThanOrEqual(1);
  }, 60000);
});
