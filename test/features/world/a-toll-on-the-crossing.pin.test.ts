import { describe, expect, it } from 'bun:test';
import { Tiny } from '../../support/tiny';
import { Pursuit } from '../../../src/session/pursuit';
import { GoldBreach } from '../../support/gold-breach';

// A Toll on the Crossing (data/situations/toll; decomposed from The Third Night, data/adventures/wrayford, the toll
// rising of doc/adventures/shapes-2026-11-28.md (archived: docs-compact-2026-12-28)): a kit of the library, staged by a
// town's own Kyr with its town, green and the trader its carriers bring to bound, on the kernel and probing. Its knot
// played by its words, every path a change the world keeps: struck by talk once the old grant is read; paid off for the
// year; the post hauled down in the dark; kept for a share of it; and left, the carriers turn back for good. At every
// move the gold keeps its contract (GoldBreach).
describe('a toll on the crossing, staged', () => {
  const town = (given = '') => `Module t "A road town" {
  Place road_town "Amble" is settlement at 0, 0.
  Place square "the green" is room within road_town at 1, 1 outdoors.
  Company party "You" of 1 at square.
  Person hesk "Hesk" at square { Role "the trader the carriers bring to". Peaceable. Pronouns he. }
  Initially Set quantity(party, gold) to 10.
  Stage the_chain "the chain at Amble" of toll at square {
    town bound to road_town.
    green bound to square.
    trader bound to hesk.
${given}  }
}`;
  const start = (given = '', seed = 'tiny') => Tiny.start(town(given), { horizon: ['probing'], seed });
  const id = (local: string) => `tthechain__${local}`;
  const name = (t: Tiny, local: string) => (t.campaign.module.entities.find(e => e.id === id(local))?.name ?? local)
    .split(',')[0]!;
  const chain = (t: Tiny, s: string) => t.journey.holds('state', id('chain'), id(s));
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
  // Heard from the green, gone down to, the carter asked; the aim she gives followed: ask the trader.
  const there = async (broken: string[]) => {
    const t = await start();
    await played(t, broken, 'Wait a while');
    expect(t.journey.holds('knows', 'party', id('shouting'))).toBe(true);
    await played(t, broken, `To the crossing`);
    expect(t.where()).toBe(id('crossing'));
    await played(t, broken, `Ask ${name(t, 'carter')} why she is turned back`);
    expect(t.journey.holds('knows', 'party', id('toll_known'))).toBe(true);
    Pursuit.follow(t.campaign, id('toll_ask'));
    t.look();
    expect(t.gold.length).toBe(1);
    return t;
  };
  const until = async (t: Tiny, broken: string[], done: () => boolean, step = 'Wait an hour') => {
    for (let n = 0; n < 60 && !done(); n++) { await played(t, broken, step); }
    expect(done()).toBe(true);
  };

  it('the trader asked, the grant read on the mark-stone and shown, the toll-farmer takes his chain down', async () => {
    const broken: string[] = [];
    const t = await there(broken);
    await played(t, broken, 'To the green', 'Ask Hesk about the toll');
    expect(t.journey.holds('knows', 'party', id('grant_hint'))).toBe(true);
    await played(t, broken, `To the crossing`, 'Look closely');
    expect(t.journey.holds('knows', 'party', id('grant_known'))).toBe(true);
    await played(t, broken, [`Show ${name(t, 'tollman')} the grant`, 'pass']);
    expect(chain(t, 'struck')).toBe(true);
    expect(flag(t, 'toll_struck')).toBe(true);
    expect(t.where(id('tollman'))).toBeUndefined();
    expect(t.journey.holds('grateful', 'hesk', 'party')).toBe(true);
    const deaf = await there([]);
    await played(deaf, [], 'Look closely', [`Show ${name(deaf, 'tollman')} the grant`, 'fail']);
    expect(deaf.journey.offers(`Show ${name(deaf, 'tollman')} the grant`)).toBe(false);
    expect(chain(deaf, 'up')).toBe(true);
    // Refused the grant, he says what is left: his toll, or paying him off for the year, which is offered.
    expect(deaf.journey.offers(`Pay ${name(deaf, 'tollman')} 8 coin`)).toBe(true);
    expect(broken).toEqual([]);
  }, 20000);

  it('paid off for the year, the chain lies coiled and the carts come in', async () => {
    const broken: string[] = [];
    const t = await there(broken);
    await played(t, broken, `Pay ${name(t, 'tollman')} 8 coin`);
    expect(coin(t)).toBe(2);
    expect(chain(t, 'paid')).toBe(true);
    expect(t.where(id('carter'))).toBeUndefined();
    expect(t.journey.holds('grateful', 'hesk', 'party')).toBe(true);
    expect(broken).toEqual([]);
  }, 20000);

  it('the post hauled down in the dark, which each failure rocks looser; not by day', async () => {
    const broken: string[] = [];
    const t = await there(broken);
    expect(t.journey.offers('Haul the toll-post down')).toBe(false);
    await played(t, broken, 'Wait until dark', ['Haul the toll-post down', 'fail'], ['Haul the toll-post down', 'pass']);
    expect(chain(t, 'torn')).toBe(true);
    expect(flag(t, 'toll_torn')).toBe(true);
    expect(broken).toEqual([]);
  }, 20000);

  it('kept for a share of it, the carriers turn back and the trader is left short', async () => {
    const broken: string[] = [];
    const t = await there(broken);
    await played(t, broken, 'Stand at the chain');
    expect(chain(t, 'kept')).toBe(true);
    expect(coin(t)).toBe(14);
    expect(t.where(id('tollman'))).toBe(id('crossing'));
    expect(t.journey.holds('grateful', 'hesk', 'party')).toBe(false);
    expect(broken).toEqual([]);
  }, 20000);

  it('left alone, the carriers turn back for good', async () => {
    const t = await there([]);
    await until(t, [], () => !chain(t, 'up'));
    expect(chain(t, 'kept')).toBe(true);
    expect(flag(t, 'toll_stands')).toBe(true);
  }, 20000);

  it('draws the crossing and its goods by the country, its people the same for the same staging', async () => {
    const forest = await start(), again = await start(), frost = await start('    Given terrain "frost".\n');
    for (const local of ['ford', 'freight', 'tollman', 'carter']) { expect(name(again, local)).toBe(name(forest, local)); }
    expect(['the ford below the town', 'the old plank bridge']).toContain(name(forest, 'ford'));
    expect(['the ice road over the firth', 'the stone bridge']).toContain(name(frost, 'ford'));
    const seeds = await Promise.all(['a', 'b', 'c', 'd', 'e'].map(s => start('', s)));
    expect(new Set(seeds.map(t => name(t, 'tollman'))).size).toBeGreaterThan(1);
  }, 20000);
});
