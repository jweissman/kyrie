import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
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
class Worth {
  static start(kyr: string) {
    return Tiny.start(kyr, { horizon: ['inhabitants', 'needs', 'conflict', 'belongings', 'roles'],
      party: [{ name: 'Wren', raceId: 'human', classId: 'mage' }] });
  }
  private static of(group: string, option?: string): string[] {
    return RegionMeetings.template.sections.find(s => s.group === group && (!option || s.option === option))!.lines;
  }
  // A wolf in its den, and the meetings' boar in the wood off the hall; two days' food in the pack.
  static readonly den = `Place wood "the wood" is room outdoors.
  Passage ride "the ride" is path between hall and wood taking 5 minutes.
  ${KyrTemplates.fill([...this.of('country'), ...this.of('wood', 'boar')], { m: 'm', tract: 'wood' }).join('\n  ')}
  Place hall "the hall" is room. Place den "the den" is room.
  Passage arch "the arch" is doorway between hall and den taking 1 minute.
  Person gang "the wolf" at den { Role "a wolf". Species wolf. Numbers 1. Temperament territorial. Lair den.
    Warns "It lifts its lip.". }
  Initially Assert bandSort(gang, sort_beast). Initially Set quantity(party, rations) to 2.
  Company party "You" of 1 at hall. Goal false.`;
  static beast(t: Tiny, is: boolean): Tiny {
    return TinyWrong.set(t, { [is ? 'on' : 'off']: ['bandSort(gang, sort_beast)'] });
  }
  static food(t: Tiny) { return t.campaign.offered().find(o => o.schema === 'throw_food'); }
  static holds(t: Tiny, name: string, ...of: string[]) { return t.world.test(ModuleWriter.call(name, ...of)); }
}
describe('a fight worth having', () => {
  let life: Promise<Tiny> | undefined;
  const wolf = () => life ??= Worth.start(Worth.den);
  // "Why is there a fight versus a single beetle?" (the owner, 29 December): one alone, with nothing behind it and no
  // way to be met but a blow, is told in a line. One that could go against the company is always put to it.
  it('is one with two of the four, and one that could be the end of the company', async () => {
    const t = await wolf(), said: Record<string, boolean[]> = {};
    for (const [named, sorted, count] of [['alone', false, 1], ['pack', false, 2], ['way', true, 1]] as const) {
      const { campaign } = Worth.beast(t, sorted), [id] = campaign.readout.inhabitants.t__gang!;
      const combatants = Array.from({ length: count }, () => new Content(id!).creature('wolf', id!, 'goblins', 1));
      said[named] = (['slight', 'fair', 'hard'] as const)
        .map(d => FightShown.of(campaign, { state: { combatants } } as unknown as Battle, d));
    }
    expect(said).toEqual({ alone: [false, false, true], pack: [false, true, true], way: [false, true, true] });
  });
  it('is gone by for a day\'s food, if it is with a beast and there is food to throw: no blow, and no victory', async () => {
    const t = await wolf();
    await t.perform('go(t__arch,t__den)');
    expect(Worth.food(Worth.beast(t, false))).toBeUndefined();
    await t.perform(Worth.food(Worth.beast(t, true))!.id);
    expect([t.world.number(ModuleWriter.call('quantity', 'party', 'rations')),
      Worth.holds(t, 'tolerates', 't__gang', 'party'), Worth.holds(t, 'overcome', 't__gang', 'party')]).toEqual([1, true, false]);
  });
  // The pack in the bracken had been got at over the boar's dead body alone.
  it('lets whoever feeds the boar at what lies behind it, and is no way past with no food left', async () => {
    const t = await wolf(), pack = () => t.campaign.offered().some(o => o.id.includes('m_pack_open'));
    await t.perform('go(t__arch,t__hall)'); await t.perform('go(t__ride,t__wood)');
    const before = pack();
    await t.perform(Worth.food(t)!.id);
    expect([before, pack()]).toEqual([false, true]);
    TinyWrong.set(t, { on: ['warned(m_boar, party)'], off: ['tolerates(m_boar, party)'] });
    expect(Worth.food(t)).toBeUndefined();
  });
});
describe('the beast in the crypt', () => {
  let down: Promise<Tiny> | undefined;
  // Down among the bones, before the church's dead cat, with a day's food and no light.
  const bones = () => down ??= TinyCrypt.start({ foe: 'cat' }, ['warrior'], `${TinyCrypt.errand}
  Initially Set quantity(party, rations) to 1.`)
    .then(t => TinyWrong.put(t, 'v_crypt').perform('go(t__v_crypt_arch,t__v_crypt_bones)'));
  const up = async (t: Tiny) => {
    await TinyWrong.put(t, 'v_crypt').play('Up to the church');
    return t.journey.latest;
  };
  // In the dark every fight had been said to leave a company "not unhurt": what the place lays on a fighter was read as
  // harm come out of it (OR-13505).
  it('is said to hurt a company in the dark only where it would', async () => {
    const { screen } = await bones();
    expect(screen.people.find(p => p.id === TinyCrypt.foe)?.reckoning).toMatchObject({ danger: 'slight' });
  });
  it('fed, is there still, and whoever keeps the church says so', async () => {
    const t = await bones();
    await t.perform(Worth.food(t)!.id);
    expect(await up(TinyWrong.set(t, { on: ['been(party, v_crypt_vault)'] }))).toContain('I still have my lodger');
  });
  it('sent off by a calling, leaves its bed and what it had, and is thanked for as if it were killed', async () => {
    const t = TinyWrong.set(await bones(), { on: ['quit(v_crypt_foe)'], off: ['at(v_crypt_foe, v_crypt_bones)'] });
    const told = await up(t);
    expect([told.includes('back in their rows'), told.includes('lodger')]).toEqual([true, false]);
    expect(Worth.holds(t, 'at', 't__v_crypt_lost', 't__v_crypt_bones')).toBe(true);
  });
});
describe('what is met on the roads', () => {
  it('has a way past it but a blow, if it is a beast or one of the dead', () => {
    const met = [...RegionMeetings.template.sections, ...RegionRovers.template.sections]
      .filter(s => /Species (?!wisp)\w+\. .*Temperament/.test(s.lines.join(' ')));
    expect(met.length).toBeGreaterThan(4);
    expect(met.filter(s => !/bandSort\(/.test(s.lines.join(' '))).map(s => `${s.group} ${s.option}`)).toEqual([]);
  });
});
