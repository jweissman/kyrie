import { describe, expect, it } from 'bun:test';
import { AdventureLed } from './support/adventure-led';

// The Rain-Gourd, from the headland by the page alone: the gourd taken up for Oyelle, filled behind the falls with
// Tobi, poured with her on the rain-stone, the rain watched, and Oyelle asked who carries it next year.
describe('the aims of the Rain-Gourd', () => {
  it('carry a company from the headland to the rain, and to Oyelle after it', async () => {
    const led = await (await AdventureLed.start('raingourd')).until('oyelle_hers');
    expect(led.aims).toEqual(['gourd_ask', 'gourd_take', 'gourd_see', 'gourd_tobi', 'gourd_fill', 'gourd_down', 'gourd_pour',
      'gourd_wait', 'gourd_rain', 'gourd_told']);
    expect(led.did).toEqual(expect.arrayContaining(['fill_ledge', 'pour_with', 'oyelle_hers']));
    expect(led.reached).toEqual(['her_rain']);
    expect(led.aimless).toBeLessThanOrEqual(1);
  }, 60000);
});
