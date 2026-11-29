import { describe, expect, it } from 'bun:test';
import { Journey } from '../src/session/journey';
import steps from './fixtures/sallowfield/journey.json';

const campaign = 'data/campaigns/sallowfield.campaign.json';

describe("Three Nights at Sallowfield: Kit's sash", () => {
  it('turns a kindly treated scout into the village runner instead of a truth or a lie', async () => {
    const journey = await Journey.start(campaign, 'sallowfield-runner');
    journey.roll('pass');
    await journey.play(...steps.muster, ...steps.toTheFord,
      'To the ford meadow', 'To the reed marsh', '=day 2 17:40',
      'Take the boy in the reeds before he sees you', 'To the ford meadow', 'To Sallowfield green',
      'Into the Ploughshare', 'Ask the boy what he was doing in the reeds',
      'Tell the boy he will be fed and sent home when it is over');
    const drill = journey.measure('drillBonus', 'party');
    await journey.play('Give Kit Lowes the red sash and ask him to run orders for Sallowfield');
    expect(journey.holds('lowesRunner', 'party')).toBe(true);
    expect(journey.holds('lowesCarries', 'party')).toBe(false);
    expect(journey.at('lowes')).toBe('sallowfield__green');
    expect(journey.measure('drillBonus', 'party')).toBe(drill + 1);
    expect(journey.matches('Send the boy back to Wyre')).toHaveLength(0);
    expect(journey.page).toMatch(/Not a boy in a cellar/);
  }, 180000);
});
