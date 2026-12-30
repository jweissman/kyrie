import { expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { Campaign } from '../src/campaign/campaign';
import { prepare, press, road } from './support/field-magic';
import { offered } from './support/mint';
import { Tiny } from './support/tiny';

const gate = (locked = false, divine = false) => Tiny.start(`
  Place green "the green" is room outdoors.
  Place store "the store" is room indoors.
  Passage door "the door" is door between green and store.
  Thing lock "the padlock" on door {
    State locked blocking "".
    State open "The padlock hangs open.".
    Change pick "Pick the lock" from locked to open needing lockwork.
  }
  Initially Assert state(lock, ${locked ? 'locked' : 'open'}).
  Person nell "Nell" at store { Role "a sculptor". Peaceable. }
  Initially Assert acquainted(nell, party).
  Company party "You" of 1 at green.
  Goal false.`, { horizon: ['canon', 'probing'], party: [{ name: 'Rowan', raceId: 'human',
  classId: divine ? 'cleric' : 'mage', level: 17, traits: [divine ? 'oceanist' : 'conjurer'] }] });

it('holds a door, releases it and lets the company pass its own arcane lock', async () => {
  const t = await gate();
  await prepare(t, 'hold_portal');
  await press(t, 'seal_way(');
  expect(offered(t, 'go(')).toBeUndefined();
  const deadline = t.world.number(ModuleWriter.call('barrierUntil', 't__door'));
  expect(deadline - 10 * t.world.number(ModuleWriter.call('watch', 'clock'))).toBe(18);
  await t.perform('wait');
  expect(offered(t, 'go(')).toBeUndefined();
  await press(t, 'dismiss_barrier(');
  await prepare(t, 'arcane_lock');
  await press(t, 'seal_way(t__member_party_1,arcane_lock,');
  const w = Campaign.restore(JSON.parse(JSON.stringify(t.campaign.save()))).world;
  expect(w.test(ModuleWriter.call('barredFor', 't__door', 't__nell'))).toBeTrue();
  await press(t, 'go(');
  await prepare(t, 'dispel_magic');
  await press(t, 'unseal_lock(');
  expect(t.world.related('sealedWay')).toHaveLength(0);
});

it('lets force and ice expire but requires a breach for iron', async () => {
  const t = await road(false, 1, 17);
  for (const id of ['wall_of_force', 'wall_of_ice', 'wall_of_iron']) {
    await prepare(t, id);
    await press(t, 'seal_way(t__member_party_1,' + id + ',');
    expect(offered(t, 'go('), id).toBeUndefined();
    await t.perform('wait_watch');
    await t.perform('wait_watch');
    if (id === 'wall_of_iron') { await press(t, 'cut_iron('); }
    expect(offered(t, 'go('), id).toBeDefined();
  }
});

it('cuts stone in both books and leaves an underlying lock intact', async () => {
  for (const divine of [false, true]) {
    const t = await gate(true, divine), suffix = divine ? '_divine' : '';
    await prepare(t, 'wall_of_stone' + suffix, 'stone_shape' + suffix);
    await press(t, 'seal_way(');
    await press(t, 'shape_stone(');
    expect(t.world.related('sealedWay')).toHaveLength(0);
    expect(offered(t, 'go(')).toBeUndefined();
  }
});

it('points along the adjoining way and opens a timed tunnel without unlocking the door', async () => {
  const t = await gate(true);
  await prepare(t, 'locate_creature', 'passwall');
  await press(t, 'sense_person(');
  expect(t.world.related('creatureBearing')).toHaveLength(1);
  await press(t, 'open_tunnel(');
  await press(t, 'go(');
  expect(t.world.related('creatureBearing')).toHaveLength(0);
  expect(t.world.related('throughWay')).toHaveLength(1);
  expect(t.world.test(ModuleWriter.call('blockedWay', 't__door'))).toBeTrue();
});

it('spends a phase door crossing in the wizard and Travel books', async () => {
  for (const divine of [false, true]) {
    const t = await gate(true, divine);
    await prepare(t, divine ? 'phase_door_travel' : 'phase_door');
    await press(t, 'open_phase(');
    expect(offered(t, 'go(')).toBeUndefined();
    await press(t, 'use_phase(');
    const power = ModuleWriter.call('phasePower', 'party', 't__door');
    expect(t.world.number(power)).toBe(7);
    if (!divine) {
      const saved = Campaign.restore(JSON.parse(JSON.stringify(t.campaign.save()))).world;
      expect(saved.number(power)).toBe(7);
      t.campaign.commitWorld(saved.apply([{ kind: 'set', call: power, value: ModuleWriter.number(1) }]));
      await press(t, 'use_phase(');
      expect(offered(t, 'use_phase(')).toBeUndefined();
      expect(t.world.related('phasedWay')).toHaveLength(0);
      expect(t.leaf.exchange?.lines.map(l => l.text).join(' ')).toContain('The phase door closes behind you.');
    }
  }
});
