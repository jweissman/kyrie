import { describe, expect, it } from 'bun:test';
import { KyrTemplates } from '../../src/world/kyr-template';
import { SceneTold } from '../../src/frame/scene-told';
import type { Tiny } from '../support/tiny';
import { TinyCrypt } from '../support/tiny-crypt';

// What the page tells of as a thing lying there is there to be taken (OR-12257): "The priest's candle is in the owl's
// nest", it had said, and a company in want of a light found no row that took it; a choirboy's hat hung in the
// spider's web, and whoever had lost it was never given it.
describe('what the beast of the crypt had of the church\'s', () => {
  it('is there to be taken once the beast is dead, and to be given back', async () => {
    const t = await TinyCrypt.start({ foe: 'owl' }), nest = 'The priest\'s candle is in the owl\'s nest.';
    const seen = () => (t.campaign.history.at(-1)!.perceptions ?? []).map(p => p.text);
    const act = (id: string) => t.campaign.offered().find(o => o.id.startsWith(id))?.id;
    const carried = () => t.journey.holds('carries', 'party', 't__v_crypt_lost');
    const [take, give] = ['take_item(party,t__v_crypt_lost', 't__v_crypt_returned'];
    await t.play('To the green', 'a torch: Light');
    for (const [way, to] of [['shrine_door', 'shrine'], ['crypt_stair', 'crypt'], ['crypt_arch', 'crypt_bones']]) {
      await t.perform(`go(t__v_${way},t__v_${to})`);
    }
    expect([seen().includes(nest), act(take)]).toEqual([false, undefined]);
    await t.perform(`attack(${TinyCrypt.foe})`);
    expect(seen()).toContain(nest);
    await t.perform(act(take)!);
    expect(carried()).toBe(true);
    expect(seen()).not.toContain(nest);
    await t.perform('go(t__v_crypt_arch,t__v_crypt)'); await t.perform('go(t__v_crypt_stair,t__v_shrine)');
    await t.perform(act(give)!);
    expect(carried()).toBe(false);
  });
  // As an aim ended with it carried, the page had said "Give {region__s1_priest} back the altar-cloth", the act's own
  // name as its template writes it, in two lives of three (OR-14045).
  it('is said by the name of whoever it is for as an aim ends, and no page of the walk leaves a name unfilled', async () => {
    const drawn = (t: Tiny) => [...SceneTold.of({ screen: t.screen, leaf: t.leaf, subjects: [] }), t.glance.next,
      ...t.glance.acts.map(a => [a.label, a.note]), t.campaign.offered().map(o => o.name)];
    const braced = (t: Tiny): string[] => JSON.stringify(drawn(t)).match(/\{\w+__\w+\}/g) ?? [];
    const t = await TinyCrypt.start({ foe: 'owl' }, ['warrior'],
      'Objective light when not carries(party, v_crypt_lost) toward v_crypt_bones "Find a light.".');
    await t.play('To the green', 'a torch: Light'); t.follow('light');
    const left = braced(t);
    for (const step of ['go(t__v_shrine_door,t__v_shrine)', 'go(t__v_crypt_stair,t__v_crypt)',
      'go(t__v_crypt_arch,t__v_crypt_bones)', `attack(${TinyCrypt.foe})`]) { left.push(...braced(await t.perform(step))); }
    await t.perform(t.campaign.offered().find(o => o.id.startsWith('take_item(party,t__v_crypt_lost'))!.id);
    expect([t.glance.next?.text, t.glance.next?.at]).toEqual(['Give Aiden back the candle', 'the church']);
    expect([...left, ...braced(t)]).toEqual([]);
  });
  it('is a thing that lies there, wherever the page says that one does', () => {
    const had = TinyCrypt.sections('foe').filter(x => KyrTemplates.said([x], 'lost').length);
    expect(had.map(x => x.option)).toEqual(['kite', 'spider', 'owl']);
    for (const { lines } of had) {
      for (const made of ['Item {t}_crypt_lost ', 'Observe {t}_crypt_bones_lost ']) {
        expect(lines.filter(l => l.includes(made)).length).toBe(1);
      }
    }
  });
});
