import { describe, expect, it } from 'bun:test';
import { Hessel } from '../support/hessel';

// Mrs Cherrett's chair runs once she is up, from eight, and she is in the Abbey Yard to be asked after it (OR-1347):
// a company come up from Lim Bridge at seven on the second morning had seen the chair run (daytime() is seven to nine
// at night) and been left with nobody to ask, her bed rule taking her home at once (before eight she is in bed).
describe("Mrs Cherrett's runaway chair", () => {
  it('runs at eight, not at seven, and leaves her in the Abbey Yard to be asked after it', async () => {
    const g = await Hessel.start(), j = g.j;
    const hour = () => j.campaign.world.number({ kind: 'call', name: 'hour', args: ['clock'] });
    await j.play('Wait until dark', 'Make camp for the night');
    await j.play('foot of Lim Bridge', 'Quay Lane', 'Stall Street', 'Abbey Yard');
    expect(hour()).toBe(7);
    expect(j.page).not.toMatch(/comes a bath-chair/);
    expect(g.holds('chairRan', 'cherrett')).toBe(false);
    await j.play('Wait an hour');
    expect([hour(), g.holds('chairRan', 'cherrett')]).toEqual([8, true]);
    expect(j.page).toMatch(/comes a bath-chair/);
    await j.play('Seize the side', 'Wait a while');
    expect(g.at('cherrett')).toBe('abbey_yard');
    expect(j.offers('Ask the old woman')).toBe(true);
  }, 30000);
});
