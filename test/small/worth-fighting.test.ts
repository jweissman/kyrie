import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { Stakes } from '../../src/process';
import { FightShown } from '../../src/ui/fight-shown';
import { KyrTemplates } from '../../src/world/kyr-template';
import { RegionMeetings } from '../../src/world/region-meetings';
import { RegionRovers } from '../../src/world/region-rovers';
import { TinyWrong } from '../support/tiny-wrong';
import { TinyCrypt } from '../support/tiny-crypt';
import { Tiny } from '../support/tiny';
import type { Battle } from '../../src/battle';
import { Content } from '../../src/content';

// What makes a fight worth putting to a player (DR-547, OR-13520): it can cost something that matters here; something
// wanted is behind it; it is not alone; it has a way of its own to be met. Two of the four, or it is told in a line.
const den = (more = '', numbers = 1) => `
  Place hall "the hall" is room. Place den "the den" is room.
  Passage arch "the arch" is doorway between hall and den taking 1 minute.
  Person gang "the wolf" at den { Role "a wolf". Species wolf. Numbers ${numbers}. Temperament territorial. Lair den.
    Warns "It lifts its lip.". }
  ${more} Company party "You" of 1 at hall. Goal false.`;
const beast = 'Initially Assert bandSort(gang, sort_beast).', fed = `${beast} Initially Set quantity(party, rations) to 1.`;
class Worth {
  static start(kyr: string, classId = 'mage') {
    return Tiny.start(kyr, { horizon: ['inhabitants', 'needs', 'conflict', 'belongings', 'roles'], party: [{ name: 'Wren', raceId: 'human', classId }] });
  }
  static food(t: Tiny) { return t.campaign.offered().find(o => o.schema === 'throw_food'); }
  static holds(t: Tiny, name: string, ...of: string[]) { return t.world.test(ModuleWriter.call(name, ...of)); }
  static rations(t: Tiny) { return t.world.number(ModuleWriter.call('quantity', 'party', 'rations')); }
  // Down among the bones, before the foe.
  static async bones(foe: string, classId = 'warrior') {
    const t = await TinyCrypt.start({ foe }, [classId], `${TinyCrypt.errand}
  Initially Set quantity(party, rations) to 1.`);
    await t.play('To the green'); await t.perform('go(t__v_shrine_door,t__v_shrine)');
    await t.perform('go(t__v_crypt_stair,t__v_crypt)'); await t.perform('go(t__v_crypt_arch,t__v_crypt_bones)');
    return t;
  }
}
describe('a fight worth having', () => {
  it('is any the first way down has for a company, whichever of its foes is there', async () => {
    const few: string[] = [];
    for (const foe of TinyCrypt.options('foe')) {
      const { campaign } = await TinyCrypt.start({ foe }, ['warrior'], TinyCrypt.errand);
      const has = Stakes.of(campaign, TinyCrypt.foe, 1);
      if (has.length < Stakes.least) { few.push(`${foe}: ${has.join(', ') || 'nothing'}`); }
    }
    expect(few).toEqual([]);
  });
  // Whether it is put to them, however it is reckoned: one that could go against them always is.
  it('is one with two of the four, and one that could be the end of the company', async () => {
    const said: Record<string, boolean[]> = {};
    for (const [named, kyr] of Object.entries({ alone: den(), way: den(beast), pack: den('', 2) })) {
      const { campaign } = await Worth.start(kyr, 'warrior');
      const foes = campaign.readout.inhabitants.t__gang!.map(id => new Content(id).creature('wolf', id, 'goblins', 1));
      const battle = { state: { combatants: foes } } as unknown as Battle;
      said[named] = (['slight', 'fair', 'hard'] as const).map(d => FightShown.of(campaign, battle, d));
    }
    expect(said).toEqual({ alone: [false, false, true], way: [false, true, true], pack: [false, true, true] });
  });
});
describe('food thrown to a beast', () => {
  it('costs a day\'s, and is a sure way by it, with no blow struck and nobody paid for a victory', async () => {
    const t = await Worth.start(den(fed));
    await t.perform('go(t__arch,t__den)');
    await t.perform(Worth.food(t)!.id);
    expect([Worth.rations(t), Worth.holds(t, 'tolerates', 't__gang', 'party'), Worth.holds(t, 'overcome', 't__gang', 'party')])
      .toEqual([0, true, false]);
    expect(Worth.food(t)).toBeUndefined();
  });
  it('is not offered with none to throw, or to what is no beast', async () => {
    for (const more of [beast, fed.replace(beast, '')]) {
      const t = await Worth.start(den(more));
      await t.perform('go(t__arch,t__den)');
      expect([more, Worth.food(t)?.id]).toEqual([more, undefined]);
    }
  });
});
describe('the beast in the crypt', () => {
  // Come up into the church from the vault, past whatever is or is not among the bones.
  const up = async (t: Tiny) => {
    await TinyWrong.put(t, 'v_crypt').play('Up to the church');
    return t.journey.latest;
  };
  const beaten = (t: Tiny) => TinyWrong.set(t, { on: ['been(party, v_crypt_vault)'], off: [] });
  it('fed, is there still, and whoever keeps the church says so', async () => {
    const t = beaten(await Worth.bones('rat'));
    await t.perform(Worth.food(t)!.id);
    expect(await up(t)).toContain('I still have my lodger');
  });
  it('sent off by a calling, leaves its bed and what it had, and is thanked for as if it were killed', async () => {
    const t = beaten(await Worth.bones('owl'));
    TinyWrong.set(t, { on: ['quit(v_crypt_foe)'], off: ['at(v_crypt_foe, v_crypt_bones)'] });
    const told = await up(t);
    expect([told.includes('back in their rows'), told.includes('lodger')]).toEqual([true, false]);
    expect(Worth.holds(t, 'at', 't__v_crypt_lost', 't__v_crypt_bones')).toBe(true);
  });
  // In the dark every fight had been said to leave a company "not unhurt": what the place lays on a fighter was read as
  // harm come out of it (OR-13505).
  it('is said to hurt a company in the dark only where it would', async () => {
    const { screen } = await Worth.bones('beetle');
    expect(screen.people.find(p => p.id === TinyCrypt.foe)?.reckoning).toMatchObject({ danger: 'slight' });
  });
});
describe('what is met on the roads', () => {
  it('has a way past it but a blow, if it is a beast or one of the dead', () => {
    const met = [...RegionMeetings.template.sections, ...RegionRovers.template.sections]
      .filter(s => /Species (?!wisp)\w+\. .*Temperament/.test(s.lines.join(' ')));
    expect(met.length).toBeGreaterThan(4);
    expect(met.filter(s => !/bandSort\(/.test(s.lines.join(' '))).map(s => `${s.group} ${s.option}`)).toEqual([]);
  });
  // The pack in the bracken had been got at over the boar's dead body alone.
  it('lets whoever feeds the boar at what lies behind it', async () => {
    const of = (group: string, option?: string) => RegionMeetings.template.sections
      .find(s => s.group === group && (!option || s.option === option))!.lines;
    const t = await Worth.start(`Place road "the road" is room outdoors. Place wood "the wood" is room outdoors.
  Passage ride "the ride" is path between road and wood taking 5 minutes.
  ${KyrTemplates.fill([...of('country'), ...of('wood', 'boar')], { m: 'm', tract: 'wood' }).join('\n  ')}
  Initially Set quantity(party, rations) to 1. Company party "You" of 1 at road. Goal false.`);
    await t.perform('go(t__ride,t__wood)');
    const pack = () => t.campaign.offered().some(o => o.id.includes('m_pack_open'));
    const before = pack();
    await t.perform(Worth.food(t)!.id);
    expect([before, pack()]).toEqual([false, true]);
  });
});
