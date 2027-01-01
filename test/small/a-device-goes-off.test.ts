import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { ToldTimes } from '../support/told-times';
import { ScreenModel } from '../../src/ui/screen-model';

// A told time is a promise the world keeps (OR-10192; impatient-presser-v3-1, P68-P85): "In a few minutes the
// blasting charge will go off" was said at the crossing, the company went on, and hours later, come back, the same
// words, the charge never having gone off. The world's warning holds only while the company stays (inhabitants.kyr's
// temper_let_go): said so, and kept: stood against, it goes off at once; gone from, it is let go.
const crossing = `
  Place yard "the crossing" is room.
  Place lane "the lane" is room.
  Passage arch "the arch" is path between lane and yard taking 15 minutes.
  Company party "You" of 1 at lane.
  Person charge "a blasting charge" at yard { Role "a charge". Device bomb. Level 1. Temperament obedient. Lair yard. }
  Goal false.`;
const said = (t: Tiny) => (t.leaf.exchange?.lines ?? []).map(l => l.text).join(' ');
describe("a device's told time", () => {
  it("is said as the company's to stay out, and kept: stood against, it goes off at once", async () => {
    const t = await Tiny.start(crossing, { horizon: ['inhabitants'], unread: true });
    await t.perform('go(t__arch,t__yard)');
    expect(said(t)).toContain('Stay, and in 10 minutes the blasting charge will go off.');
    // The way out is no wait to it: gone, the warning is let go.
    const offered = [...t.glance.offer!.primary, ...t.glance.offer!.rest];
    expect(offered.filter(o => o.marks.some(m => m.kind === 'warned')).map(o => o.label)).toEqual(['Stand your ground']);
    await t.play('Stand your ground');
    expect([t.world.test({ kind: 'call', name: 'warned', args: ['t__charge', 'party'] }),
      t.campaign.history.at(-1)!.combat.some(e => e.type === 'attack')]).toEqual([false, true]);
  });
  it('is let go by one that leaves, and said again only as anew', async () => {
    const t = await Tiny.start(crossing, { horizon: ['inhabitants'] });
    const times = new ToldTimes(), kept = () => times.kept(t.campaign, ScreenModel.build(t.campaign));
    await t.perform('go(t__arch,t__yard)');
    const first = kept();
    await t.perform('go(t__arch,t__lane)');
    expect(t.world.test({ kind: 'call', name: 'warned', args: ['t__charge', 'party'] })).toBe(false);
    const away = kept();
    await t.perform('go(t__arch,t__yard)');
    expect(said(t)).toContain('Stay, and in 10 minutes the blasting charge will go off.');
    // Held by the telling's contract (ToldContract's ToldTimes): no promise broken, gone and come back.
    expect([...first, ...away, ...kept()]).toEqual([]);
  });
  // Gone off, it is no bar and said to be none, there or come back to (OR-10564, read once in the deep and not again).
  it('gone off, is said to stand across no way', async () => {
    const t = await Tiny.start(crossing, { horizon: ['inhabitants'],
      party: [{ name: 'Tam', raceId: 'human', classId: 'warrior', level: 14 }], unread: true });
    await t.perform('go(t__arch,t__yard)');
    await t.play('Stand your ground');
    expect(t.world.test({ kind: 'call', name: 'dead', args: ['t__charge'] })).toBe(true);
    const barred = () => [said(t), t.campaign.history.at(-1)!.response ?? '',
      ...[...t.glance.offer!.primary, ...t.glance.offer!.rest].map(o => o.label)]
      .filter(x => /across the way|Attack/.test(x));
    expect(barred()).toEqual([]);
    await t.perform('go(t__arch,t__lane)');
    await t.perform('go(t__arch,t__yard)');
    expect(barred()).toEqual([]);
  });
});
