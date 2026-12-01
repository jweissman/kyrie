import { describe, expect, it } from 'bun:test';
import { City, Q } from './support/quittance';

// The Declaration Arch and the other ways in: each leaves the company recorded, and placed, differently.
describe('Quittance: the ways in', () => {

  it('lies to the Bell and is rung for it, then pays to be truthful', async () => {
    const j = await City.start('bell-1');
    const g0 = City.gold(j);
    await j.play('^To the Declarations Hall');
    const lie = j.matches('Declare yourselves wool-factors');
    expect(lie.length).toBe(1);
    await j.play('Declare yourselves wool-factors');
    if (j.holds(Q('ringed'), 'party')) {
      expect(City.gold(j)).toBe(g0 - 5);
      expect(City.said(j)).toContain('Bell rings');
      expect(j.matches('Declare yourselves wool-factors')).toEqual([]);
      await j.play('Declare yourselves truthfully');
      expect(j.holds(Q('entered_honest'), 'party')).toBe(true);
    } else {
      expect(j.holds(Q('aliased'), 'party')).toBe(true);
      expect(j.holds(Q('onTheRoll'), 'party')).toBe(false);
    }
  }, 120000);

  it('declares by Rule Five: sufficient, and not recorded', async () => {
    let admitted = false;
    for (const seed of ['five-1', 'five-2', 'five-3', 'five-4']) {
      const j = await City.start(seed);
      const g0 = City.gold(j);
      await j.play('^To the Declarations Hall', '?Declare your goods and your purpose, .to look about., and decline');
      if (j.holds(Q('entered_plain'), 'party')) {
        admitted = true;
        expect(j.holds(Q('onTheRoll'), 'party')).toBe(false);
        expect(City.gold(j)).toBe(g0);
        break;
      }
      await j.play('?Declare your goods and your purpose, .to look about., and put it');
      if (j.holds(Q('entered_plain'), 'party')) { admitted = true; break; }
    }
    expect(admitted).toBe(true);
  }, 240000);

});
