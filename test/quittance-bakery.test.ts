import { describe, expect, it } from 'bun:test';
import { City } from './support/quittance';

// The Bakery Inspection (q_bakery.kyr): the survey is at noon on the second day (watch 312), the cover lapses at
// midnight after (watch 384). Each approach is played by the labels a player sees; checks use fixed seeds.
const party = (classId: string, n = 3) => Array.from({ length: n }, (_, i) => ({ name: `${classId}${i}`, raceId: 'human', classId }));
type J = Awaited<ReturnType<typeof City.start>>;
const has = (j: J, r: string, ...a: string[]) => City.has(j, r, ...a);
const bk = (j: J, r: string) => has(j, r, 'bk_bakery');

describe('The Bakery Inspection, continued', () => {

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
