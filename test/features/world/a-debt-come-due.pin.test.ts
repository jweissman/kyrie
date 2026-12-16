import { describe, expect, it } from 'bun:test';
import { Tiny } from '../../support/tiny';
import { Pursuit } from '../../../src/session/pursuit';
import { GoldBreach } from '../../support/gold-breach';

// A Debt Come Due (data/situations/debt-due; decomposed from The Borrowed Bell, data/adventures/borrowedbell): a kit of
// the library, staged by a town's own Kyr with its town, green and keeper of the measures bound, on the kernel and
// probing. Its knot played by its words, every path a change the world keeps: the collector talked into forgiving the
// debt (easier once the lenders' mark is read); bought out; paid with the piece once the keeper swears a promise in its
// place; given the piece bare, the market left to quarrel; and left, she goes with nothing. At every move the gold
// keeps its contract (GoldBreach).
describe('a debt come due, staged', () => {
  const town = (given = '') => `Module t "A market town" {
  Place mart "Hollin" is settlement at 0, 0.
  Place square "the green" is room within mart at 1, 1 outdoors.
  Company party "You" of 1 at square.
  Person wenna "Wenna" at square { Role "the keeper of the store, who keeps the measures". Peaceable. Pronouns she. }
  Initially Set quantity(party, gold) to 10.
  Stage old_debt "the debt the town forgot" of debt-due at square {
    town bound to mart.
    green bound to square.
    keeper bound to wenna.
${given}  }
}`;
  const start = (given = '', seed = 'tiny') => Tiny.start(town(given), { horizon: ['probing'], seed });
  const id = (local: string) => `tolddebt__${local}`;
  const name = (t: Tiny, local: string) => (t.campaign.module.entities.find(e => e.id === id(local))?.name ?? local)
    .split(',')[0]!;
  const piece = (t: Tiny, s: string) => t.journey.holds('state', id('piece_set'), id(s));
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
  // The stranger asked, her aim followed: what was lent, by whom and where.
  const asked = async (broken: string[]) => {
    const t = await start();
    Pursuit.follow(t.campaign, id('due_ask'));
    t.look();
    await played(t, broken, `Ask ${name(t, 'collector')} what she has come for`);
    expect(t.journey.holds('knows', 'party', id('terms_known'))).toBe(true);
    // The aim the asking gives, followed: settle the debt.
    Pursuit.follow(t.campaign, id('due_settle'));
    t.look();
    expect(t.gold.length).toBe(1);
    return t;
  };

  it('talked round once the lenders\' mark is read, she writes it off and the piece stays', async () => {
    const broken: string[] = [];
    const t = await asked(broken);
    await played(t, broken, 'Look closely');
    expect(t.journey.holds('knows', 'party', id('mark_known'))).toBe(true);
    await played(t, broken, [`Tell ${name(t, 'collector')} the debt was paid`, 'pass']);
    expect(flag(t, 'forgave')).toBe(true);
    expect(piece(t, 'set')).toBe(true);
    expect(t.where(id('collector'))).not.toBe('t__square');
    expect(broken).toEqual([]);
  }, 20000);

  it('refused, the keeper swears the measures in its place, and the piece is prised out and given her', async () => {
    const broken: string[] = [];
    const t = await asked(broken);
    await played(t, broken, [`Tell ${name(t, 'collector')} the debt was paid`, 'fail']);
    expect(t.journey.offers(`Tell ${name(t, 'collector')} the debt was paid`)).toBe(false);
    await played(t, broken, 'Ask Wenna about', 'Ask Wenna to swear',
      [`Prise ${name(t, 'piece')} out`, 'fail'], [`Prise ${name(t, 'piece')} out`, 'pass'],
      `Give ${name(t, 'piece')} to`);
    expect(piece(t, 'gone')).toBe(true);
    expect(flag(t, 'debt_kept')).toBe(true);
    expect(t.journey.holds('grateful', 't__wenna', 'party')).toBe(true);
    expect(coin(t)).toBe(13);
    expect(broken).toEqual([]);
  }, 20000);

  it('bought out for coin; or given the piece bare, and the market left to quarrel', async () => {
    const broken: string[] = [];
    const t = await asked(broken);
    await played(t, broken, `Pay ${name(t, 'collector')} 8 coin`);
    expect(flag(t, 'bought')).toBe(true);
    expect(coin(t)).toBe(2);
    expect(piece(t, 'set')).toBe(true);
    const bare = await asked([]);
    await played(bare, broken, [`Prise ${name(bare, 'piece')} out`, 'pass'], `Give ${name(bare, 'piece')} to`);
    expect(flag(bare, 'bare')).toBe(true);
    expect(flag(bare, 'debt_kept')).toBe(false);
    expect(broken).toEqual([]);
  }, 20000);

  it('left alone, she goes at the second dusk with nothing, and the debt stands', async () => {
    const t = await asked([]);
    for (let n = 0; n < 60 && t.where(id('collector')) === 't__square'; n++) { await t.play('Wait an hour'); }
    expect(flag(t, 'unpaid')).toBe(true);
    expect(piece(t, 'set')).toBe(true);
  }, 20000);

  it('draws what was lent, by whom and where, by the country, the same for the same staging', async () => {
    const fen = await start(), again = await start(), fell = await start('    Given terrain "mountain".\n');
    for (const local of ['piece', 'lender', 'setting', 'collector']) {
      expect(name(again, local)).toBe(name(fen, local));
    }
    expect(['a piece of an altar-stone', 'a shard of a bell']).toContain(name(fell, 'piece'));
    const seeds = await Promise.all(['a', 'b', 'c', 'd', 'e'].map(s => start('', s)));
    expect(new Set(seeds.map(t => name(t, 'collector'))).size).toBeGreaterThan(1);
  }, 20000);
});
