import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { KyrTemplates } from '../../src/world/kyr-template';
import { RegionBehind } from '../../src/world/region-behind';
import { RegionRovers } from '../../src/world/region-rovers';
import { Tiny } from '../support/tiny';

// Whom a band on the road answered to (DR-485, OR-12576; data/generation/wild/roving.kyrt), as the owner asked: "a
// group that you defeated turns out to have a larger institution around it and they come to attack you". Told by what
// is on the dead, by any innkeeper asked, and by the inns a day on; then met on the road, to be paid or fought.
const who = RegionBehind.template.sections.filter(s => s.group === 'who' && s.option !== RegionBehind.nobody)
  .map(s => s.option);
const kyr = (behind: string) => `
  Place road "the road" is room outdoors.
  Place inn "the taproom" is room indoors.
  Place seat "Stone" is settlement.
  Place seat_green "the green at Stone" is room within seat.
  Passage door "the inn door" is doorway between road and inn taking 1 minute.
  Passage lane "the lane" is road between road and seat_green taking 1 hour.
  Company party "You" of 1 at road.
  Person marl "Marl" at inn { Role "the innkeeper". Ancestry human. Peaceable. }
  Initially Assert hearsTalk(marl, inn, inn_talk).
  Person pads "two footpads" at road { Role "two hard-faced men". Ancestry human. Numbers 2. Level 1. Temperament territorial. }
${KyrTemplates.declared(RegionRovers.template.sections.find(s => s.group === 'country')!.lines, {}, 'behind spec').join('\n')}
${behind === RegionBehind.nobody ? '' : `${RegionBehind.written(behind, { r: 'pads', folk: 'human', seat: 'seat', seatname: 'Stone' }).join('\n')}
  Initially Assert roams(padsb, road).`}`;
const begun = async (behind: string, gold = 60) => {
  const t = await Tiny.start(`${kyr(behind)}\n  Initially Set quantity(party, gold) to ${gold}.`, { seed: 'behind', horizon: ['roles', 'station', 'inhabitants', 'conflict', 'ambitions', 'discovery', 'needs'], party: [{ name: 'Aud', raceId: 'human', classId: 'warrior', level: 9 }] });
  await t.perform('attack(t__pads)');
  expect(t.journey.holds('able', 't__pads')).toBe(false);
  return t;
};
const at = (t: Tiny, whom: string) => t.journey.at(whom);
const said = (t: Tiny) => t.leaf.exchange!.lines.map(l => l.text).join(' ');
const names = (t: Tiny) => t.glance.acts.map(a => a.label);
// A stage of their account on, as a day brings it (data/rules/ambitions.kyr), without a day's hunger.
const later = async (t: Tiny) => {
  t.campaign.commitWorld(t.world.apply([{ kind: 'set', call: ModuleWriter.call('stageDue', 't__pads_account'), value: ModuleWriter.number(0) }]));
  return t.perform('wait_hour');
};
const [toInn, toRoad, toSeat, back] = ['go(t__door,t__inn)', 'go(t__door,t__road)', 'go(t__lane,t__seat_green)', 'go(t__lane,t__road)'];
const met = async (behind: string, gold?: number) => {
  const t = await begun(behind, gold);
  await t.perform(toInn);
  await later(t); await later(t);
  return t.perform(toRoad);
};

describe('somebody behind a band', () => {
  it('is told by what the dead have on them, and an innkeeper can say who', async () => {
    for (const b of who) {
      const t = await begun(b);
      expect(t.journey.holds('knows', 'party', 't__pads_sign')).toBe(true);
      await t.perform(toInn);
      expect(names(t).filter(n => n.startsWith('Ask Marl about'))).toHaveLength(1);
      await t.perform('t__pads_ask_sign(t__marl)');
      expect(said(t)).toContain('Stone');
      expect(names(t).filter(n => n.startsWith('Ask Marl about'))).toEqual([]);
    }
  }, 60000);
  it('asks after the two at the inns, then sends three to the company on the road, who name a price', async () => {
    for (const b of who) {
      const t = await begun(b);
      await t.perform(toInn);
      // Asked first whose the two were, the inn still tells of the asking.
      await t.perform('t__pads_ask_sign(t__marl)');
      expect(said(await later(t))).toContain('says Marl');
      await later(t);
      expect(at(t, 't__padsb')).not.toBe(at(t, 'party'));
      await t.perform(toRoad);
      expect(at(t, 't__padsb')).toBe('t__road');
      expect(said(t)).toMatch(/twenty-five coin/i);
      // The price before the blow, and words at a toss, which may fail into a fight, after both (OR-13194).
      expect(t.glance.offer!.primary.map(a => a.does)).toEqual(['pay_tribute', 'attack', 'talk_round', 'go']);
    }
  }, 60000);
  it('is content once it is paid, on the road or at home, and sends nobody again', async () => {
    const t = await met('kin');
    await t.perform('pay_tribute(t__padsb)');
    expect(t.journey.measure('quantity', 'party', 'gold')).toBe(35);
    await t.perform(toInn); await later(t);
    expect(at(await t.perform(toRoad), 't__padsb')).toBe('t__seat_green');
    const home = await begun('tally');
    await home.perform(toInn); await home.perform('t__pads_ask_sign(t__marl)');
    await home.perform(toRoad); await home.perform(toSeat);
    await home.perform('t__pads_pay');
    expect(home.journey.measure('quantity', 'party', 'gold')).toBe(35);
    await later(home); await later(home);
    await home.perform(back);
    expect(at(home, 't__padsb')).toBe('t__seat_green');
  }, 60000);
  it('comes again another day while it is neither paid nor beaten', async () => {
    const t = await met('regiment', 0);
    expect(names(t).some(n => n.startsWith('Pay'))).toBe(false);
    await t.perform(toInn); await later(t);
    expect(said(await t.perform(toRoad))).toContain('again, for the same twenty-five coin');
  }, 60000);
  it('is done with when those it sent are beaten, and its head pays to have it end there', async () => {
    for (const b of who) {
      const t = await met(b);
      await t.perform('attack(t__padsb)');
      expect(t.journey.holds('foiled', 't__pads_account')).toBe(true);
      await t.perform(toSeat); await t.perform('t__pads_lost');
      expect(t.journey.measure('quantity', 'party', 'gold')).toBeGreaterThanOrEqual(85);
      expect(t.journey.holds('knows', 'party', 't__pads_named')).toBe(true);
    }
  }, 60000);
  it('is nobody in some countries, and then nobody asks and nobody comes', async () => {
    const t = await begun(RegionBehind.nobody);
    expect(said(t)).not.toMatch(/tally|hare|nine/);
    await t.perform(toInn);
    expect(names(t).some(n => n.startsWith('Ask Marl about'))).toBe(false);
    expect(RegionBehind.template.sections.some(s => s.option === RegionBehind.nobody && !s.lines.length)).toBe(true);
  }, 60000);
});
