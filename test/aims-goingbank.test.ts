import { describe, expect, it } from 'bun:test';
import { AdventureLed } from './support/adventure-led';

// The Going Bank, from the road up to Tarrow Lip by the page alone, but for the one answer the page leaves to the
// player: what is wrong with the bridge, the pins kept out, Ketter told and sent across, its hand-line laid, the
// wedding, the near side by first light, and Sabra Yarrow, who says where Ketter will sleep and gives rope.
describe('the aims of the Going Bank', () => {
  it('carry a company from the short bridge to the morning it parts, and to Sabra after it', async () => {
    const led = await (await AdventureLed.start('goingbank')).until('osbel_choice');
    await (await led.choose('Say Ketter should cross')).until('sabra_crossed');
    expect(led.aims).toEqual(['bank_boards', 'bank_wall', 'bank_sabra', 'bank_pins', 'bank_fetch', 'bank_lamp', 'bank_reeve',
      'bank_where', 'bank_sea', 'bank_line', 'bank_dusk', 'bank_wed', 'bank_dawn', 'bank_told']);
    expect(led.did).toContain('sabra_crossed');
    expect(led.reached).toEqual(['across_gap']);
    expect(led.aimless).toBeLessThanOrEqual(1);
  }, 60000);
});
