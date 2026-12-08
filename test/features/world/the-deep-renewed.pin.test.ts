import { describe, expect, it } from 'bun:test';
import { DeepTime } from '../../../src/world/deep/deep-time';
import { DeepCarried } from '../../../src/world/deep/deep-carried';
import type { DeepLayout, DeepRoom } from '../../../src/world/deep/deep-layout';
import type { DeepContent } from '../../../src/world/deep/deep-pacing';
import type { DeepPurpose } from '../../../src/world/deep/deep-purposes';
import { FallAwaited } from '../../../src/campaign/fall-awaited';
import { Environment } from '../../../src/campaign/environment';
import { Tiny } from '../../support/tiny';

// Each probe on the kernel and the packages it reads (OR-407).
const start: typeof Tiny.start = (kyr, options = {}) => Tiny.start(kyr, { horizon: ['inhabitants', 'probing'], ...options });

// The deep renewed (OR-1622): a level emptied is not emptied for good. Bands wait beyond the workings one after
// another; the first moves into a room the company emptied, the first dawn after it is gone off the level, and once
// it is killed the next comes, a rank stronger, into the room where it fell. Each brings what such dwellers carry,
// rolled on Deem's `possessions` template by their kind and the level (DeepCarried), set down where they fall: a return
// finds danger and reward both.
const room = (id: string): DeepRoom => ({ id, level: 0, role: id, x: 0, y: 0, name: id, scene: '', lit: true });
const top = [room('mouth'), room('hall')];
const layout: DeepLayout = { site: 'pit', levels: [{ id: 'pit_top', index: 0, name: 'the top', flooded: false,
  rooms: top }], links: [{ id: 'mouth_hall', a: 'mouth', b: 'hall', kind: 'tunnel', name: 'the passage', minutes: 2 }] };
const rats = { species: 'rat', count: 1, label: 'the rats', role: 'rats', temperament: 'wary' };
const robbers = { ancestry: 'human', calling: 'thief', count: 1, label: 'the robbers', role: 'robbers',
  temperament: 'wary' };
const content = [{ room: top[1]!, guide: 'mob', dwellers: { id: 'rats', level: 1, group: rats } }] as DeepContent[];
const purpose = { dwellers: [{ depth: 0, groups: [rats, robbers] }] } as unknown as DeepPurpose;
const base = [`  Place mouth "the mouth" is room at 0, 0.`, `  Place hall "the hall" is room at 1, 0.`,
  `  Place outside "outside" is room at 0, 5.`, `  Relation deepLevelOf(place, place).`,
  ...['mouth', 'hall'].map(r => `  Initially Assert deepLevelOf(${r}, pit_top).`),
  `  Place pit_top "the top" is room at 5, 5.`,
  `  Passage out "the way in" is tunnel between outside and mouth taking 1 minute.`,
  `  Passage mouth_hall "the passage" is tunnel between mouth and hall taking 2 minutes.`,
  `  Company party "You" of 1 at hall.`,
  `  Person rats "the rats" at hall { Role "rats". Species rat. Level 1. Temperament wary. }`];
const kyr = [...base, ...DeepTime.lines(purpose, layout, content, { key: 'renewed', waves: DeepTime.waves })].join('\n');
const party = [{ name: 'Aud', raceId: 'human', classId: 'warrior', level: 8 }];
const dawn = async (t: Tiny) => {
  const day = t.world.number({ kind: 'call', name: 'day', args: ['clock'] });
  for (let i = 0; i < 30 && t.world.number({ kind: 'call', name: 'day', args: ['clock'] }) === day; i++) {
    await t.perform('wait_hour');
  }
  for (let i = 0; i < 8; i++) { await t.perform('wait_hour'); }
};
const away = async (t: Tiny) => {
  for (const step of ['go(t__mouth_hall,t__mouth)', 'go(t__out,t__outside)']) { await t.perform(step); }
  await dawn(t);
  for (const step of ['go(t__out,t__mouth)', 'go(t__mouth_hall,t__hall)']) { await t.perform(step); }
};
const lying = (t: Tiny, where: string) => t.world.related('at').filter(r => r.args[1] === where
  && /_carried\d+$|_coins$/.test(r.args[0]!)).map(r => r.args[0]!);
describe('World › The deep renewed', () => {
  it('rolls what newcomers carry on Deem by their kind and depth, more deeper', () => {
    const at = (kind: string, depth: number) => [0, 1, 2, 3, 4, 5, 6, 7].map(n => DeepCarried.roll(`k${n}`, kind, depth));
    // Robbers and their like carry a purse and a thing or two; beasts carry little coin and seldom anything.
    expect(at('humanoid', 0).every(r => r.count >= 1 && r.count === r.things.length && r.coin > 0)).toBe(true);
    expect(at('beast', 0).reduce((n, r) => n + r.count, 0)).toBeLessThan(at('humanoid', 0).reduce((n, r) => n + r.count, 0));
    // Deeper, a better tier and more coin.
    expect(at('humanoid', 0).every(r => ['negligible', 'minor'].includes(r.tier))).toBe(true);
    expect(at('humanoid', 3).every(r => ['major', 'grand'].includes(r.tier))).toBe(true);
    expect(at('humanoid', 2).reduce((n, r) => n + r.coin, 0)).toBeGreaterThan(at('humanoid', 0).reduce((n, r) => n + r.coin, 0));
  });
  // OR-7390: the barrow's gnolls come in "to dig at the dead", and had carried comfrey and an iron spike. Diggers
  // carry what they dug out of the place: its own finds of their tier, rolled as before, by their own key.
  it('has diggers carry what they dug out of the place, its own finds of their tier', () => {
    const valuables = { negligible: [{ id: 'amber_beads', name: 'a string of amber beads', worth: 18, weight: 0, text: 'Amber.' }] };
    const barrow = { ...purpose, valuables, finds: { negligible: ['bell'], minor: ['iron_torc'] } } as unknown as DeepPurpose;
    const items = (dug: boolean) => [0, 1, 2, 3, 4, 5].flatMap(n => DeepCarried.lines({ id: `g${n}`, beyond: 'b', purpose: barrow,
      key: `dig${n}`, kind: 'humanoid', depth: 0, dug }).flatMap(l => /^ {2}Item \S+ ".*" is (\w+) at b\.$/.exec(l)?.[1] ?? []));
    const own = new Set(['amber_beads', 'bell', 'iron_torc']);
    expect(items(true).length).toBeGreaterThan(0);
    expect(items(true).every(k => own.has(k))).toBe(true);
    expect(items(true)).toContain('amber_beads');
    // The same bands, not diggers, carry what such dwellers carry anywhere; their count is the roll's either way.
    expect(items(false).some(k => !own.has(k))).toBe(true);
    expect(items(false).length).toBe(items(true).length);
  });
  it('sends one band after another into the room emptied, each leaving what it carried where it fell', async () => {
    const t = await start(kyr, { seed: 'r0', party });
    await t.perform('attack(t__rats)');
    expect(t.world.test({ kind: 'call', name: 'dead', args: ['t__rats'] })).toBe(true);
    // Off the level a night: the robbers, the depth's other kind, have moved in, their things still with them beyond.
    await away(t);
    expect(t.where('t__pit_top_newcomers')).toBe('t__hall');
    const carried = lying(t, 't__pit_top_beyond').filter(x => x.startsWith('t__pit_top_newcomers_'));
    expect(carried.length).toBeGreaterThan(0);
    expect(lying(t, 't__hall')).toEqual([]);
    // Beaten, what they brought down is set down where they fell, to be taken.
    await t.perform('attack(t__pit_top_newcomers)');
    expect(t.world.test({ kind: 'call', name: 'dead', args: ['t__pit_top_newcomers'] })).toBe(true);
    expect(lying(t, 't__hall').sort()).toEqual(carried.sort());
    expect(t.leaf.situation.join(' ') + JSON.stringify(t.leaf)).toContain(DeepCarried.said);
    // Another night away: the next band, a rank stronger, has come into the room where the last fell.
    expect(t.where('t__pit_top_newcomers2')).toBe('t__pit_top_beyond');
    await away(t);
    expect(t.where('t__pit_top_newcomers2')).toBe('t__hall');
    expect(t.where('t__pit_top_newcomers3')).toBe('t__pit_top_beyond');
  });
  // OR-7390: what an earlier expedition set off on the way in is laid again by those who move in, once: on s0 the only
  // snares left to risk lay on the ways into rooms emptied on earlier trips, which the page draws spent.
  it('has the newcomers lay again the snare on the way into the room they move into', async () => {
    const trapped = [{ ...content[0]!, trap: { key: 'snare' } }] as unknown as DeepContent[];
    const snare = [`  Thing hall_snare "the snare" on mouth_hall { State primed "A snare is set.". State sprung "It is spent.". }`,
      `  Initially Assert state(hall_snare, sprung).`];
    const t = await start([...base, ...snare, ...DeepTime.lines(purpose, layout, trapped, { key: 'renewed', waves: 1 })]
      .join('\n'), { seed: 'r0', party });
    expect(t.world.test({ kind: 'call', name: 'state', args: ['t__hall_snare', 't__sprung'] })).toBe(true);
    await t.perform('attack(t__rats)');
    await away(t);
    expect(t.where('t__pit_top_newcomers')).toBe('t__hall');
    expect(t.world.test({ kind: 'call', name: 'state', args: ['t__hall_snare', 't__primed'] })).toBe(true);
  });
  // OR-1864: the renewal had waited on the dwellers' death alone, and a band whose fall is waited on never loses heart,
  // so the first bands of every level fought to the last. Put to flight, they leave the room as their dead would, and
  // the room says so truly: not "the dead you left".
  it('moves in where the dwellers were put to flight, as where they died, and so lets them lose heart', async () => {
    const t = await start(kyr, { seed: 'r0', party });
    expect(FallAwaited.of(t.campaign.module, 't__rats')).toBe(false);
    expect(Environment.terms(t.world, 't__rats')?.morale).toBe(true);
    // Routed, with nowhere to fall back to, they go off to their holes (Aftermath).
    const c = t.campaign as unknown as { world: { apply(c: unknown[]): unknown }; commit(w: unknown): void };
    const rout = (band: string) => c.commit(c.world.apply([
      { kind: 'assert', call: { kind: 'call', name: 'routed', args: [band] } },
      { kind: 'retract', call: { kind: 'call', name: 'at', args: [band, 't__hall'] } }]));
    rout('t__rats');
    await away(t);
    expect(t.where('t__pit_top_newcomers')).toBe('t__hall');
    const told = t.leaf.situation.join(' ') + JSON.stringify(t.leaf);
    expect(told).toContain(DeepTime.said.routed);
    expect(told).not.toContain('The dead you left here');
    // The newcomers too: put to flight, the next band comes into the room they held.
    expect(FallAwaited.of(t.campaign.module, 't__pit_top_newcomers')).toBe(false);
    rout('t__pit_top_newcomers');
    await away(t);
    expect(t.where('t__pit_top_newcomers2')).toBe('t__hall');
  });
});
