import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { ColdHouses } from '../src/world/cold-houses';
import { ModuleSource } from '../src/world/kyr-values';
import { TownNatures } from '../src/world/town-natures';
import { CompanyLodging } from '../src/presentation/company-lodging';
import { RefusalReading } from '../src/presentation/refusal-reading';
import { MenuTree } from '../src/frame/menu-tree';
import type { Frame } from '../src/creation/protocol';
import { LevelEarned } from './support/level-earned';
import { Tiny } from './support/tiny';
import undertown from '../data/generation/town/undertown.kyrt' with { type: 'text' };

// Whoever keeps an inn or a shop and will not deal with a company for what it is (OR-11386): said as it comes in, the
// reason given on what is refused, and mended by coin, by work, or by what that calling notices in the house.
class Cold {
  static async at(role: string, nature: string,
    of: { classId?: string; gold?: number; more?: string; after?: string } = {}): Promise<Tiny> {
    const talk = role === 'innkeeper' ? 'inn_talk' : 'shop_talk';
    const rules = ModuleSource.text(ModuleSource.written(() => ColdHouses.write(role, nature, { k: 'finnan', room: 'house' })));
    const t = await Tiny.start(`
      Place lane "the lane" is room outdoors.
      Place house "the house" is room indoors.
      Passage door "the door" is doorway between lane and house taking 1 minute.
      Company party "You" of 1 at lane.
      Person finnan "Finnan" at house { Role "a keeper". Peaceable. Pronouns he. Sells lamp_oil for 1 coin from 6.
        Offers lodging "a bed" for 1 coin. }
      Initially Assert hearsTalk(finnan, lane, ${talk}). Initially Set quantity(party, gold) to ${of.gold ?? 9}. ${of.more ?? ''}
      ${rules.join('\n')}
      ${of.after ?? ''}
      Goal false.`, { horizon: ['roles', 'station'],
      party: [{ name: 'Averil', raceId: 'human', classId: of.classId ?? 'thief', level: 1 }] });
    await t.perform(this.row(t, 'go(')!);
    return t;
  }
  static row(t: Tiny, act: string): string | undefined {
    return t.session.campaign.offered().find(o => o.id.startsWith(act))?.id;
  }
  // His talk as the page asks it, or the trade of it.
  static talk(t: Tiny, trading: boolean) {
    const frame = MenuTree.framed({ screen: t.screen, leaf: t.leaf } as Frame) as Frame;
    return MenuTree.question(frame, { kind: 'talk', page: 0, with: 't__finnan', trading }, undefined,
      t.session.campaign).talk!;
  }
  // What the trade says over his counter, and whether any of it can be had.
  static counter(t: Tiny): { refused?: string; had: boolean } {
    const q = this.talk(t, true);
    return { ...q.refused ? { refused: q.refused } : {},
      had: q.rows.some(r => r.priced && [r, ...r.children ?? []].some(x => x.command)) };
  }
  static served(t: Tiny): boolean { return !!this.row(t, 'take_lodging('); }
  static holds(t: Tiny, name: string): boolean { return t.world.test(ModuleWriter.call(name, 't__finnan', 'party')); }
  // Who is turned away, of the six callings and the two stations, by one row.
  static async turned(role: string, nature: string): Promise<string[]> {
    const out: string[] = [];
    for (const classId of ['warrior', 'mage', 'thief', 'cleric', 'monk', 'ranger']) {
      if (this.holds(await this.at(role, nature, { classId }), 'refusesService')) { out.push(classId); }
    }
    for (const station of ['commoner', 'aristocrat']) {
      const more = `Initially Assert stationOf(party, station_${station}).`;
      const classId = out.includes('thief') ? 'mage' : 'thief';
      if (this.holds(await this.at(role, nature, { classId, more }), 'refusesService')) { out.push(station); }
    }
    return out;
  }
}
describe('a house that is cold to what somebody is', () => {
  it('serves nobody of that calling, with why, and everybody else', async () => {
    const thief = await Cold.at('innkeeper', 'guardian'), mage = await Cold.at('innkeeper', 'guardian', { classId: 'mage' });
    expect([Cold.served(thief), Cold.served(mage)]).toEqual([false, true]);
    const why = 'The last thief under Finnan\'s roof left by the window, with the spoons.';
    expect((thief.leaf.exchange?.lines ?? []).map(l => l.text).join(' ')).toContain(`‘Not you,’ says Finnan, and goes on wiping down the counter. ${why.replace('\'', '’')}`);
    const refused = RefusalReading.read(thief.session.campaign);
    expect(refused.length).toBeGreaterThan(0);
    // That he refuses goes first, for his reason is only what he has against her calling (OR-14240).
    const said = `Finnan will not serve you. ${why}`;
    expect(new Set(refused.map(r => RefusalReading.why(thief.session.campaign, r)))).toEqual(new Set([said]));
    expect(Cold.row(mage, 'pay_last(')).toBeUndefined();
    // Said once over his counter too: its rows had stood shut with their prices, as if for sale (25 December).
    expect([Cold.counter(thief), Cold.counter(mage)]).toEqual([{ refused: said, had: false }, { had: true }]);
  });
  it('is brought round by coin, by work, or by what the calling notices there, and stays so', async () => {
    for (const act of ['pay_last(', 'carry_water(', 'show_wrong(']) {
      const t = await Cold.at('innkeeper', 'guardian');
      await t.perform(Cold.row(t, act)!);
      expect([act, Cold.holds(t, 'refusesService'), Cold.holds(t, 'acquainted')]).toEqual([act, false, true]);
      await t.perform(Cold.row(t, 'go(')!);
      await t.perform(Cold.row(t, 'go(')!);
      expect([act, Cold.holds(t, 'refusesService'), !!Cold.row(t, 'pay_last(')]).toEqual([act, false, false]);
    }
    const poor = await Cold.at('innkeeper', 'guardian', { gold: 2 });
    expect([!!Cold.row(poor, 'pay_last('), !!Cold.row(poor, 'carry_water(')]).toEqual([false, true]);
  });
  // The coin and the work had been two rows of what is said to a keeper of the village (OR-13406).
  it('is brought round over its counter, and not among what is said to its keeper', async () => {
    const t = await Cold.at('innkeeper', 'guardian');
    const [said, had] = [false, true].map(trading => Cold.talk(t, trading).rows.map(r => r.does ?? r.id)) as string[][];
    expect([said!.filter(r => /pay_last|carry_water/.test(r)), said!.includes('talk:trade')]).toEqual([[], true]);
    expect(had).toEqual(expect.arrayContaining(['pay_last', 'carry_water']));
  });
  // The page had led a warrior in from the green for a bed nine times over, where no bed is let to a warrior, and out
  // again (OR-11777): what brings the keeper round is the step to it, first what their own calling notices there. (The
  // act names the keeper first since OR-12765, as its row does: "Tell Finnan the lock has been picked at".)
  it('is led to for a bed by what brings its keeper round, and is let alone where nothing would', async () => {
    // Weary, or for a level earned, by day: kite's warrior went in and out for hers seven times (OR-11713).
    for (const weary of [true, false]) {
      const t = await Cold.at('innkeeper', 'guardian', weary ? { more: 'Initially Assert weary(party).' } : {});
      if (!weary) { LevelEarned.by(t.campaign); }
      const lead = () => t.look(true).glance.acts[0]!;
      expect([t.screen.expedition.daylight, lead().label, lead().for])
        .toEqual(['day', 'Talk to Finnan about a bed', 'show_wrong(t__finnan,eye_lock)']);
      await t.perform(Cold.row(t, 'show_wrong(')!);
      expect([lead().label, lead().command]).toEqual(['Take a bed from Finnan, on the house', expect.stringMatching(/^take_lodging/)]);
      await t.perform(lead().command!);
      expect([t.screen.party[0]!.toward?.ready ?? false, !!t.screen.expedition.weary]).toEqual([false, false]);
    }
    const payable = async (classId: string, more = '') => CompanyLodging.payable((await Cold.at('innkeeper', 'guardian',
      { classId, more })).campaign);
    expect([await payable('mage'), await payable('thief'), await payable('mage', 'Initially Assert refusesService(finnan, party).')])
      .toEqual([true, true, false]);
  });
  it('was never cold to somebody it knows, nor turns away a company that has been turned away elsewhere', async () => {
    for (const more of ['acquainted(finnan, party)', 'turnedAway(party)']) {
      const t = await Cold.at('innkeeper', 'guardian', { more: `Initially Assert ${more}.` });
      expect([more, Cold.holds(t, 'refusesService')]).toEqual([more, false]);
    }
  });
  // "'Not you,' says Sable", and in the same breath "'Sit,' says Sable, and pulls out a chair" (OR-12175). The chair is
  // the undertown's line, written after the settlement's as it is in a country.
  it('pulls out no chair for a hurt company it will not deal with, till it is brought round', async () => {
    const chair = undertown.split('\n').find(l => l.includes('_u_hurt_talk '))!.replaceAll('{t}_innkeeper', 'finnan')
      .replaceAll('{innkeeperat}', 'house').replaceAll('{t}', 'yarn').replace('needsCare(?m)', 'hurt(?m)');
    const hurt = `Relation yarn_u_hurt_told(). Query hurt(m: member) means memberOf(m, party). ${chair}`;
    const t = await Cold.at('innkeeper', 'guardian', { after: hurt }), told = () => JSON.stringify(t.leaf);
    expect([told().includes('Not you'), told().includes('pulls out a chair')]).toEqual([true, false]);
    await t.perform(Cold.row(t, 'show_wrong(')!);
    expect(told()).toContain('pulls out a chair');
    const mage = await Cold.at('innkeeper', 'guardian', { classId: 'mage', after: hurt });
    expect(JSON.stringify(mage.leaf)).toContain('pulls out a chair');
  });
  it('is met by every calling and both stations, in some towns and not in most', async () => {
    const met: Record<string, number> = {}, towns = 400;
    for (const [role, natures] of Object.entries({ innkeeper: ['guardian', 'artisan', 'idealist', 'rational'],
      merchant: ['guardian', 'artisan', 'rational', 'idealist'] })) {
      const drawn = Array.from({ length: towns }, (_, i) => TownNatures.of(`town${i}_${role}:nature`, role).nature);
      for (const nature of natures) {
        for (const who of await Cold.turned(role, nature)) {
          met[who] = (met[who] ?? 0) + drawn.filter(n => n === nature).length / towns;
        }
      }
    }
    expect(Object.keys(met).sort()).toEqual(['aristocrat', 'cleric', 'commoner', 'mage', 'monk', 'ranger', 'thief', 'warrior']);
    expect(Object.entries(met).filter(([, share]) => share < 0.05 || share > 0.6)).toEqual([]);
  }, 30000);
});
