import { describe, expect, it } from 'bun:test';
import { City, Q } from './support/quittance';
import type { Journey } from '../src/session/journey';

// The Penny Mutual (pm_) of the Bare Wards: a fund gone, a treasurer forgiven and bought, a notice with a stamp on it.
// Every distinct resolution, and the ways it fails, played by the labels a player sees.
const gap = ['^To the foot of the outer wall', 'Pay the gap boys', '^To Salt Lane'];
const hall = ['^Into the Penny Mutual', 'Talk to Keturah', 'what became of the treasurer', 'Take your leave'];
const trail = ['^Out to Salt Lane', 'Follow the cart-grease', '^To the garret over the oven-yard', 'Talk to Prudence', 'why she ran', 'Take your leave'];
const home = ['Tell Prudence Ouseley that the club', 'Hold the stamped notice', '^To Salt Lane', '^Into the Penny Mutual', 'Talk to Keturah',
  'Prudence Ouseley is at the door'];
const has = (j: Journey, rel: string, ...a: string[]) => City.has(j, rel, 'party', ...a);
const have = (j: Journey, rel: string, who: string) => j.holds(Q(rel), Q(who));
const dying = (j: Journey) => j.measure(Q('pm_dying'), Q('wardsfolk'));
const gold = City.gold;

describe('The Penny Mutual', () => {

  it('finds the treasurer by her trail, brings her home, and tells the club what she was paid to hide', async () => {
    const j = await City.start();
    await j.play(...gap, ...hall, ...trail);
    expect(City.knows(j, 'pm_garret_known')).toBe(true);
    expect(City.knows(j, 'pm_bribed')).toBe(true);
    expect(City.knows(j, 'd_appointed_notice')).toBe(false);          // heard of the notice, not yet seen the stamp
    await j.play(...home);
    expect(City.knows(j, 'd_appointed_notice')).toBe(true);
    expect(City.knows(j, 'd_candlewick_next')).toBe(true);
    expect(j.at(Q('pm_ouseley'))).toBe(Q('penny_hall'));
    const warn = j.taken.length;
    await j.play('Tell the club what she was paid');
    expect(has(j, 'pm_told_club')).toBe(true);
    expect(has(j, 'pm_fund_home')).toBe(true);
    expect(has(j, 'pm_resolved')).toBe(true);
    expect(j.holds(Q('pm_rent_strike'), Q('wardsfolk'))).toBe(true);
    expect(City.said(j, warn)).toContain('WE DO NOT ASK');
    await j.play('Tell Mrs Trendle that Candlewick');                   // trusted (the Gap, and the fund home): believed
    expect(has(j, 'pm_court_warned')).toBe(true);
    await j.play('Ask the Mutual to keep');
    expect(j.holds(Q('keeper'), Q('wards'))).toBe(true);
    await j.play('Take your leave', 'Talk to Prudence', 'whether she will say before the Five');
    expect(have(j, 'witness', 'pm_ouseley')).toBe(true);
    expect(j.measure(Q('witnessCount'), Q('city'))).toBe(1);
    expect(City.regard(j, 'wardsfolk')).toBe(4);                        // the Gap 1, the telling 2, the warning 1
    expect(dying(j)).toBe(9);
    // The hall afterwards says what happened, and the board is covered.
    expect(City.pages(j, warn)).toContain('no one is chairing');          // the hall, as it now is, told as it changed
  }, 120000);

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
