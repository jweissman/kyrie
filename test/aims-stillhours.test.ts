import { describe, expect, it } from 'bun:test';
import { AdventureLed } from './support/adventure-led';

// The Still Hours, from the forest road by the page alone: one aim at a time from Edda's hire at the first door, through
// the night's watches and Haber's pay at dawn, to the mere, where Edda, who hired the company, offers it her step.
describe('the aims of the Still Hours', () => {
  it('carry a company from the road through the night, and to Edda in the morning', async () => {
    const led = await (await AdventureLed.start('stillhours')).until('edda_shore');
    expect(led.aims.slice(0, 13)).toEqual(['door_hire', 'door_last', 'door_orrin', 'door_truth', 'door_crowns', 'door_alive',
      'door_answer', 'door_breath', 'door_oven', 'door_sorel', 'door_pipet', 'door_nine', 'door_first']);
    expect(led.aims.slice(-5)).toEqual(['door_heart', 'door_watch', 'door_pay', 'door_mere', 'door_step']);
    expect(led.did).toEqual(expect.arrayContaining(['edda_go', 'haber_fund', 'edda_shore']));
    expect(led.aimless).toBeLessThanOrEqual(1);
  }, 60000);
});
