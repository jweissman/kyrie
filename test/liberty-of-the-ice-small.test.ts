import { describe, expect, it } from 'bun:test';
import { Pellam, home } from './support/pellam';
import { ScreenViews } from '../src/presentation/screen-views';

// The rest of these tests moved into the adventure's own specs (data/adventures/<id>/specs). Those left here are what
// the spec dialect cannot yet say: a walk that ends only by the support's own router (OR-5872: 1 test), a support's
// own waits, arguments and claims (OR-5873: 5 tests).

// The small adventures of the Frost Fair, each by more than one way where it has more than one, and each leaving
// something behind that the Landing, the wedding, the night or the morning after reads.
const as = (classId: string, backgroundId: string) => Pellam.start(home, 'lisk', Pellam.one(classId, backgroundId));

describe('The Liberty of the Ice: small adventures', () => {

  it('Absolute, by the bear-ward\'s tune: a performer dances him home, which a performer alone is offered', async () => {
    const g = await Pellam.start();
    await g.fixture('bear-fiddle');
    expect(g.holds('bearCalmed', 'absolute')).toBe(true);
    const plain = await as('warrior', 'laborer');
    await plain.fixture('bear-fiddle', 'in').catch(() => undefined);
    expect(plain.j.offers('Play Absolute the tune')).toBe(false);
  }, 400000);

  it('the Liars\' Bench: a lie told to the Reeve, and told again the next night if it had no stone in it', async () => {
    const g = await Pellam.start();
    await g.fixture('bench');
    expect(g.holds('benchTried', 'party') || g.holds('benchWon', 'party')).toBe(true);
  }, 400000);

  it('a lie told to Kemble as a secret sends the searchers up onto the downs, and the Reach is empty in the second night', async () => {
    const g = await Pellam.start();
    await g.fixture('kemble');
    expect(g.holds('liedToKemble', 'party')).toBe(true);
    expect(g.holds('searchersDiverted', 'lisk')).toBe(true);
    expect(g.at('searchers')).not.toBe('pellam__black_reach');
  }, 400000);

});

describe('The Liberty of the Ice: the second pass', () => {
  it('the second night on foot: Kemble drunk at the Lamb and the watermen told, hired on the last morning, and the wolves on the sledge road driven off with a fleece-brand', async () => {
    const g = await as('warrior', 'laborer');
    await g.fixture('wolves', 'hired');
    expect(g.holds('kembleDrunk', 'party')).toBe(true);
    expect(g.knows('hired_sold')).toBe(true);
    expect(g.holds('tredgoldAngry', 'tredgold')).toBe(true);
    expect(g.holds('inBondhouse', 'party')).toBe(true);
    await g.fixture('wolves', 'inside');
    expect(g.at('wolves')).toBe('pellam__sledge_road');
    expect(g.page).toMatch(/four shapes are sitting in a row/);
    await g.fixture('wolves', 'wolves');
    expect(g.holds('wolvesDriven', 'lisk')).toBe(true);
    expect(g.holds('hiredFled', 'lisk')).toBe(true);
    await g.fixture('wolves', 'end');
    expect(g.ending()).toEqual(['pellam__flight']);
  }, 400000);

});

// The Fair a stranger comes down into (the owner's review of Mission 18: the ice was described full and played
// empty): the chandler at the first booth sells a light, rope and a crowbar, and tells what is where; the crowd, the
// gingerbread and the swing-boat are about the Glove Post by day; and from the top of the swing the Fair is known.
describe('The Liberty of the Ice: the Fair', () => {
  it('meets a stranger at the foot of the stairs with a chandler, and at the Glove Post with its crowd', async () => {
    const g = await Pellam.start();
    await g.play('go:swan_lane', 'Ask the watermen what a penny a stair buys', 'Shake on a penny a stair', 'go:swan_foot');
    const sold = ScreenViews.drawn(g.j.campaign, g.j.screen(), ['trade']).trade!.find(c => c.id === 'pellam__gage')?.sells.map(s => s.name);
    expect(sold).toEqual(expect.arrayContaining(['Lantern', 'Coil of rope', 'Crowbar', 'Flask of lamp oil']));
    await g.play('Ask Mother Gage what a stranger ought to know', '=9:00', 'go:freezeland');
    expect(g.knows('fair_known')).toBe(true);
    expect(g.j.screen().people.map(p => p.id)).toEqual(expect.arrayContaining(['pellam__crowd', 'pellam__meg']));
    await g.play('?Ask her for your purse back', '=+1', 'Ride the swing-boat');
    expect(g.knows('fair_from_above')).toBe(true);
  }, 300000);
  // The owner's review (OWN-06): a philosopher who calls a stranger over, a debate among several who answer one
  // another, what the ice has heard told as something to keep, and at the Court the stranger's answer remembered.
  it('argues at the Glove Post: Callow calls the stranger over, Sir Lionel and Ursel set at it, the Court remembers', async () => {
    const g = await Pellam.start();
    await g.play('go:swan_lane', 'Shake on a penny a stair', 'go:swan_foot', '=9:00', 'go:freezeland');
    expect(g.holds('callowHailed', 'party')).toBe(true);
    await g.play('Ask Magister Callow what he teaches', 'Let Magister Callow put his question to you',
      'Tell him, before them all: a hand binds whoever gave it');
    await g.play('Ask Sir Lionel, in front of Callow', 'Ask Ursel Cobb, before the crowd');
    expect([g.holds('callowRejoined', 'callow'), g.holds('debateWarm', 'callow')]).toEqual([true, true]);
    await g.play('Ask Callow, when the three of them have done');
    expect(g.knows('three_on_the_ice')).toBe(true);
    await g.play('=16:00', 'go:court');
    expect(g.holds('callowRemembered', 'callow')).toBe(true);
  }, 400000);
});
