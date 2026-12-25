import { describe, expect, it } from 'bun:test';
import { Pastime } from '../../support/pastime';

// Two pleasures kept by whoever keeps the place (OR-11379; OR-9273's garden and clock).
describe('the shrine\'s garden and the merchant\'s clock', () => {
  it('has a bean put in behind the shrine that grows by the days', async () => {
    const p = await Pastime.met('shrine-garden', { keeper: true });
    expect(p.page).toMatch(/'Go through,' says Nell Rook. 'It's only beans.'/);
    expect(await p.does('Walk down the garden')).toMatch(/smells of apples where you tread/);
    expect(await p.does('for a bean')).toMatch(/speckled like an egg/);
    expect(p.left).toEqual(Pastime.forItself);
    expect(await p.back()).toMatch(/nothing at the foot of it/);
    expect(await p.tomorrow()).toMatch(/as fine as a hair/);
    expect(await p.tomorrow()).toMatch(/a crooked neck/);
    expect(await p.tomorrow()).toMatch(/two leaves. It has found the stick/);
  });
  it('has a clock with an empty door, and carves whoever is said to live there', async () => {
    const said: [string, RegExp, RegExp][] = [['a fox', /running the wrong way/, /A fox is looking out of the clock's last door/],
      ['the man who made it', /a piece of pear wood/, /along the street that he made/]];
    for (const [who, told, after] of said) {
      const p = await Pastime.met('clock-street', { keeper: true });
      expect(await p.does('Wait for the clock')).toMatch(/My father died before he got to that one/);
      expect(await p.does(`Say that the last one is ${who}`)).toMatch(told);
      expect(p.left).toEqual(Pastime.forItself);
      expect(await p.back()).toBe('');
      expect(await p.tomorrow()).toMatch(after);
    }
  });
});
