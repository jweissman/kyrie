import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { WorldAssembler } from '../../src/world/world-assembler';
import { RegionBounds } from '../../src/world/region-bounds';
import { Surveyors } from '../../src/world/surveyors';
import { ReferenceSettlement } from '../../src/world/reference-settlement';
import { RegionTracts } from '../../src/world/region-tracts';
import { ChoiceList } from '../../src/presentation/choice-list';
import { HexBounds } from '../../src/topology/hex-bounds';

// The edge of the first town's hex, walked to and not crossed before the map of the land is had (the owner, 24
// December: "You can manually walk to the edge of the hex -- this should take days and many rations -- but you can't
// cross without world map so all you've done is explore it"; DR-409, OR-11254). A side is two days out with a night in
// the open between, and two days back; what that costs is on its row before it is set out on; nothing leads there.
// The country's own text for the first town of s0, in a fragment of its hex.
const region = WorldAssembler.region('s0', [0, 0]), town = ReferenceSettlement.of(region)!, about = RegionTracts.id(town.cell!);
const lines = RegionBounds.lines(region, town), sides = RegionBounds.sides(region, town);
const hex = `
  Place region "the country" is region.
  Place ${about} "the country about ${town.name}" is wilderness within region.
  Place ${town.id} "${town.name}" is settlement within region.
  Place green "the green" is room within ${town.id} outdoors.
  Place loft "the loft" is room within ${town.id}.
  Passage green_out "the town's end" is path between green and ${about}.
  Passage stair "the stair" is stair between green and loft.
  Person ${Surveyors.id(town)} "${Surveyors.named(region, town).name}" at loft { Role "who draws the maps". Ancestry human. Peaceable. Pronouns he. }
  ${lines.filter(l => !/^\s*\/\//.test(l)).join('\n')}
  Company party "You" of 1 at ${about}.
  Initially Set quantity(party, rations) to 6.
  Goal false.`;
const chart = { width: 2, height: 1, cover: '..', rivers: [], roads: {}, parts: {}, places: { [about]: 1, [town.id]: 1 } };
const start = (earned = false) => Tiny.start(hex, { chart, horizon: ['belongings', 'care', 'services', 'needs', 'people'], earned });
const first = `${town.id}_bounds_${sides[0]!.side.replace('-', '_')}`;
const rows = (t: Tiny) => ChoiceList.all(ChoiceList.explore(t.screen)).filter(c => /_bounds_/.test(c.id));
const seen = (t: Tiny) => t.screen.observed.map(o => o.text).join(' ');
describe('the edge of the first town\'s hex', () => {
  it('is at most three sides, of as many lands as there are, in the reference country alone', () => {
    for (const seed of ['s0', 's1', 's2', 's3', 's4', 's5', 's7']) {
      const r = WorldAssembler.region(seed, [0, 0]), home = ReferenceSettlement.of(r);
      if (!home) { continue; }
      const out = RegionBounds.sides(r, home);
      expect([seed, out.length > 0 && out.length <= RegionBounds.most]).toEqual([seed, true]);
      expect(new Set(out.map(s => s.side)).size).toBe(out.length);
      expect(RegionBounds.lines(r, home).filter(l => /taking 10 hours/.test(l))).toHaveLength(2 * out.length);
    }
  });
  it('says what a side costs in days and in food before it is set out for, and leads nobody there', async () => {
    const t = await start();
    expect(rows(t).map(r => [r.label, r.note]).sort()).toEqual(sides.map(s =>
      [`Toward the ${s.side} bounds of ${town.name}`, '4 days out and back · 4 rations']).sort());
    expect(t.glance.acts.filter(a => /_bounds_/.test(a.command ?? ''))).toEqual([]);
    expect(t.glance.offer!.primary.filter(o => /_bounds_/.test(o.command ?? ''))).toEqual([]);
  });
  it('is two days out with a night in the open, and all that is done there is to have seen it', async () => {
    const t = await start();
    const food = () => t.screen.purse.rations, fed = food(), began = t.screen.elapsed;
    await t.perform(`go(t__${first}_out,t__${first}_half)`);
    expect(rows(t).find(r => r.command?.includes(`${first}_on`))?.note).toBe('3 days out and back · 3 rations');
    expect(t.glance.acts.find(a => a.command?.includes(`${first}_on`))?.note).toBe('3 days out and back · 3 rations');
    await t.perform(t.campaign.offered().find(o => /^camp\(/.test(o.id))!.id);
    await t.perform(`go(t__${first}_on,t__${first})`);
    // In the clock's ten minutes: more than a day of them.
    expect(t.screen.elapsed - began).toBeGreaterThan(24 * 6);
    expect(fed - food()).toBeGreaterThan(0);
    // No way on is there, the map had or not: a crossing is the map's alone.
    expect(t.screen.exits.map(e => e.destination.id)).toEqual([`t__${first}_half`]);
    expect(seen(t)).toContain('Nobody goes on from here without a map of the land');
  });
  // No way home was known from out there, so nothing led: four lives of the world gate's twenty stood eight moves of
  // their first hour each on such a page (OR-12340).
  it('leads on out to the side, and home again from it and from the place slept at', async () => {
    const t = await start(), led = () => t.glance.acts.filter(a => a.aspects.length).map(a => a.command);
    await t.perform(`go(t__${first}_out,t__${first}_half)`);
    expect(led()).toEqual([`go(t__${first}_on,t__${first})`]);
    await t.perform(`go(t__${first}_on,t__${first})`);
    expect(led()).toEqual([`travel:t__${about}`]);
    await t.perform(`go(t__${first}_on,t__${first}_half)`);
    expect(led()).toEqual([`go(t__${first}_out,t__${about})`]);
  });
  it('is worth fifteen coin of word to the surveyor, once', async () => {
    const t = await start();
    const word = () => t.campaign.offered().find(o => o.id.includes(`${first}_word`));
    for (const way of [`${first}_out,t__${first}_half`, `${first}_on,t__${first}`, `${first}_on,t__${first}_half`,
      `${first}_out,t__${about}`, `green_out,t__green`, 'stair,t__loft']) {
      expect(word()).toBeUndefined();
      await t.perform(`go(t__${way})`);
    }
    const had = t.screen.purse.coin;
    await t.perform(word()!.id);
    expect(t.screen.purse.coin - had).toBe(15);
    expect(word()).toBeUndefined();
  });
  it('lies the way it is said to, for the hex\'s view', async () => {
    const t = await start();
    const at = HexBounds.of(t.campaign.module).find(s => s.edge === `t__${first}`)!;
    expect(at.walk.map(l => [l.from, l.to])).toEqual([[`t__${about}`, `t__${first}_half`], [`t__${first}_half`, `t__${first}`]]);
    expect(Math.cos(at.turn - Math.atan2(sides[0]!.step[1], sides[0]!.step[0]))).toBeGreaterThan(0.95);
  });
});
