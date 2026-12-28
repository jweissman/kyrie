import { describe, expect, it } from 'bun:test';
import { Village } from '../../src/world/village';
import { WorldAssembler } from '../../src/world/world-assembler';
import { LoopCensus } from '../../scripts/census/loop';
import { Milestones } from '../support/milestones';
import { TinyCrypt } from '../support/tiny-crypt';
import type { Tiny } from '../support/tiny';

// Under the village's church is the first way down (DR-510, OR-13290): one foe near the stair, one prize past it, and
// silver too heavy to carry all of, each drawn from a table of data/generation/town/village.kyrt.
describe('the crypt under the village\'s church', () => {
  it('has another foe, another prize and other silver in each of the four countries the site hands out', () => {
    const drawn = LoopCensus.site.map(seed => Village.crypted(WorldAssembler.region(seed, [0, 0])));
    for (const group of ['foe', 'prize', 'silver']) {
      const options = drawn.map(sections => sections.find(x => x.group === group)!.option);
      expect([group, new Set(options).size]).toEqual([group, options.length]);
    }
  });
  // A thief and a mage, the weakest alone of the four basic callings.
  for (const foe of TinyCrypt.options('foe')) {
    it(`has a foe that anyone can beat alone more often than not, and two can nearly always: the ${foe}`, async () => {
      const { alone, together } = TinyCrypt.odds(await TinyCrypt.start({ foe }, ['thief', 'mage']), 20);
      expect([Math.min(...alone) > 0.6, together > 0.9]).toEqual([true, true]);
    });
  }
  const walk = async (t: Tiny, until: (t: Tiny) => boolean): Promise<string[]> => {
    const rows: string[] = [];
    for (let n = 0; n < 40 && !until(t); n++) {
      const act = t.glance.acts[0]!; rows.push(act.label); await t.perform(act.command!);
    }
    return rows;
  };
  it('is told of on the green, unasked, and is what the lit row leads to before the errand a life came on', async () => {
    const t = await TinyCrypt.start({ foe: 'rat' }, ['warrior'], TinyCrypt.errand);
    await t.play('To the green');
    expect(t.journey.holds('knows', 'party', 't__v_crypt_told')).toBe(true);
    const rows = await walk(t, x => x.where() === 't__v_crypt');
    expect(rows.slice(0, 2)).toEqual(['Resolve to clear the crypt under the church of Ley', 'Set out for the crypt']);
  });
  it('gives up its prize and more silver than one can carry well, and the gold goes up to whoever buys it', async () => {
    const t = await TinyCrypt.start({ foe: 'rat' }, ['warrior'], TinyCrypt.errand);
    const come = new Milestones(t.session);
    await t.play('To the green');
    await walk(t, x => x.where() === 't__v_shop');
    const has = ['prize', 'a', 'b', 'c', 'd'].filter(x => t.journey.holds('carries', 'party', `t__v_crypt_${x}`));
    expect([t.where(), has]).toEqual(['t__v_shop', ['prize', 'a', 'b', 'c', 'd']]);
    expect(come.reached()).toEqual(['prize', 'full']);
  });
});
