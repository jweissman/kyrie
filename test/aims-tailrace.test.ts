import { describe, expect, it } from 'bun:test';
import { AdventureLed } from './support/adventure-led';

// The Calf in the Tail-Race, from the loch road by the page alone: no page without an aim but the first, the tide met
// on the third night, and the miller, who asked to be told how it went, told.
describe('the aims of the Calf in the Tail-Race', () => {
  it('carry a company from the road to the tide, and to the miller after it', async () => {
    const led = await (await AdventureLed.start('tailrace')).until('agnel_told');
    expect(led.did).toContain('agnel_told');
    expect(led.reached).toEqual(['lit_water']);
    expect(led.aimless).toBeLessThanOrEqual(1);
    expect(led.aims.slice(0, 5)).toEqual(['calf_see', 'calf_ask', 'calf_hay', 'calf_cocks', 'calf_mallet']);
    expect(led.aims.at(-1)).toBe('calf_told');
    expect(led.journey.offers("Take two flasks of Agnel's lamp-oil")).toBe(true);
  }, 60000);
});
