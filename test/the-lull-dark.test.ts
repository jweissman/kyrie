import { describe, expect, it } from 'bun:test';
import { AdventureLed } from './support/adventure-led';

// Whoever is still in the Lull at midnight is shut in for six days, and every aim of the story waits for its morning:
// a led life stayed for supper on Linger green, and went from room to room of sleepers with nothing to do (OR-12488).
describe('The Lull: a company its dark has caught', () => {
  it('is led to who is rowing on the tarn, told both ways out of it, and led out by the Gap', async () => {
    const led = await AdventureLed.start('the-lull');
    await led.choose('Sixways street$', 'To the Fold-stone$', 'Sit down by the Fold-stone', 'To the Tump\'s shoulder',
      'To Linger green', '=23:30', 'Wait › An hour');
    await led.until('hail_hob', 20);
    expect(led.aims).toEqual(['obj_in_the_dark']);
    // By the weir, never by the Mill, which he has just warned them from; and then, out, to wait for the next.
    await led.until('obj_wait_for_lull', 30);
    expect(led.aims).toEqual(['obj_in_the_dark', 'obj_out_of_dark', 'obj_into_gap', 'obj_through_gap', 'obj_wait_for_lull']);
    expect(led.told('beside a spring, into an ordinary night')).toBe(true);
    expect(led.told('The Mill\'s ground floor')).toBe(false);
    // The page before a light is lit, and the page that offers the aim.
    expect(led.aimless).toBeLessThanOrEqual(2);
  }, 300000);
});
