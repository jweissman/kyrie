import { describe, expect, it } from 'bun:test';
import { Journey } from '../src/session/journey';
import steps from './fixtures/tallow/journey.json';

const campaign = 'data/campaigns/tallow.campaign.json';

describe("Tallow Deep: Nib's stopped bell", () => {
  it('turns the collar into a one-use ecological lure and lets Nib answer with the hidden chimney road', async () => {
    const journey = await Journey.start(campaign, 'tallow-cat-bell');
    await journey.play(...steps.lore, ...steps.hall_shop, ...steps.rising.slice(0, 12));
    expect(journey.at('party')).toBe('tallow__spider_gallery');
    await journey.play("a cat's collar with a stopped bell: Take", "Ring Nib's stopped cat-bell once in the web");
    expect(journey.holds('collarRung', 'party')).toBe(true);
    expect(journey.holds('holding', 'party', 'bell')).toBe(false);
    expect(journey.at('spiders')).toBe('tallow__bat_chimney');
    expect(journey.takes('To the Upper Conduit')).toBe(true);
    await journey.play('To the Aenean service walk', 'To the Settling Cistern', 'To the Rising Gallery',
      'To the mouth of the Rising', 'To the bank below the Rising', 'To Swallet green',
      'To the Brasiers\' garden', 'To the Day-Level portal');
    await journey.play('Tell Nib what the cat\'s bell called out of the webs');
    expect(journey.holds('nibHeardBell', 'party')).toBe(true);
    expect(journey.holds('knows', 'party', 'stope_known')).toBe(true);
    expect(journey.page).toMatch(/wrong little noise/);
  }, 180000);
});
