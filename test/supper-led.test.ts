import { describe, expect, it } from 'bun:test';
import { Pursuit } from '../src/session/pursuit';
import { AdventureLed } from './support/adventure-led';

// The supper at the Bell and Barrow, as a country holds it, by the page alone (OR-11332): from the square to the pot
// carried out, its barley bought and Dame Meggy's larder asked for. Its aim had led nothing past the kitchen, and said
// that what it waits on was still to be found, with the barley and the trout in the company's hands.
const makings = ['buy_item', 'meggy_larder', 'add_barley', 'add_trout', 'add_nettle', 'add_whitesalt', 'cook'];
describe('the supper the reeve\'s party is owed', () => {
  it('is bought, made, cooked and carried out, by the gold alone', async () => {
    const led = await AdventureLed.start('leaving');
    Pursuit.follow(led.journey.campaign, 'pleaving__ob_supper');
    await led.until('carry_out', 40);
    expect(led.did.filter(act => makings.includes(act)).toSorted()).toEqual(makings.toSorted());
    expect([led.did.at(-1), led.aims]).toEqual(['carry_out', ['ob_supper']]);
    expect(led.journey.holds('served', 'party')).toBe(true);
  }, 60000);
});
