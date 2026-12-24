import { afterEach, describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Told } from '../../../web/reader/stage/told';
import type { ReaderApp } from '../../../web/reader/reader-app';
import { Tiny } from '../../support/tiny';
import { RegionRoom } from '../../../src/world/region-room';
import { ModuleWriter } from 'kyr-lang';
import type { Settlement } from '../../../src/world/region-writer';

// Feature pins: see test/features/choice/consequence.pin.test.ts. World › The loft kept (OR-1130, the economy's long
// haul: the first thing in the world that is the company's own). The reference town's herb-wife lets the loft over
// her house by the week, once the company has been down under the stones: a thing left in its chest stays there
// through an expedition below, coming back up is told by her and by the loft, and its night is a safe rest. The loft as
// data/generation/town/room.kyrt writes it for the reference game (RegionRoom.reference), in a fragment.
const town = [
  'Place n "Oakhythe" is settlement at 0, 0.',
  'Place n_green "the green" is room within n at 1, 1 outdoors.',
  'Place n_taproom "Finnan\'s house" is room within n at 1, 0 indoors.',
  'Passage n_inn_door "Finnan\'s door" is door between n_taproom and n_green.',
  'Place n_wood "the old woods" is site within n at 0, 4.',
  'Place n_wood_edge "the edge of the old woods" is room within n_wood at 1, 2 outdoors.',
  'Passage n_wood_path "the path into the woods" is path between n_green and n_wood_edge taking 30 minutes.',
  'Place n_ud "the stair under the fallen stones" is room within n at 1, 7 underground 4 down.',
  'Passage n_wood_down "the steps down" is steps between n_wood_edge and n_ud.',
  'Person n_innkeeper "Finnan" at n_taproom { Role "herb-wife". Ancestry human. Peaceable. }',
  ...RegionRoom.reference({ id: 'n', name: 'Oakhythe', innkeeper: 'Finnan' } as Settlement),
  'Relation deepLevelOf(place, place).',
  'Company party "You" of 1 at n_taproom.', 'Initially Set quantity(party, gold) to 20.', 'Goal false.',
].join('\n');
// The found family's home (OR-7713): the loft bought outright, two friends met in the house, one left waiting up there.
const home = town.replace('to 20.', 'to 40.') + '\n' + [
  'Person n_lambert "Lambert" at n_taproom { Role "carter". Ancestry human. Peaceable. }',
  'Person n_thea "Thea" at n_taproom { Role "carter". Ancestry human. Peaceable. }',
  'Initially Assert willing(n_lambert, party). Initially Assert willing(n_thea, party).',
].join('\n');
describe('World › The loft kept', () => {
  it('is let once the company has been below, and keeps what is left in its chest through an expedition', async () => {
    const t = await Tiny.start(town, { party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' } as never] });
    const labels = () => t.journey.choices().map(c => c.label), told = () => t.journey.taken.at(-1)?.told ?? '';
    const gold = () => t.world.number(ModuleWriter.call('quantity', 'party', 'gold'));
    // Not asked for before the company has been down.
    await t.play('?^Talk to Finnan');
    expect(labels().some(l => /for the loft, by the week/.test(l))).toBe(false);
    await t.play('?^Take your leave', '>t__n_ud', '>t__n_taproom', '^Talk to Finnan', '^Ask Finnan for the loft, by the week');
    expect(told()).toMatch(/Eight coin the week/);
    expect(gold()).toBe(12);
    await t.play('?^Take your leave', '>t__n_room');
    const put = t.journey.choices().find(c => /^put_in\([^,]*battleaxe,t__n_room_chest\)$/.test(c.command));
    const cargo = /^put_in\(([^,]+),/.exec(put?.command ?? '')?.[1] ?? '';
    expect(cargo).not.toBe('');
    await t.perform(put!.command);
    const kept = () => t.world.test(ModuleWriter.call('inside', cargo, 't__n_room_chest'));
    expect(kept()).toBe(true);
    // Down under the stones half a day, and back up.
    await t.play('>t__n_ud', '==+80', '>t__n_taproom');
    expect(told()).toMatch(/'Back, then,' says Finnan\. 'I kept your room\./);
    await t.play('>t__n_room');
    expect(told()).toMatch(/Your room is as you left it, the chest where it stood\./);
    expect(kept()).toBe(true);
    // And a safe night: the loft's own.
    await t.play('^Sleep in your own room');
    expect(told()).toMatch(/rested as you have not been since the road/);
  });
  // The week run out while the company is up in the loft (OR-10849): the ladder is shut to whoever has no room, never
  // to them, who come down by it. And the bed is no step of an aim for the town the loft is in: read as here, the aim
  // had led to a night's sleep there, and to the next (OR-10848).
  it('is come down from when the week runs out upstairs, and its bed is no step of an aim for the town', async () => {
    const aimed = town.replace('Goal false.', 'Objective tally when true toward n "Take the tally up from {n}.". Goal false.');
    const t = await Tiny.start(aimed, { party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' } as never] });
    await t.play('>t__n_ud', '>t__n_taproom', '^Talk to Finnan', '^Ask Finnan for the loft, by the week',
      '?^Take your leave', '>t__n_room');
    t.follow('tally');
    const led = t.glance.acts.filter(a => a.continues).map(a => a.label);
    expect(t.glance.acts.map(a => a.label)).toContain('Sleep in your own room');
    expect(led).not.toContain('Sleep in your own room');
    await t.play('==+1100');
    expect(t.world.test(ModuleWriter.call('keepsRoom', 'party', 't__n_room'))).toBe(false);
    await t.perform('go(t__n_room_stair,t__n_taproom)');
    expect(t.world.one('at', 'party')).toBe('t__n_taproom');
    expect(t.journey.choices().some(c => c.command === 'go(t__n_room_stair,t__n_room)')).toBe(false);
  });
  it('is bought outright: a home that keeps a find on its shelf and a friend waiting, and counts the return', async () => {
    const t = await Tiny.start(home, { party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' } as never] });
    const told = () => t.journey.taken.at(-1)?.told ?? '';
    const holds = (q: Parameters<typeof t.world.test>[0]) => t.world.test(q);
    await t.play('?^Ask Lambert to join', '?^Ask Thea to join', '>t__n_ud', '>t__n_taproom', '^Talk to Finnan',
      '^Ask Finnan for the loft, by the week', '^Ask Finnan to sell you the loft outright');
    expect(told()).toMatch(/Fifteen coin, and it is yours,' says Finnan\./);
    expect(holds(ModuleWriter.call('ownsHome', 'party', 't__n_house'))).toBe(true);
    await t.play('?^Take your leave', '>t__n_room', '^Ask Thea to stay here');
    const put = t.journey.choices().find(c => /^put_in\([^,]*battleaxe,t__n_room_shelf\)$/.test(c.command));
    const find = /^put_in\(([^,]+),/.exec(put?.command ?? '')?.[1] ?? '';
    await t.perform(put!.command);
    // Told once, on the shelf, by the act that sets it there (OR-7861: "Aud puts a broken dagger in the shelf over the
    // bed. You set a broken dagger on the shelf over the bed.").
    const shelved = (t.leaf.exchange?.lines ?? []).map(l => l.text).join(' ');
    expect(shelved).toMatch(/You set a battleaxe on the shelf over the bed\./);
    expect(shelved).not.toMatch(/in the shelf|You set[\s\S]*You set/);
    expect(holds(ModuleWriter.call('inside', find, 't__n_room_shelf'))).toBe(true);
    // Down under the stones a week, past the old rent, and home.
    await t.play('>t__n_ud', '==+1100', '>t__n_taproom', '>t__n_room');
    expect(told()).toMatch(/Lambert drops a pack and cuts a notch in the beam/);
    expect(t.world.number(ModuleWriter.call('t__n_returns', 'party'))).toBe(1);
    expect(holds(ModuleWriter.call('inside', find, 't__n_room_shelf'))).toBe(true);
    expect(holds(ModuleWriter.call('keepsRoom', 'party', 't__n_room'))).toBe(true);
    expect(t.journey.choices().some(c => /^Ask Thea to come on again/.test(c.label))).toBe(true);
    // The home's own acts lead in it (OR-7794): the bed, the chest, the shelf and the friend waiting up there.
    const four = t.glance.acts.map(a => a.label);
    expect(four).toContain('Sleep in your own room');
    expect(four).toContain('Look at the chest at the foot of your bed');
    expect(four).toContain('Look at the shelf over the bed');
    expect(four).toContain('Talk to Thea');
  });
  // One projection (OR-7795): the loft at rest is told by the engine's lines, within its budget, at a phone's width as
  // at a desk's. Its own line had been drawn at 1280 and held back at 390, the page keeping the place's first alone.
  afterEach(() => { delete (globalThis as { matchMedia?: unknown }).matchMedia; });
  it('is told alike at every width: the hasp that takes the company\'s own lock at 390 as at 1280', () => {
    const part = { kind: 'setting' as const, presence: [], held: [], lines: [
      'A loft under the thatch, a straw bed on the boards and a chest with a hasp.',
      'The loft is yours now: the hasp on the chest takes your own lock.'] };
    const drawn = (phone: boolean) => {
      (globalThis as { matchMedia?: unknown }).matchMedia = () => ({ matches: phone });
      return renderToStaticMarkup(createElement(Told.Setting, { app: { state: {} } as unknown as ReaderApp, part }));
    };
    expect(drawn(true)).toBe(drawn(false));
    expect(drawn(true)).toContain('takes your own lock');
  });
  // One projection (OR-7797): an act's telling is the engine's, within its budget (ToldLines: three sentences), drawn
  // the same on a phone as at a desk. A phone had cut it to two, the page's own trim.
  it('tells an act alike at every width: the third sentence at 390 as at 1280', () => {
    const exchange = { tone: 'plain', said: 'Sleep in your own room', lines: [{ kind: 'telling',
      text: 'You climb to the loft.' },
      { kind: 'telling', text: 'The straw is fresh. You wake before anyone calls, rested.' }] };
    const drawn = (phone: boolean) => {
      (globalThis as { matchMedia?: unknown }).matchMedia = () => ({ matches: phone });
      return renderToStaticMarkup(createElement(Told.Happened, { exchange } as never));
    };
    expect(drawn(true)).toBe(drawn(false));
    expect(drawn(true)).toContain('rested');
  });
});
