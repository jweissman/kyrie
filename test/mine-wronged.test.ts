import { describe, expect, it } from 'bun:test';
import type { Tiny } from './support/tiny';
import { TinyWrong } from './support/tiny-wrong';

// The wrong the Delvers' mine does to the village over it (OR-13546, DR-545), by the same door as the cisterns'
// (test/village-wronged) and the barrow's (test/barrow-wronged): the dead are a man short and dig up for one, and a
// crack across the green is wider each morning, until a tag hangs on its hook again. Each step on a small world.
class Mine {
  static readonly wall = 'deep_seal__deep_stair_foot_wall';
  static start(): Promise<Tiny> { return TinyWrong.start(TinyWrong.mine); }
  static names(t: Tiny): string[] { return t.campaign.offered().map(o => o.name); }
  static told(page: string) { return TinyWrong.told(TinyWrong.mine, page); }
  static async tag(t: Tiny): Promise<Tiny> { return TinyWrong.put(t, 'deep_seal').play('miner\'s tag: Take'); }
  static async hung(t: Tiny): Promise<Tiny> {
    return TinyWrong.put(await this.tag(t), 'deep_hall').play('Hang the tag');
  }
  static broken(t: Tiny): Tiny {
    return TinyWrong.set(t, { off: [`state(${this.wall}, standing)`], on: [`state(${this.wall}, broken)`] });
  }
}

describe('the wrong under the village, by the mine', () => {
  it('is seen on the green, and is in the world by an empty hook', async () => {
    const t = await Mine.start();
    expect(Mine.told(await TinyWrong.home(t))).toEqual({ seen: ['amiss'], said: [] });
    expect(t.journey.latest).toContain('Mind the crack. It was a hand wide yesterday.');
    TinyWrong.put(t, 'deep_shaft_bottom');
    await t.play('To the hall');
    expect(t.journey.latest).toContain('One hook is empty.');
  });
  // The three homes a company can come to, each seen, and said once.
  const homes: [string, (t: Tiny) => Promise<Tiny>][] = [
    ['right', t => Mine.hung(t)],
    ['ill', async t => Mine.broken(await Mine.hung(t))],
    ['healed', async t => TinyWrong.put(Mine.broken(await Mine.hung(t)), 'deep_heart').perform('attack(t__deep_keeper)')],
  ];
  it.each(homes)('comes home to the crack %s, and is told so once', async (way, done) => {
    const t = await done(await Mine.start());
    expect(Mine.told(await TinyWrong.home(t))).toEqual({ seen: [way], said: [way] });
    expect(Mine.told(await TinyWrong.home(t)).said).toEqual([]);
  });
  it('comes home without the tag to the digging still going on, and is told so once', async () => {
    const t = TinyWrong.put(await Mine.start(), 'deep_shaft_bottom');
    await t.play('To the hall');
    expect(Mine.told(await TinyWrong.home(t))).toEqual({ seen: ['amiss'], said: ['still'] });
    expect(Mine.told(await TinyWrong.home(t)).said).toEqual([]);
  });
  it('says beforehand what taking a tag off again would cost, and it costs that', async () => {
    const t = await Mine.hung(await Mine.start()), lift = 'Take a tag off the rack, and set the dead digging under Ley';
    expect(t.journey.holds('carries', 'party', 'deep_wanted')).toBe(false);
    await TinyWrong.home(t);
    expect(Mine.names(TinyWrong.put(t, 'deep_hall'))).toContain(lift);
    await t.play(lift);
    expect(Mine.told(await TinyWrong.home(t))).toEqual({ seen: ['amiss'], said: ['amiss'] });
  });
  it('has the one left behind say how the dead rap, and what to look for under the wall', async () => {
    const t = TinyWrong.put(await Mine.start(), 'deep_hall');
    await t.play('To the shaft bottom');
    expect(t.journey.latest).toContain('They rap on the rock for the man they are short, three and then two');
    expect(t.journey.holds('knows', 'party', 'deep_bane')).toBe(true);
  });
  it('has a hand rap back as the tag is taken, and says so there, once', async () => {
    const t = await Mine.tag(await Mine.start());
    expect(t.journey.latest).toContain('Before anyone can stop it, a hand has rapped back.');
    await TinyWrong.put(t, 'deep_hall').play('To the seal');
    expect(t.journey.latest).not.toContain('rapped back');
  });
  it('has the wall taken down from below by that rapping, for whoever has the tag and for nobody else', async () => {
    const rap = 'Rap three and then two on the wall, and have it taken down from below', t = await Mine.start();
    expect(Mine.names(TinyWrong.put(t, 'deep_seal'))).not.toContain(rap);
    await (await Mine.tag(t)).play('Rap three');
    expect(t.journey.holds('state', Mine.wall, 'broken')).toBe(true);
  });
  it('has somebody at home hear it from whoever had the tag, once', async () => {
    const t = await Mine.hung(await Mine.start());
    expect(await TinyWrong.home(t)).toContain('Elara looks hard at you. \'You have been tapping on my sill since you came,\'');
    expect(await TinyWrong.home(t)).not.toContain('tapping');
  });
});
