import { describe, expect, it } from 'bun:test';
import type { CreatureStore } from '../src/creature-store';
import { DeepPurposes } from '../src/world/deep/deep-purposes';
import type { Tiny } from './support/tiny';
import { HomeTown } from './support/home-town';
import { TinyWrong } from './support/tiny-wrong';

// The wrong the Barrow-Kin's barrow does to the village over it (OR-13493, DR-545), by the same door as the cisterns'
// (test/village-wronged), and two beats the tales had lacked: what is met on the way down matters at the last gate, and
// somebody at home sees what the deep did to one of the travellers. Each of its steps on a small world.
class Barrow {
  static readonly said = DeepPurposes.of('bone')!.wrong!;
  static readonly wall = 'deep_kings_door__deep_guard_room_wall';
  static start(callings?: string[]): Promise<Tiny> { return TinyWrong.start(TinyWrong.barrow, callings); }
  static names(t: Tiny): string[] { return t.campaign.offered().map(o => o.name); }
  // The horn taken up at the king's door, and laid back in its hand.
  static async horn(t: Tiny): Promise<Tiny> { return TinyWrong.put(t, 'deep_kings_door').play('the king\'s horn: Take'); }
  static async laid(t: Tiny): Promise<Tiny> {
    return TinyWrong.put(await this.horn(t), 'deep_chamber').play('Lay the king');
  }
  static broken(t: Tiny): Tiny {
    return TinyWrong.set(t, { off: [`state(${this.wall}, standing)`], on: [`state(${this.wall}, broken)`] });
  }
  static async home(t: Tiny): Promise<string> {
    await TinyWrong.put(t, 'v_shrine').play('To the green');
    return t.journey.latest;
  }
  static slain(t: Tiny, who: number): void {
    const { creatures: store } = t.campaign as unknown as { creatures: CreatureStore };
    const lease = store.acquire([...t.campaign.readout.partyIds]);
    lease.creatures[who]!.state.conditions.push({ id: 'slain', remaining: 1, clock: 'until-removed' });
    try { lease.commit(lease.creatures); } finally { lease.release(); }
    t.campaign.refreshProjection();
  }
  static line(said: string): string { return said.replaceAll('{town}', 'Ley').replaceAll('{wild}', 'the old woods'); }
  // Which way the village is told to be: the headstones as they are seen, and the healer's word for it.
  static told(page: string): { seen: string[]; said: string[] } {
    const { signs, home } = this.said;
    return { seen: Object.entries(signs).filter(([, x]) => page.includes(this.line(x))).map(([k]) => k),
      said: Object.entries(home).filter(([, x]) => page.includes(x.split(' says')[0]!)).map(([k]) => k) };
  }
}

describe('the wrong under the village, by the barrow', () => {
  it('is seen on the green, and is in the world by an empty hand', async () => {
    const t = await Barrow.start();
    expect(Barrow.told(await Barrow.home(t))).toEqual({ seen: ['amiss'], said: [] });
    expect(t.journey.latest).toContain('Those headstones turned in a night.');
    TinyWrong.put(t, 'deep_back_stone');
    await t.play('To the chamber');
    expect(t.journey.latest).toContain('The stone hand is empty.');
  });
  // The three homes a company can come to, and the one it comes to with nothing done: each seen, and said once.
  const homes: [string, (t: Tiny) => Promise<Tiny>][] = [
    ['right', t => Barrow.laid(t)],
    ['ill', async t => Barrow.broken(await Barrow.laid(t))],
    ['healed', async t => TinyWrong.put(Barrow.broken(await Barrow.laid(t)), 'deep_heart').perform('attack(t__deep_keeper)')],
  ];
  it.each(homes)('comes home to the headstones %s, and is told so once', async (way, done) => {
    const t = await done(await Barrow.start());
    expect(Barrow.told(await Barrow.home(t))).toEqual({ seen: [way], said: [way] });
    expect(Barrow.told(await Barrow.home(t)).said).toEqual([]);
  });
  it('comes home without the horn to headstones still turned, and is told so once', async () => {
    const t = TinyWrong.put(await Barrow.start(), 'deep_back_stone');
    await t.play('To the chamber');
    expect(Barrow.told(await Barrow.home(t))).toEqual({ seen: ['amiss'], said: ['still'] });
    expect(Barrow.told(await Barrow.home(t)).said).toEqual([]);
  });
  it('is mended by the horn, which stays in the hand it is laid in', async () => {
    const t = await Barrow.start();
    expect(Barrow.names(TinyWrong.put(t, 'deep_chamber'))).not.toContain('Lay the king\'s horn back in the stone hand');
    await Barrow.laid(t);
    expect([t.journey.holds('state', 'deep_chamber_hand', 'laid'), t.journey.holds('carries', 'party', 'deep_wanted')])
      .toEqual([true, false]);
  });
  it('says beforehand what taking the horn out again would cost, and it costs that', async () => {
    const t = await Barrow.laid(await Barrow.start()), lift = 'Take the king\'s horn out of the stone hand, and turn every headstone at Ley';
    await Barrow.home(t);
    expect(Barrow.names(TinyWrong.put(t, 'deep_chamber'))).toContain(lift);
    await t.play(lift);
    expect(t.journey.holds('at', 'deep_wanted', 'deep_chamber')).toBe(true);
    expect(Barrow.told(await Barrow.home(t))).toEqual({ seen: ['amiss'], said: ['amiss'] });
  });
  it('has the one left behind say what was done, and what to carry to the last gate', async () => {
    const t = TinyWrong.put(await Barrow.start(), 'deep_embalmers');
    await t.play('To the stair foot');
    expect(t.journey.latest).toContain('\'It was we who carried off the old king\'s horn,\' says Herward.');
    expect(t.journey.holds('knows', 'party', 'deep_bane')).toBe(true);
  });
  it('keeps the king\'s men behind the last gate for whoever brings the jar to it, and for nobody else', async () => {
    const men = async (jar: boolean) => {
      const t = TinyWrong.put(await Barrow.start(), 'deep_embalmers');
      if (jar) { await t.play('Take'); }
      await t.play('To the kings door');
      const said = t.journey.latest.includes('feet go back from the door');
      await TinyWrong.put(Barrow.broken(t), 'v_green').play('=160');
      return [said, t.journey.holds('at', 'deep_men', 'deep_kings_door')];
    };
    expect([await men(true), await men(false)]).toEqual([[true, false], [false, true]]);
  });
  it('lets the horn break the last gate, for a company with nothing else to', async () => {
    const t = await (await Barrow.horn(await Barrow.start())).play('Blow the king');
    expect(t.journey.holds('state', Barrow.wall, 'broken')).toBe(true);
  });
  it('has somebody at home see what the deep did to one of the company, once, and tells nobody of it below', async () => {
    const t = await Barrow.laid(await Barrow.start());
    expect(t.journey.latest).not.toContain('white');
    expect(await Barrow.home(t)).toContain('Elara carries a lamp over to you. \'Your hair has gone white,\'');
    expect(await Barrow.home(t)).not.toContain('white');
  });
  it('leaves the hair of whoever has the jar beside them as it was, and that is seen at home too', async () => {
    const t = TinyWrong.put(await Barrow.start(), 'deep_embalmers');
    await Barrow.laid(await t.play('Take'));
    const page = await Barrow.home(t);
    expect([page.includes('Not one white hair'), page.includes('gone white')]).toEqual([true, false]);
  });
  it('has them see one sorely hurt, or one who did not come back, before the hair of whoever is whole', async () => {
    const home = async (share: number, slain = false) => {
      const t = HomeTown.hurt(await Barrow.laid(await Barrow.start(['warrior', 'thief'])), share);
      if (slain) { Barrow.slain(t, 1); }
      return Barrow.home(t);
    };
    const [hurt, dead] = [await home(0.2), await home(0, true)];
    expect(hurt).toContain('Elara takes one look at Ash and pulls back the curtain from the cot.');
    expect(dead).toContain('Elara sets out a bowl for each of you, and takes one of them back.');
    expect([hurt, dead].some(x => x.includes('white'))).toBe(false);
  });
});
