import { describe, expect, it } from 'bun:test';
import { City, Q } from './support/quittance';

// The Mark-Forger (q_forger.kyr): Ma Gedge in Dyers' Alley, a hunter called Dabney, and a raid at four on the second
// afternoon (watch 336). Played by the labels a player sees; checks use fixed seeds.
type J = Awaited<ReturnType<typeof City.start>>;
const alley = [...City.honest, '^To Brick Lane', '^To Dyers. Alley'];
const hunt = [...alley, 'Ask Mr Dabney what he is hunting'];
const warned = [...hunt, '^Into the die-works', 'Warn Ma Gedge'];
const has = (j: J, r: string, ...a: string[]) => City.has(j, r, ...a);
const holdsWrit = (j: J) => j.choices().some(c => /writ of the Lamprey/.test(c.label));

describe('The Mark-Forger', () => {

  it('reporting her pays twelve coin and the Phoenix\'s thanks, shuts the shop, and puts Ma Gedge in the fire-house cell', async () => {
    const j = await City.start();
    await j.play(...alley, '^Into the die-works', '^Out to Dyers. Alley');
    const gold = City.gold(j), regard = City.regard(j, 'phoenix');
    await j.play('Tell Mr Dabney where the plates are cast');
    expect(City.gold(j)).toBe(gold + 12);
    expect(City.regard(j, 'phoenix')).toBe(regard + 1);
    expect(has(j, 'fg_informed', 'party')).toBe(true);
    expect(has(j, 'fg_raided', 'fg_shop')).toBe(true);
    expect(j.at(Q('fg_gedge'))).toBe(Q('engine_room'));
    expect(has(j, 'fg_network', 'party')).toBe(false);
    // and the shop is shut
    await j.play('^Into the die-works');
    expect(j.taken.at(-1)!.told).toContain('Phoenix seal');
    // she can be bailed out with ten coin, and then she will teach
    await j.play('^Out to Dyers. Alley', '^To Brick Lane', '^To the fire-house yard', '^Into the Phoenix fire-house', 'Pay Ma Gedge.s fine');
    expect(j.at(Q('fg_gedge'))).toBe(Q('gedge_back'));
    expect(has(j, 'fg_bailed', 'party')).toBe(true);
    expect(has(j, 'fg_trusted', 'party')).toBe(true);
    expect(City.gold(j)).toBe(gold + 12 - 10);
  }, 90000);

  it('warning her of the hunter wins her over: she teaches the trade, gives the writ, and the Wards get their doors', async () => {
    const j = await City.start();
    await j.play(...warned);
    expect(has(j, 'fg_warned', 'party')).toBe(true);
    expect(has(j, 'fg_trusted', 'party')).toBe(true);
    expect(City.state(j, 'fg_dies', 'fg_dies_hidden')).toBe(true);
    await j.play('Ask Ma Gedge how she came to cast for the Wards');
    await j.play('Ask Ma Gedge why a plate nobody cast should keep a house');
    expect(City.knows(j, 'd_marks_work')).toBe(true);
    await j.play('Ask Ma Gedge to show you how a plate is cast');
    expect(has(j, 'fg_network', 'party')).toBe(true);
    expect(j.measure(Q('fg_doors'), 'party')).toBe(12);
    expect(holdsWrit(j)).toBe(true);
    await j.play('Ask Ma Gedge how her pension is coming on');
    expect(City.said(j)).toContain('Candlewick');
  }, 90000);

});
