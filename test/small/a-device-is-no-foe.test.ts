import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { ToldWalk } from '../support/told-walk';
import { DeepRooms } from '../../src/world/deep/deep-rooms';
import type { DeepPurpose } from '../../src/world/deep/deep-purposes';
import { FourWords } from '../../src/frame/four-words';
import { RowDepth } from '../../src/frame/row-depth';
import barrow from '../../data/generation/deep/barrow.json';
import deep from '../../data/generation/deep/deep.json';
import singing from '../../data/generation/deep/singing.json';
import waterworks from '../../data/generation/deep/waterworks.json';

// What a generated site sets in a room and is no one is a thing with acts of its own, never someone to fight
// (OR-10873; impatient-presser-v3-4, P52: "Attack a blasting charge — Easily won", then "The fight is won: the blasting
// charge has fallen", its portrait DEAD, and 165 experience). Every device of every site's, not the charge alone.
type Device = NonNullable<DeepPurpose['devices']>[number];
const devices = [barrow, deep, singing, waterworks].flatMap(p => (p as unknown as DeepPurpose).devices ?? []);
const room = (d: Device) => `
  Place hall "the hall" is room indoors.
  Company party "You" of 1 at hall.
${DeepRooms.placed(d, 'hall', 2).join('\n')}
  Goal false.`;
const start = async (d: Device) => {
  const t = await Tiny.start(room(d), { horizon: ['conflict', 'probing'], party: [{ name: 'Tam', raceId: 'human', classId: 'warrior' }], pages: true });
  return { t, walk: new ToldWalk(t.journey) };
};
const acts = (t: Tiny) => [...t.glance.offer!.primary, ...t.glance.offer!.rest].map(o => o.label);
const hp = (t: Tiny) => t.campaign.readout.creatures[0]!.state.hp;
const state = (t: Tiny, s: string) => t.world.test({ kind: 'call', name: 'state', args: ['t__hall_device', `t__${s}`] });
describe('a device a site sets in a room', () => {
  it('is a thing on its page, with acts of its own and no attack, whatever it is', async () => {
    expect(devices.length).toBeGreaterThan(4);
    for (const d of devices) {
      expect(DeepRooms.placed(d, 'hall', 2).join('\n')).not.toMatch(/\bPerson\b/);
      const { t } = await start(d), screen = t.journey.screen();
      expect([d.label, screen.people.map(p => p.name)]).toEqual([d.label, []]);
      expect([d.label, acts(t).filter(a => /Attack/.test(a))]).toEqual([d.label, []]);
      expect([d.label, acts(t).some(a => a.includes(d.label.replace(/^an? /, '')))]).toEqual([d.label, true]);
    }
  }, 9000);
  const charge = devices.find(d => d.label === 'a blasting charge')!;
  it('a charge is made safe, and says so', async () => {
    const { t, walk } = await start(charge);
    await walk.played(['Draw the fuse of the blasting charge', 'pass']);
    expect(t.journey.page).toContain('lies in two halves');
    expect([state(t, 'made_safe'), state(t, 'gone_off')]).toEqual([true, false]);
    expect(walk.breaches).toEqual([]);
  });
  it('or goes off, and hurts whoever had a hand on it', async () => {
    const { t, walk } = await start(charge), was = hp(t);
    await walk.played(['Draw the fuse of the blasting charge', 'fail']);
    expect(t.journey.page).toMatch(/goes off\./);
    expect([state(t, 'gone_off'), hp(t) <= was]).toEqual([true, true]);
    expect(walk.breaches).toEqual([]);
  });
  // Its row says it is done from afar, whole on a phone (OR-11569: "Set the blasting charge off", read as setting it
  // off in one's own face); the fuse's, which may hurt whoever draws it, asks first and leads no page.
  it('says of each act on it whether it may hurt whoever does it, before it is pressed', async () => {
    const { t } = await start(charge), rows = t.screen.things.flatMap(x => x.acts);
    expect(rows.map(a => [RowDepth.intent(a.label), !!a.risk])).toEqual([['Draw the fuse', true],
      ['Pelt the blasting charge from afar', false]]);
    expect(t.glance.offer!.primary.map(o => o.command)).not.toContain('t__hall_device_draw');
  });
  it('is called by the act its row does, and never a look at it, where the menu holds no row for it (OR-14263)', async () => {
    const { t } = await start(charge), menu = { choices: [], scene: { subjects: [], near: [], far: [], you: [] } };
    expect(FourWords.titles({ glance: t.glance, screen: t.screen, menu: menu as never }).get('t__hall_device#look'))
      .toBe('Pelt the blasting charge from afar');
  });
  it('or is set off from outside, to no harm', async () => {
    const { t, walk } = await start(charge), was = hp(t);
    await walk.played('Pelt the blasting charge from afar');
    expect([state(t, 'gone_off'), hp(t)]).toEqual([true, was]);
    expect(t.journey.page).not.toMatch(/The fight is won|experience/);
    t.look();
    expect(acts(t).filter(a => /fuse|Pelt the/.test(a))).toEqual([]);
    expect(walk.breaches).toEqual([]);
  });
  // The air shaft's rats, beside it, had neither been hurt nor told of (impatient-presser-v3-6, P33: OR-11587).
  it('and catches whoever is in the room with it, told on the page', async () => {
    const rats = 'Person rats "the rats" at hall { Role "a brown rat". Species wolf. Numbers 3. Level 1. Lair hall. }';
    const t = await Tiny.start(room(charge).replace('  Goal false.', `  ${rats}\n  Goal false.`),
      { horizon: ['conflict', 'probing', 'inhabitants'], party: [{ name: 'Tam', raceId: 'human', classId: 'warrior' }], pages: true });
    const pack = () => t.campaign.readout.creatures.slice(1).reduce((n, c) => n + c.state.hp, 0), was = pack();
    const own = hp(t);
    await new ToldWalk(t.journey).played('Pelt the blasting charge from afar');
    expect(t.journey.page).toMatch(/It goes off beside them\. The wolf (?:fails to )?resists? /);
    expect([state(t, 'gone_off'), pack() < was, hp(t)]).toEqual([true, true, own]);
  });
});
