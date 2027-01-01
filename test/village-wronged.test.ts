import { describe, expect, it } from 'bun:test';
import { DeepPurposes } from '../src/world/deep/deep-purposes';
import { DeepWrong } from '../src/world/deep/deep-wrong';
import { TinyWrong } from './support/tiny-wrong';
import { TinyCrypt } from './support/tiny-crypt';
import type { Tiny } from './support/tiny';

// The wrong the Water-Wardens' cisterns do to the village over them (OR-13493, DR-545): the first tale told of a life
// had no trouble in it that anybody could see, and nobody who asked for the thing it went down for. Each of its steps
// on a small world, by data/generation/deep/mechanisms.kyrt and the `wrong` of the waterworks' own file.
class Wronged {
  // The aims of the crypt and of the deep that are held, by their ids.
  static aims(t: Tiny): string[] {
    return (t.screen.aims ?? []).map(a => a.id.replace('t__', '')).filter(a => /^(deep|v_crypt)_/.test(a)).sort();
  }
  // The crypt's rat killed, and the company come up from it into the church.
  static async quiet(t: Tiny): Promise<Tiny> {
    await TinyWrong.put(t, 'v_crypt_bones').perform(`attack(${TinyCrypt.foe})`);
    return TinyWrong.put(t, 'v_crypt').play('Up to the church');
  }
  static key(t: Tiny): Promise<Tiny> { return TinyWrong.put(t, 'deep_deep_gate').play('Take'); }
  static gate(t: Tiny, is: string): Tiny { return this.turned(t, 'deep_race_head_gate', ['open', 'shut'], is); }
  static seal(t: Tiny, is: string): Tiny {
    return this.turned(t, 'deep_deep_gate__deep_landing_wall', ['standing', 'broken'], is);
  }
  static turned(t: Tiny, thing: string, states: string[], is: string): Tiny {
    return TinyWrong.set(t, { off: states.filter(s => s !== is).map(s => `state(${thing}, ${s})`),
      on: [`state(${thing}, ${is})`] });
  }
  // What the page tells as the company comes out of the church onto the green.
  static async home(t: Tiny): Promise<string> {
    await TinyWrong.put(t, 'v_shrine').play('To the green');
    return t.journey.latest;
  }
}

describe('the wrong under the village', () => {
  it('is seen on the green, and somebody there says since when', async () => {
    const t = await TinyWrong.start();
    await t.play('To the green');
    expect(t.journey.latest).toContain('The well at Ley is dry.');
    expect(t.journey.latest).toContain('says Hob. \'The well has been dry since harvest.\'');
  });
  it('is asked for once, by whoever keeps the church, when the crypt is quiet, and no sooner', async () => {
    const t = await TinyWrong.start();
    await t.play('To the green', 'To the church');
    expect([t.journey.latest.includes('master key'), t.journey.holds('v_asked')]).toEqual([false, false]);
    await Wronged.quiet(t);
    expect(t.journey.latest).toContain('Find the Wardens\' master key down there, and turn the springs home.');
    expect(t.journey.holds('knows', 'party', 'v_crypt_quiet')).toBe(true);
    await t.play('To the green', 'To the church');
    expect(t.journey.latest).not.toContain('master key');
  });
  it('is asked for as well of a company that sent the beast off and did not kill it', async () => {
    const t = TinyWrong.set(TinyWrong.put(await TinyWrong.start(), 'v_crypt_vault'),
      { off: ['at(v_crypt_foe, v_crypt_bones)'], on: ['quit(v_crypt_foe)', 'been(party, v_crypt_vault)'] });
    expect(Wronged.aims(t)).toContain('v_crypt_tell');
    await TinyWrong.put(t, 'v_crypt').play('Up to the church');
    expect([t.journey.latest.includes('turn the springs home'), Wronged.aims(t).includes('deep_thing')]).toEqual([true, true]);
  });
  // Taken up, the founder's silver had put the telling out of every list, and nothing said that it was owed (OR-14160).
  it('is still to be told of with the founder\'s silver in hand, and the silver sold next', async () => {
    const t = TinyWrong.set(TinyWrong.put(await TinyWrong.start(), 'v_crypt_vault'),
      { off: ['at(v_crypt_foe, v_crypt_bones)', 'unlit(v_crypt_vault)'], on: ['quit(v_crypt_foe)', 'been(party, v_crypt_vault)'] });
    t.follow('v_crypt_tell');
    await t.perform(t.campaign.offered().find(o => o.schema === 'take_pile')!.id);
    const followed = () => t.campaign.following?.id;
    expect([Wronged.aims(t), followed()]).toEqual([['v_crypt_sell', 'v_crypt_tell'], 't__v_crypt_tell']);
    await TinyWrong.put(t, 'v_crypt').play('Up to the church');
    expect([Wronged.aims(t).includes('v_crypt_tell'), followed()]).toEqual([false, 't__v_crypt_sell']);
  });
  it('is the aim of a company that stole past the beast to the vault, who has nobody to thank it', async () => {
    const t = TinyWrong.set(TinyWrong.put(await TinyWrong.start(), 'v_crypt_vault'), { on: ['been(party, v_crypt_vault)'] });
    expect(Wronged.aims(t)).toContain('deep_cause');
  });
  it('is the aim of whoever is asked: the thing, the works, and the well', async () => {
    const t = await Wronged.quiet(await TinyWrong.start());
    expect(Wronged.aims(t)).toContain('deep_thing');
    expect(Wronged.aims(await Wronged.key(t))).toContain('deep_mend');
    expect(Wronged.aims(Wronged.gate(t, 'shut'))).toContain('deep_homeward');
    await Wronged.home(t);
    expect(Wronged.aims(t)).toContain('deep_under');
  });
  it('is met from below by whoever goes straight on through the vault, and leads to the same thing', async () => {
    const t = await TinyWrong.start();
    expect(Wronged.aims(TinyWrong.put(t, 'deep'))).toEqual(['deep_cause']);
    await t.play('To the race head');
    expect([t.journey.latest.includes('The water goes roaring away past it'), Wronged.aims(t)]).toEqual([true, ['deep_thing']]);
  });
  it('is turned back by the key and nothing else, which also opens the way up', async () => {
    const t = await TinyWrong.start(), able = (what: string) => t.campaign.offered().some(o => o.id.includes(what));
    TinyWrong.put(t, 'deep_race_head');
    expect(able('race_head_gate_shut')).toBe(false);
    await Wronged.key(t);
    TinyWrong.put(t, 'deep_race_head');
    expect(able('race_head_gate_shut')).toBe(true);
    TinyWrong.put(t, 'deep_stair_foot');
    expect(able('deep_back')).toBe(true);
  });
  it('is known in the great wheel, whether it pumps or stands', async () => {
    const t = Wronged.gate(await TinyWrong.start(), 'open');
    const told = async (is: string): Promise<string> => {
      await TinyWrong.put(Wronged.turned(t, 'deep_pump_chain', ['slack', 'engaged'], is), 'deep_stair_foot').play('To the pump');
      return t.journey.latest;
    };
    expect(await told('engaged')).toContain('There is no water for the well at Ley');
    expect(await told('slack')).toContain('The springs of Ley pour down the race');
  });
  it('is warned of at the last gate in plain letters, before the plate can be pulled, and once', async () => {
    const t = await TinyWrong.start();
    TinyWrong.set(TinyWrong.put(t, 'deep_pump'), { off: ['unlit(deep_deep_gate)'] });
    await t.play('To the deep gate');
    expect(t.journey.latest).toContain('\'Brann went in to it.');
    await t.play('To the pump', 'To the deep gate');
    expect(t.journey.latest).not.toContain('Brann');
  });
  // What the company did below, seen in the well and said by the healer who drank worst of it.
  it('comes home to the well as the two gates were left', async () => {
    const t = await TinyWrong.start(), { signs, home: said } = DeepPurposes.of('water')!.wrong!;
    const says = (page: string, key: keyof typeof signs) => page.includes(signs[key].replaceAll('{town}', 'Ley'))
      && page.includes(said[key].split(' says')[0]!);
    Wronged.gate(t, 'shut');
    expect(says(await Wronged.home(t), 'right')).toBe(true);
    Wronged.seal(t, 'broken');
    expect(says(await Wronged.home(t), 'ill')).toBe(true);
    Wronged.seal(t, 'standing');
    expect(await Wronged.home(t)).toContain(signs.right);
    Wronged.gate(t, 'open');
    expect(says(await Wronged.home(t), 'amiss')).toBe(true);
    await TinyWrong.put(Wronged.gate(t, 'shut'), 'deep_heart').perform('attack(t__deep_keeper)');
    expect(says(await Wronged.home(t), 'healed')).toBe(true);
  });
  it('says at the sluice what turning it down the race again would cost', async () => {
    const t = await TinyWrong.start();
    TinyWrong.put(Wronged.gate(t, 'shut'), 'deep_race_head');
    expect(t.campaign.offered().map(o => o.name)).toContain('Turn the springs down the race again, and dry the well at Ley');
  });
  it('is written for a deep place whose own file has one, and no other', () => {
    expect(DeepPurposes.order.filter(a => DeepPurposes.of(a)!.wrong)).toEqual(['deep', 'bone', 'water']);
    expect(DeepWrong.dress(DeepPurposes.of('stone')!, 'Ley')).toBe(DeepPurposes.of('stone')!);
  });
});
