import { describe, expect, it } from 'bun:test';
import { Tiny } from '../../support/tiny';
import { Pursuit } from '../../../src/session/pursuit';
import { GoldBreach } from '../../support/gold-breach';

// A Neighbour on Trial (data/situations/trial; decomposed from A Winter in Carth, data/adventures/winter-in-carth, the
// trial and the official on a schedule of doc/adventures/shapes-2026-11-28.md (archived: docs-compact-2026-12-28)): a
// kit of the library, staged by a town's own Kyr with its town, green and the keeper of its shrine bound, on the kernel
// and probing. Its knot played by its words, every path a change the world keeps: his neighbour shamed out of the
// charge once her cord is read; spoken for before the justice, the keeper vouching; his fine paid; the lock-up's bar
// forced and he gone; and left, the justice puts him out of the town. At every move the gold keeps its contract
// (GoldBreach).
describe('a neighbour on trial, staged', () => {
  const town = (given = '') => `Module t "A carters' town" {
  Place carts "Hobley" is settlement.
  Place square "the green" is room within carts outdoors.
  Company party "You" of 1 at square.
  Person agnes "Agnes" at square { Role "the keeper of the shrine". Peaceable. Pronouns she. }
  Initially Set quantity(party, gold) to 10.
  Stage the_charge "the charge sworn at Hobley" of trial at square {
    town bound to carts.
    green bound to square.
    keeper bound to agnes.
    house bound to agnes.
${given}  }
}`;
  const start = (given = '', seed = 'tiny') => Tiny.start(town(given), { horizon: ['probing'], seed });
  const id = (local: string) => `tthecharge__${local}`;
  const name = (t: Tiny, local: string) => (t.campaign.module.entities.find(e => e.id === id(local))?.name ?? local)
    .split(',')[0]!;
  const charge = (t: Tiny, s: string) => t.journey.holds('state', id('charge'), id(s));
  const flag = (t: Tiny, rel: string) => t.journey.holds(id(rel), 'party');
  const coin = (t: Tiny) => t.world.number({ kind: 'call', name: 'quantity', args: ['party', 'gold'] } as never);
  const played = async (t: Tiny, broken: string[], ...steps: (string | [string, 'pass' | 'fail'])[]) => {
    for (const step of steps) {
      const [words, roll] = typeof step === 'string' ? [step, undefined] : step;
      t.journey.roll(roll);
      try { await t.play(words); } finally { t.journey.roll(); }
      const b = GoldBreach.of(t.campaign, t.glance, t.screen);
      if (b) { broken.push(`${words}: ${b}`); }
    }
  };
  // Heard from the green, gone round to, the accused asked; his aim followed: look at what was found.
  const there = async (broken: string[]) => {
    const t = await start();
    await played(t, broken, 'Wait a while');
    expect(t.journey.holds('knows', 'party', id('cry'))).toBe(true);
    await played(t, broken, `To ${name(t, 'lockup')}`);
    expect(t.where()).toBe(id('lockup'));
    await played(t, broken, `Ask ${name(t, 'accused')} what he is held for`);
    expect(t.journey.holds('knows', 'party', id('charge_known'))).toBe(true);
    // Of himself he says "my": his neighbours' words for where it was found are theirs (careful-reader-v3-11, P53).
    expect(t.journey.latest).toContain("'Found at my place, and I never put it there.");
    Pursuit.follow(t.campaign, id('trial_look'));
    t.look();
    expect(t.gold.length).toBe(1);
    return t;
  };
  const until = async (t: Tiny, broken: string[], done: () => boolean, step = 'Wait an hour') => {
    for (let n = 0; n < 60 && !done(); n++) { await played(t, broken, step); }
    expect(done()).toBe(true);
  };
  const justice = async (t: Tiny, broken: string[]) => {
    await until(t, broken, () => t.where(id('justice')) === id('lockup'));
    expect(t.journey.holds('knows', 'party', id('hearing_known'))).toBe(true);
  };

  // Named among those on the green, she had nothing to be said to her (OR-12063).
  it('his neighbour has her say, to whoever asks before anything is known, and the gold goes on from it', async () => {
    const broken: string[] = [], t = await start();
    await played(t, broken, `Ask ${name(t, 'accuser')} what she swore`);
    expect(t.journey.latest).toContain("'It's in a sack by the lock-up's door. Go and look.'");
    expect(['cry', 'charge_known', 'cord_known'].map(f => t.journey.holds('knows', 'party', id(f)))).toEqual([true, true, false]);
    Pursuit.follow(t.campaign, id('trial_look'));
    t.look();
    expect([t.gold.length, broken]).toEqual([1, []]);
  });
  it('the cord on what was found read, his neighbour is shamed out of the charge before the green', async () => {
    const broken: string[] = [];
    const t = await there(broken);
    await played(t, broken, 'Look closely');
    expect(t.journey.holds('knows', 'party', id('cord_known'))).toBe(true);
    await played(t, broken, 'To the green', [`Ask ${name(t, 'accuser')} whose cord`, 'pass']);
    expect(charge(t, 'cleared')).toBe(true);
    expect(flag(t, 'trial_cleared')).toBe(true);
    expect(t.where(id('accused'))).toBe('t__square');
    expect(t.journey.holds('grateful', id('accused'), 'party')).toBe(true);
    // Let out on this page, he is not at his cart on it too, "as if nothing had happened"; an hour on, he is. And she
    // looks round at her neighbours, for nobody brought the cord: it is on the sack by the lock-up (OR-11656).
    const page = () => JSON.stringify([t.look().leaf, t.screen.people]);
    expect([page().includes('loading his cart'), page().includes('looks at the cord')]).toEqual([false, false]);
    await played(t, broken, 'Wait an hour');
    expect(page()).toContain('loading his cart');
    // Refused, she will not hear of it again, and the keeper's word before the justice is what is left.
    const deaf = await there([]);
    await played(deaf, [], 'Look closely', 'To the green', [`Ask ${name(deaf, 'accuser')} whose cord`, 'fail']);
    expect(deaf.journey.offers(`Ask ${name(deaf, 'accuser')} whose cord`)).toBe(false);
    Pursuit.follow(deaf.campaign, id('trial_vouch'));
    deaf.look();
    expect(deaf.gold.length).toBe(1);
    expect(broken).toEqual([]);
  }, 20000);

  it('the keeper vouching, spoken for before the justice and cleared; failed, the justice hears no more', async () => {
    const broken: string[] = [];
    const t = await there(broken);
    await played(t, broken, 'To the green', 'Ask Agnes to speak for');
    expect(t.journey.holds(id('vouched'), 'agnes')).toBe(true);
    await played(t, broken, `To ${name(t, 'lockup')}`);
    await justice(t, broken);
    await played(t, broken, [`Speak for ${name(t, 'accused')} before the justice`, 'pass']);
    expect(charge(t, 'cleared')).toBe(true);
    expect(t.where(id('accused'))).toBe('t__square');
    const deaf = await there([]);
    await justice(deaf, []);
    await played(deaf, [], [`Speak for ${name(deaf, 'accused')} before the justice`, 'fail']);
    expect(deaf.journey.offers(`Speak for ${name(deaf, 'accused')}`)).toBe(false);
    expect(charge(deaf, 'pending')).toBe(true);
    expect(broken).toEqual([]);
  }, 20000);

  it('his fine paid to the justice, he is let go with his name in the book', async () => {
    const broken: string[] = [];
    const t = await there(broken);
    await justice(t, broken);
    await played(t, broken, 'Pay the justice 7 coin');
    expect(coin(t)).toBe(3);
    expect(charge(t, 'fined')).toBe(true);
    expect(t.where(id('accused'))).toBe('t__square');
    expect(broken).toEqual([]);
  }, 20000);

  it('the bar forced before the justice comes, which each failure loosens, he goes and his house stands empty', async () => {
    const broken: string[] = [];
    const t = await there(broken);
    await played(t, broken, ['Wrench the bar off', 'fail'], ['Wrench the bar off', 'pass']);
    expect(charge(t, 'fled')).toBe(true);
    expect(t.where(id('accused'))).toBeUndefined();
    expect(flag(t, 'trial_fled')).toBe(true);
    expect(broken).toEqual([]);
  }, 20000);

  it('left alone, the justice hears it at first light and puts him out of the town', async () => {
    const t = await there([]);
    await until(t, [], () => !charge(t, 'pending'));
    expect(charge(t, 'condemned')).toBe(true);
    expect(flag(t, 'trial_lost')).toBe(true);
    expect(t.where(id('accused'))).toBeUndefined();
    const hour = t.world.number({ kind: 'call', name: 'hour', args: ['clock'] } as never);
    expect(hour).toBeGreaterThanOrEqual(6);
    expect(hour).toBeLessThan(11);
  }, 20000);

  it('draws the charge and where it was found by the country, its people the same for the same staging', async () => {
    const forest = await start(), again = await start(), marsh = await start('    Given terrain "marsh".\n');
    for (const local of ['stolen', 'hidden', 'accused', 'accuser', 'justice']) {
      expect(name(again, local)).toBe(name(forest, local));
    }
    expect(['a deer of the lord\'s chase', 'a hog from the lord\'s pannage']).toContain(name(forest, 'stolen'));
    expect(['eels from the lord\'s weir', 'a swan of the lord\'s mere']).toContain(name(marsh, 'stolen'));
    const seeds = await Promise.all(['a', 'b', 'c', 'd', 'e'].map(s => start('', s)));
    expect(new Set(seeds.map(t => name(t, 'accused'))).size).toBeGreaterThan(1);
  }, 20000);
});
