import { describe, expect, it } from 'bun:test';
import { Tiny } from '../../support/tiny';
import { Pursuit } from '../../../src/session/pursuit';
import { GoldBreach } from '../../support/gold-breach';

// A Beast in the Race (data/situations/stranded; decomposed from The Calf in the Tail-Race, data/adventures/tailrace,
// the Whale Out of Place of doc/adventures/shapes-2026-11-28.md (archived: docs-compact-2026-12-28)): a kit of the
// library, staged by a town's own Kyr with its town and green bound, on the kernel alone. Its knot played by its words,
// every path a change the world keeps: floated out by the sluice once fed; talked free of the reeve; bought free of
// him; given up to him; and left, taken by him or starved. At every move the gold keeps its contract (GoldBreach).
describe('a beast in the race, staged', () => {
  const town = (given = '') => `Module t "A mill town" {
  Place mill_town "Pendle" is settlement at 0, 0.
  Place square "the green" is room within mill_town at 1, 1 outdoors.
  Company party "You" of 1 at square.
  Person tam "Tam" at square { Role "the keeper of the house on the green". Peaceable. Pronouns he. }
  Initially Set quantity(party, gold) to 10.
  Stage beast_night "the night the beast came down" of stranded at square {
    town bound to mill_town.
    green bound to square.
    house bound to tam.
${given}  }
}`;
  const start = (given = '', seed = 'tiny') => Tiny.start(town(given), { horizon: ['probing'], seed });
  const id = (local: string) => `tbeastnight__${local}`;
  const name = (t: Tiny, local: string) => (t.campaign.module.entities.find(e => e.id === id(local))?.name ?? local)
    .split(',')[0]!;
  const state = (t: Tiny, s: string) => t.journey.holds('state', id('beast'), id(s));
  const coin = (t: Tiny) => t.world.number({ kind: 'call', name: 'quantity', args: ['party', 'gold'] } as never);
  // Each step by its words, a check's outcome forced where one is given, the gold's contract read after it.
  const played = async (t: Tiny, broken: string[], ...steps: (string | [string, 'pass' | 'fail'])[]) => {
    for (const step of steps) {
      const [words, roll] = typeof step === 'string' ? [step, undefined] : step;
      t.journey.roll(roll);
      try { await t.play(words); } finally { t.journey.roll(); }
      const b = GoldBreach.of(t.campaign, t.glance, t.screen);
      if (b) { broken.push(`${words}: ${b}`); }
    }
  };
  // Heard from the green, gone down to, the boy and the miller asked.
  const there = async (broken: string[], given = '') => {
    const t = await start(given);
    await played(t, broken, 'Wait a while');
    expect(t.journey.holds('knows', 'party', id('bellow'))).toBe(true);
    await played(t, broken, `To ${name(t, 'race')}`);
    expect(t.where()).toBe(id('race'));
    await played(t, broken, `Ask ${name(t, 'child')} about`, `Ask ${name(t, 'miller')} about her wheel`);
    // The aim the boy gives, followed: feed it.
    Pursuit.follow(t.campaign, id('stuck_feed'));
    t.look();
    expect(t.gold.length).toBe(1);
    return t;
  };
  const until = async (t: Tiny, broken: string[], done: () => boolean, step = 'Wait an hour') => {
    for (let n = 0; n < 60 && !done(); n++) { await played(t, broken, step); }
    expect(done()).toBe(true);
  };

  it('is heard from the green, fed twice, and floated out by the sluice, which each failure loosens', async () => {
    const broken: string[] = [];
    const t = await there(broken);
    await played(t, broken, `Carry ${name(t, 'fodder')} down`, 'Wait an hour', 'Wait an hour', 'Wait an hour',
      'Wait an hour', 'Wait an hour', `Carry ${name(t, 'fodder')} down`);
    await played(t, broken, ['Heave up the sluice-gate', 'fail'], ['Heave up the sluice-gate', 'pass']);
    expect(state(t, 'gone')).toBe(true);
    expect(t.journey.holds(id('stranded_freed'), 'party')).toBe(true);
    expect(t.journey.holds('grateful', id('child'), 'party')).toBe(true);
    // The wheel turning, the miller pays what the first of the grinding brings.
    expect(coin(t)).toBe(14);
    expect(broken).toEqual([]);
  }, 20000);

  it('talked free of the reeve once he comes, his men rope it out; failed, he hears no more', async () => {
    const broken: string[] = [];
    const t = await there(broken);
    await until(t, broken, () => t.where(id('reeve')) === id('race'));
    expect(t.journey.holds('knows', 'party', id('law_known'))).toBe(true);
    await played(t, broken, ['Tell the reeve the lord gets nothing', 'pass']);
    expect(state(t, 'gone')).toBe(true);
    expect(t.where(id('reeve'))).not.toBe(id('race'));
    const deaf = await there([]);
    await until(deaf, [], () => deaf.where(id('reeve')) === id('race'));
    await played(deaf, [], ['Tell the reeve the lord gets nothing', 'fail']);
    expect(deaf.journey.offers('Tell the reeve the lord gets nothing')).toBe(false);
    expect(state(deaf, 'wedged')).toBe(true);
    expect(broken).toEqual([]);
  }, 20000);

  it('bought from the reeve for its worth, or given up to him for a finder\'s share', async () => {
    const broken: string[] = [];
    const t = await there(broken);
    await until(t, broken, () => t.where(id('reeve')) === id('race'));
    await played(t, broken, `Pay the reeve 6 coin`);
    expect(coin(t)).toBe(8);
    expect(state(t, 'gone')).toBe(true);
    const given = await there([]);
    await until(given, [], () => given.where(id('reeve')) === id('race'));
    await played(given, broken, `Tell the reeve he may have`);
    expect(state(given, 'butchered')).toBe(true);
    expect(coin(given)).toBe(13);
    expect(given.journey.holds('grateful', id('child'), 'party')).toBe(false);
    expect(broken).toEqual([]);
  }, 20000);

  it('the sluice raised before it is fed, it drowns in the flood', async () => {
    const t = await there([]);
    await played(t, [], ['Heave up the sluice-gate', 'pass']);
    expect(state(t, 'drowned')).toBe(true);
    expect(t.journey.holds(id('stranded_freed'), 'party')).toBe(false);
  }, 20000);

  it('left alone, unfed it dies; fed and left, the reeve takes it', async () => {
    const t = await there([]);
    await until(t, [], () => !state(t, 'wedged'));
    expect(state(t, 'drowned')).toBe(true);
    const fed = await there([]);
    await played(fed, [], `Carry ${name(fed, 'fodder')} down`, 'Wait an hour', 'Wait an hour', 'Wait an hour',
      'Wait an hour', 'Wait an hour', `Carry ${name(fed, 'fodder')} down`);
    await until(fed, [], () => !state(fed, 'wedged'));
    expect(state(fed, 'butchered')).toBe(true);
  }, 20000);

  it('draws its beast, its fodder and its people by the country, the same for the same staging', async () => {
    const forest = await start(), again = await start(), frost = await start('    Given terrain "frost".\n');
    for (const local of ['beast', 'fodder', 'miller', 'reeve']) { expect(name(again, local)).toBe(name(forest, local)); }
    expect(['a young elk', 'a red stag']).toContain(name(forest, 'beast'));
    expect(['a seal calf', 'a walrus calf']).toContain(name(frost, 'beast'));
    const seeds = await Promise.all(['a', 'b', 'c', 'd', 'e'].map(s => start('', s)));
    expect(new Set(seeds.map(t => name(t, 'miller'))).size).toBeGreaterThan(1);
  }, 20000);
});
