import { describe, expect, it } from 'bun:test';
import { City, Q } from './support/quittance';
import type { Journey } from '../src/session/journey';

// The Penny Mutual (pm_) of the Bare Wards: a fund gone, a treasurer forgiven and bought, a notice with a stamp on it.
// Every distinct resolution, and the ways it fails, played by the labels a player sees.
const gap = ['^To the foot of the outer wall', 'Pay the gap boys', '^To Salt Lane'];
const hall = ['^Into the Penny Mutual', 'Talk to Keturah', 'what became of the treasurer', 'Take your leave'];
const has = (j: Journey, rel: string, ...a: string[]) => City.has(j, rel, 'party', ...a);
const gold = City.gold;

describe('The Penny Mutual', () => {

  it('lends the fund against a fire kept for the Night: a company the Gap vouched for is not asked twice', async () => {
    const j = await City.start();
    await j.play(...gap, ...hall.slice(0, 3));
    const purse = gold(j);
    await j.play('Offer the Mutual fourteen coin');
    expect(gold(j)).toBe(purse - 14);
    expect(has(j, 'pm_fund_home')).toBe(true);
    expect(has(j, 'pm_loan')).toBe(true);
    expect(has(j, 'pm_proud')).toBe(true);
    expect(City.knows(j, 'd_appointed_notice')).toBe(false);            // the coin bought the fund, not the truth
    await j.play('Ask the Mutual to keep');
    expect(j.holds(Q('keeper'), Q('wards'))).toBe(true);
    expect(City.regard(j, 'wardsfolk')).toBe(3);
  }, 120000);

  it('the market is empty by day, and says what it thinks of the Offices by night', async () => {
    const j = await City.start();
    await j.play(...gap, '^To the Night Market');
    expect(j.offers('Talk to Mother Gammidge')).toBe(false);
    expect(j.offers('Talk to Old Ferrule')).toBe(false);
    await j.play('=17:00');
    expect(j.offers('Talk to Mother Gammidge')).toBe(true);
    await j.play('Talk to Old Ferrule', 'where the marks come from', 'Gas Company', 'Talk to Hannah Pennifold', 'where she gets the hats');
    expect(City.pages(j).toLowerCase()).toContain('about one time in three');
    await j.play('which captains');
    expect(City.page(j)).toContain('Captain Dree');
  }, 120000);

  it('the deputy can be bought or leaned on; each names the garret, one at a cost', async () => {
    const lane = [...gap, ...hall.slice(0, 3), '^Out to Salt Lane'];
    const bought = await City.start();
    await bought.play(...lane);
    const purse = City.gold(bought);
    await bought.play('Press five coin on Mr Larkworth');
    expect(City.knows(bought, 'pm_garret_known')).toBe(true);
    expect(City.gold(bought)).toBe(purse - 5);
    const leaned = await City.start();
    await leaned.play(...lane, 'Take Mr Larkworth aside');
    // A hand on his collar either names the garret or sends him running to Mr Skelter; never neither.
    expect(City.knows(leaned, 'pm_garret_known') !== leaned.holds(Q('pm_deputy_warned'), 'party')).toBe(true);
  }, 120000);

  it('leaning on the deputy: named garret on one die, Mr Skelter told on the other', async () => {
    const lane = [...gap, ...hall.slice(0, 3), '^Out to Salt Lane'];
    const named = await City.start('quittance');
    await named.play(...lane, 'Take Mr Larkworth aside');
    expect(City.knows(named, 'pm_garret_known')).toBe(true);
    expect(named.holds(Q('pm_deputy_warned'), 'party')).toBe(false);
    const warned = await City.start('a');
    await warned.play(...lane, 'Take Mr Larkworth aside');
    expect(City.knows(warned, 'pm_garret_known')).toBe(false);
    expect(warned.holds(Q('pm_deputy_warned'), 'party')).toBe(true);
    expect(warned.offers('Press five coin')).toBe(true);                  // the other door is still open
  }, 120000);
});

describe('The Penny Mutual, continued', () => {
  // ── The treasurer, by force, by stealth, or not at all ────────────────────────────────────────────────
  const garret = [...gap, ...hall.slice(0, 3), '^Out to Salt Lane', 'Press five coin', '^To the garret'];

  it('a thief who is heard on the stair loses her: she is gone, and the fund with her', async () => {
    const j = await City.start('quittance');
    await j.play(...garret, 'While she is out on the stair');
    expect(has(j, 'pm_gone')).toBe(true);
    expect(j.at(Q('pm_ouseley'))).not.toBe(Q('pm_garret'));
    expect(City.knows(j, 'd_appointed_notice')).toBe(false);
    await j.play('^To Salt Lane', '^Into the Penny Mutual');
    expect(j.offers('Put fourteen coin into the empty box')).toBe(true);  // the only way left to put it right
    await j.play('Put fourteen coin into the empty box');
    expect(has(j, 'pm_fund_home')).toBe(true);
  }, 120000);

  it('she takes the night boat on the second evening if nobody has found her', async () => {
    const j = await City.start();
    await j.play(...gap, ...hall.slice(0, 3), '^Out to Salt Lane', 'Press five coin');
    await j.play('=215');
    expect(j.at(Q('pm_ouseley'))).toBe(Q('pm_garret'));
    await j.play('=217');
    expect(j.at(Q('pm_ouseley'))).not.toBe(Q('pm_garret'));
    expect(has(j, 'pm_gone')).toBe(true);
  }, 120000);

});
