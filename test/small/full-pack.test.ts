import { describe, expect, it } from 'bun:test';
import { GoldBreach } from '../support/gold-breach';
import { TinyCrypt } from '../support/tiny-crypt';
import type { Tiny } from '../support/tiny';
import { ModuleWriter } from 'kyr-lang';

// A company with more on it than it can carry, that somebody at home would buy, is led home to sell it, wherever its
// aim goes on to, and back to that aim once it has (OR-13282; DR-510, the seventieth press). Four lives of eight that
// looked about had gone on from the founder's silver into the deep after a sister, a room at a time, and were home at
// the hundredth press to the two hundred and fortieth.
const below = `Objective below when not been(party, deep) toward deep "Look for your sister past the vault.".
  Initially Assert knows(party, v_crypt_founder). Initially Assert knows(party, v_crypt_way).`;
const laden = 'You can carry no more: Osgar at the gate buys such things, and your errand will wait.';
class Pack {
  // In the vault, all of it taken up, the aim below followed.
  static async full(): Promise<Tiny> {
    const t = (await TinyCrypt.start({ foe: 'rat' }, ['warrior'], below)).follow('below');
    await t.play('To the green');
    await this.walk(t, x => x.where() === 't__v_crypt_vault');
    for (const find of ['a', 'b', 'c', 'd']) {
      const take = t.campaign.offered().find(o => o.id.startsWith(`take_item(party,t__v_crypt_${find},`));
      if (take) { await t.perform(take.id); }
    }
    return t;
  }
  static async walk(t: Tiny, until: (t: Tiny) => boolean): Promise<string[]> {
    const rows: string[] = [];
    for (let n = 0; n < 30 && !until(t); n++) {
      expect(GoldBreach.of(t.campaign, t.glance, t.screen)).toBeUndefined();
      const act = t.glance.acts[0]!; rows.push(act.label); await t.perform(act.command!);
    }
    return rows;
  }
  // Whether the trader at the gate buys such things, from now on.
  static buys(t: Tiny, kind: 'assert' | 'retract'): Tiny {
    t.campaign.commitWorld(t.world.apply([{ kind, call: ModuleWriter.call('buysValuables', 't__v_merchant') }]));
    return t.look();
  }
  // Where the first way the page leads by goes.
  static led(t: Tiny): string | undefined {
    return t.glance.acts.flatMap(a => /^go\(.*,(.+)\)$/.exec(a.command ?? '')?.[1] ?? [])[0];
  }
  static followed(t: Tiny): string | undefined { return t.screen.aims?.find(a => a.followed)?.id; }
}
describe('a pack that will hold no more', () => {
  it('is a reason to turn back, said with who buys, the errand kept and led to again once it is sold', async () => {
    const t = await Pack.full();
    expect(t.glance.need).toEqual([laden]);
    // Nobody is sent home with what nobody there would buy.
    expect([Pack.buys(t, 'retract').glance.need ?? [], Pack.led(t)]).toEqual([[], 't__deep']);
    expect([Pack.buys(t, 'assert').glance.need, Pack.led(t)]).toEqual([[laden], 't__v_crypt_bones']);
    // Nor does an errand wait that is the sale (returner-v3-3, P49).
    expect(t.follow('v_crypt_sell').look().glance.need).toEqual([laden.replace(', and your errand will wait', '')]);
    t.follow('below');
    // A lead, and no bar.
    expect(t.campaign.offered().some(o => o.id.startsWith('go(') && o.id.endsWith(',t__deep)'))).toBe(true);
    await Pack.walk(t, x => x.where() === 't__v_shop');
    expect([t.where(), Pack.followed(t)]).toEqual(['t__v_shop', 't__below']);
    // There the sale is gold, and not the way back to the errand, which was led from to the counter again (OR-14253).
    expect(t.gold.map(g => [g.command, g.choice === t.glance.acts[0]!.choice])).toEqual([[expect.stringMatching(
      /^sell_(finds|valuable)\(/), true]]);
    await t.perform(t.campaign.offered().find(o => o.schema === 'sell_finds')!.id);
    expect(t.glance.need ?? []).toEqual([]);
    // Said of the sale that eased them, and not of the next thing bought (careful-reader-v3-16, P100; OR-13466).
    expect(t.campaign.history.at(-1)!.perceptions?.map(p => p.text)).toContain('You go easier for what you have set down.');
    await Pack.walk(t, x => x.where() === 't__v_crypt');
    expect([t.where(), Pack.followed(t)]).toEqual(['t__v_crypt', 't__below']);
  });
});
