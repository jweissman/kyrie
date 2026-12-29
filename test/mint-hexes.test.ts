import { describe, expect, it } from 'bun:test';
import { ModuleSource, ModuleWriter } from 'kyr-lang';
import { Tiny } from './support/tiny';
import { offered, play } from './support/mint';
import { MintSite } from '../src/world/deep/mint';
import data from '../data/generation/deep/mint.json';
import { MintPlans } from '../src/world/deep/mint-plans';
import { Frontier } from '../src/world/frontier';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { HexBoundary } from '../src/hex-boundary';
import { Itineraries } from '../src/presentation/itinerary';

const town = { id: 'town', name: 'Larch', merchant: 'Kat', priest: 'Ed', innkeeper: 'Jan' };
const steps = (t: Tiny) => async (id: string) => {
  const command = offered(t, id);
  expect(command, `${id} at ${t.where()} among ${t.journey.choices().map(c => c.command).join(' ')}`).toBeDefined();
  await t.perform(command!);
};
const country = async () => {
  const t = await Tiny.start(`
    Place region "Marsh" is region.
    Place s1 "Larch" is settlement within region.
    Place s2 "Ford" is settlement within region.
    Place s1_green "the green" is room within s1 outdoors.
    Place s2_green "the ford" is room within s2 outdoors.
    Place moor "the moor" is wilderness within region.
    Place t0 "the marsh" is room within moor outdoors.
    Place t1 "the hill" is room within moor outdoors.
    Passage inroad "the causeway" is path between t0 and s1_green.
    Person s1_merchant "Kat" at s1_green { Role "a seller". }
    Person s1_priest "Ed" at s1_green { Role "a priest". }
    Person s1_innkeeper "Jan" at s1_green { Role "an innkeeper". }
    Person s2_merchant "Ned" at s2_green { Role "a seller". }
    Relation tract(place). Relation surveyed(group, place).
    Initially Assert tract(t0). Initially Assert tract(t1).
    Initially Assert surveyed(party, t0). Initially Assert surveyed(party, t1).
    Company party "You" of 1 at t0.
    Action mint_day "Wait one day" at t0 { Time 1440 minutes. }
    ${ModuleSource.text(MintSite.sounding()).join('\n')}
    Goal false.`, { horizon: ['belongings', 'inhabitants', 'probing', 'exploring', 'canon', 'elements', 'bonds'],
    chart: { width: 3, height: 1, cover: ',h.', rivers: [], roads: {}, parts: {}, places: { s1: 0, s2: 2, t0: 0, t1: 1 } } });
  t.session.extend(new Frontier('larch', NodeBundleSource.shared));
  return t;
};

describe('buried Mints', () => {
  it('changes routes, posts, prizes and marching order even for the same creditor', () => {
    const plans = Array.from({ length: 80 }, (_, i) => MintPlans.draw(`salt:${i}`, town, true));
    expect(new Set(plans.map(p => p.role))).toEqual(new Set(['innkeeper', 'merchant', 'priest']));
    const merchants = plans.filter(p => p.role === 'merchant');
    expect(new Set(merchants.map(p => JSON.stringify(p.roads))).size).toBeGreaterThan(10);
    expect(new Set(merchants.map(p => [...p.guards.values()].join())).size).toBeGreaterThan(5);
    expect(new Set(merchants.map(p => [...p.prizes.values()].join())).size).toBeGreaterThan(5);
    expect(new Set(merchants.map(p => p.early)).size).toBe(2);
    const well = data.rooms.find(r => r.id === 35)!;
    expect(new Set(merchants.map(p => MintPlans.room(p, well).safe))).toEqual(new Set([0, 1]));
    for (const [i, plan] of plans.entries()) {
      const key = `salt:${i}`;
      expect(MintPlans.draw(key, town, true)).toEqual(plan);
      const changed = MintPlans.draw(key, { ...town, [plan.role]: 'Lis' }, true);
      expect(changed.seed).not.toEqual(plan.seed);
      expect(changed.words.trace).toContain('Lis');
    }
  });
  it('lets a named townsfolk contact bind one column before it can march', async () => {
    const t = await country();
    const { role, bond } = MintPlans.draw('larch:t__t0:,', town, true);
    const patron = `t__s1_${role}`, column = `minttc0__mint_${bond.column}`;
    const claim = ModuleWriter.call('minttc0__mint_claim', 'minttc0__mint_8_guard', patron);
    await play(t, 'sound', 'dig');
    expect(t.world.test(claim)).toBe(true);
    const move = steps(t);
    await move('go(minttc0__mint_road');
    expect(t.glance.sight?.text).toContain('A toll road runs under the tree roots');
    await move('go(minttc0__mint_road');
    await move('go(t__inroad');
    // By the name alone in a sentence, never by all that is said of them; and of whom they name, more may be asked, and
    // what is to be used is given (returner-v3-3, P86 and P89; OR-12252).
    const named = (t.world.module.observations ?? []).map(o => o.text).filter(l => /Kat|Ed\b|Jan/.test(l));
    expect([named.length > 1, named.filter(l => /(Kat|Ed|Jan), an? /.test(l))]).toEqual([true, []]);
    await move('minttc0__mint_secret');
    expect(t.world.test(ModuleWriter.call('carries', 'party', 'minttc0__mint_pledge'))).toBe(true);
    await move('minttc0__mint_boss');
    // And whoever was asked after is kept, to be an aim once it is chosen (OR-12254).
    expect(t.screen.askedAfter?.map(a => a.id)).toEqual(['minttc0__mint_seek']);
    await move('go(t__inroad');
    await move('go(minttc0__mint_road');
    await move('go(minttc0__mint_enter');
    await move('go(minttc0__mint_private');
    await move(`minttc0__mint_${bond.node}_try${bond.node === 19 ? 0 : 1}`);
    await move('minttc0__mint_counterseal');
    expect(t.world.test(claim)).toBe(false);
    expect(t.world.test(ModuleWriter.call('grateful', patron, 'party'))).toBe(true);
    expect(t.world.one('at', 'minttc0__mint_token')).toBe(t.where());
    const post = t.world.one('at', column);
    await move('go(minttc0__mint_private');
    await move('go(minttc0__mint_enter');
    await move('go(minttc0__mint_road');
    await play(t, 'day');
    expect(t.world.one('at', column)).toBe(post);
  });
  it('keeps two excavations on their own hexes with separate armies and treasure', async () => {
    const t = await country();
    await play(t, 'sound');
    expect(t.campaign.installed).not.toContain('minttc0');
    await play(t, 'dig');
    expect(t.campaign.installed).toContain('minttc0');
    expect(HexBoundary.cell(t.campaign.module, 'minttc0__mint_8')).toBe(0);
    const go = steps(t);
    await go('go(minttc0__mint_road');
    expect(JSON.stringify(t.screen)).toContain('tenth level');
    // Dug out of the hillside and part of it: whoever is warned off may set out for elsewhere from there.
    expect(Itineraries.standing(t.campaign).inside).toBe(false);
    await go('go(minttc0__mint_enter');
    expect(Itineraries.standing(t.campaign).inside).toBe(true);
    await go('minttc0__mint_1_try0');
    await go('go(minttc0__mint_enter');
    await go('go(minttc0__mint_road');
    expect(offered(t, 't__mint_dig')).toBeUndefined();
    expect(t.where()).toBe('t__t0');
    // Skip the overland journey between the two digs.
    t.campaign.commitWorld(t.world.apply([
      { kind: 'retract', call: ModuleWriter.call('at', 'party', 't__t0') },
      { kind: 'assert', call: ModuleWriter.call('at', 'party', 't__t1') }]));
    await play(t, 'sound', 'dig');
    expect(HexBoundary.cell(t.campaign.module, 'minttc1__mint_8')).toBe(1);
    const alarm = (id: string) => t.world.test(ModuleWriter.call(`${id}__mint_alarm`));
    expect(alarm('minttc0')).toBe(true);
    expect(alarm('minttc1')).toBe(false);
    expect(t.world.one('at', 'minttc0__mint_1_loot0')).toBe('minttc0__mint_1');
    expect(t.world.one('at', 'minttc1__mint_1_loot0')).toBeUndefined();
  });
});
