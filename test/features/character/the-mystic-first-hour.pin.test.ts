import { describe, expect, it } from 'bun:test';
import { EngineHost } from '../../../web/engine/engine-host';
import { Journey } from '../../../src/session/journey';
import { FirstHour } from '../../support/first-hour';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Character › The mystic's first hour (OR-2440): on the
// reference seed, a telepath made by the engine's own creation (the calling and its way chosen, the rest as the making
// draws it) goes over to the house of the town's second trader, who trades in what the woods give, and reads under the
// talk of prices what the trader keeps back (Empathy, a power point): unease over a ring in the chest, come up off a
// dead hand. Known, it can be asked after, and the ring is let go at half its price, a ward a mystic in cloth has a use
// for. At every step the mystic's points stand between none and their most. Nobody else is told: a warrior at the same
// table is offered no reading and no ring (the first town stays thin to the rest).
const begun = async (calling: string, way?: string) => {
  const host = new EngineHost(() => undefined);
  await host.handle({ kind: 'world', seed: FirstHour.seed });
  await host.handle({ kind: 'creation' });
  await host.handle({ kind: 'creation', step: 'calling', value: calling });
  if (way) { await host.handle({ kind: 'creation', step: 'specialty', value: way }); }
  // The first town's table is the claim, not the opening's: begun without it (7 December, OR-7910's every life).
  await host.handle({ kind: 'set-out', opening: 'none' });
  const s = host.played!, c = s.campaign, j = Journey.of(s, true);
  const dealer = c.module.entities.find(e => /_innkeeper$/.test(e.id) && e.type === 'group')!.id;
  const name = c.module.entities.find(e => e.id === dealer.replace(/_innkeeper$/, '_taproom'))!.name.replace(/'s house$/, '');
  const me = () => c.readout.creatures.find(x => x.id === c.readout.partyIds[0])!;
  const price = () => c.world.number({ kind: 'call', name: 'price', args: [`${dealer}_ring_of_protection_1`] });
  const labels = () => j.choices().map(r => r.label);
  const step = async (...labels: string[]) => {
    for (const l of labels) {
      await j.play(l);
      expect(me().state.mana).toBeGreaterThanOrEqual(0);
      expect(me().state.mana).toBeLessThanOrEqual(me().base.maxMana);
    }
  };
  await step(labels().find(l => /^To the landing at /.test(l))!, `To ${name}'s house`, `Talk to ${name}`);
  return { me, price, labels, step, name };
};
describe('Character › The mystic\'s first hour', () => {
  it('reads what the trader keeps back, and has the ring at half its price', async () => {
    const h = await begun('mystic', 'telepath'), most = h.me().base.maxMana;
    expect([h.me().classId, h.me().traits?.includes('telepath'), h.me().state.mana]).toEqual(['mystic', true, most]);
    const read = `Have ${h.me().name} reach for what ${h.name} feels`, ask = `Ask ${h.name} about the ring in the chest`;
    expect(h.labels()).toContain(read);
    expect(h.labels()).not.toContain(ask);
    expect(h.price()).toBe(300);
    await h.step(read);
    expect(h.me().state.mana).toBe(most - 1);
    await h.step(ask);
    expect(h.price()).toBe(150);
  }, 60000);
  it('offers a warrior at the same table no reading and no ring', async () => {
    const h = await begun('warrior');
    expect(h.labels().filter(l => /reach for what|about the ring in the chest/.test(l))).toEqual([]);
  }, 60000);
});
