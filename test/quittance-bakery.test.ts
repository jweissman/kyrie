import { describe, expect, it } from 'bun:test';
import { City, Q } from './support/quittance';

// The Bakery Inspection (q_bakery.kyr): the survey is at noon on the second day (watch 312), the cover lapses at
// midnight after (watch 384). Each approach is played by the labels a player sees; checks use fixed seeds.
const party = (classId: string, n = 3) => Array.from({ length: n }, (_, i) => ({ name: `${classId}${i}`, raceId: 'human', classId }));
type J = Awaited<ReturnType<typeof City.start>>;
const bakehouse = [...City.honest, '^To Brick Lane', '^Into Tolliver', '^To Tolliver.s bakehouse'];
const has = (j: J, r: string, ...a: string[]) => City.has(j, r, ...a);
const bk = (j: J, r: string) => has(j, r, 'bk_bakery');

describe('The Bakery Inspection', () => {

  it('once the line is known the fix says what it costs, and asks twice', async () => {
    const j = await City.start('quittance', { party: party('thief') });
    await j.play(...bakehouse, 'Share a ration with Old Mother Tolliver');
    expect(j.offers('though the line says LENT')).toBe(true);
    expect(j.offers('bring the flue to the Ordinance.s pattern$')).toBe(false);
    await j.play('Take out the old damper and bring the flue to the Ordinance.s pattern, though the line says LENT');
    expect(j.taken.at(-1)!.grave).toContain('lent and not given');
  }, 60000);

});

describe('The Bakery Inspection, continued', () => {

  it('a borrowed surveyor (Ianthe Corbett of the Guild) climbs the flue on the day and certifies it', async () => {
    const j = await City.start('quittance', { party: party('ranger') });
    await j.play(...City.honest, '^To Brick Lane', '^Into Tolliver', '^Out to Brick Lane', '^To the fire-house yard', '^To Surety Hill', '^Into the Corbett house', 'Ask Ianthe Corbett to look at the flue');
    expect(has(j, 'bk_ianthe', 'party')).toBe(true);
    await j.play('=308');
    expect(j.at(Q('ianthe'))).toBe(Q('bakehouse'));
    expect(City.said(j, 0)).toContain('The Guild so certifies');
    await j.play('=314');
    expect(bk(j, 'bk_judged')).toBe(true);
    expect(bk(j, 'bk_pass')).toBe(true);
    expect(has(j, 'bk_by_ianthe', 'party')).toBe(true);
    expect(bk(j, 'bk_coal_dead')).toBe(false);
    await j.play('=330');
    expect(j.at(Q('ianthe'))).toBe(Q('guild_hall')); // back at her post: the Surveyor's hours take her from the bakehouse to the Guild
  }, 90000);

  it('the Committee of Exceptions registers the oven as an ancient hearth, with a licence, the line and a loaf, and the Phoenix learns of it', async () => {
    const j = await City.start('quittance', { party: party('ranger') });
    await j.play(...City.slip, '^Out to Policy Row', '^To the Brokers', '^To Gate Plaza', '^To Brick Lane', '^Into Tolliver', '^To Tolliver.s bakehouse', 'Spend the morning at the ovens', 'Share a ration with Old Mother Tolliver');
    expect(j.offers('Form 44-B')).toBe(false);
    await j.play('^To Tolliver.s shop', '^Out to Brick Lane', '^To Gate Plaza', '^To the Brokers', '^To Policy Row', '^Into Phoenix House');
    const before = City.regard(j, 'phoenix');
    await j.play('Lodge Form 44-B');
    expect(bk(j, 'bk_pass')).toBe(true);
    expect(has(j, 'bk_exempt', 'party')).toBe(true);
    expect(has(j, 'bk_registered', 'party')).toBe(true);
    expect(City.regard(j, 'phoenix')).toBe(before + 1);
    await j.play('Ask Mr Brundle who reads the Register');
    expect(City.said(j)).toContain('reader of lists');
  }, 90000);

});
