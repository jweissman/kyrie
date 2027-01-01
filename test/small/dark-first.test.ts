import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import type { Frame } from '../../src/creation/protocol';
import { MenuTree } from '../../src/frame/menu-tree';

// In the dark, the light first, before any danger (the laboratory, 15 November: beside the beetles in the dark the
// four had led with "Attack", the lantern second, and a blind walker took the first and died).
const face = `
  Place gallery "the gallery" is room underground.
  Place face "the working face" is room underground.
  Passage cut "the cutting" is passage between gallery and face.
  Initially Assert unlit(gallery). Initially Assert unlit(face).
  Company party "You" of 1 at gallery.
  Person beetles "the beetles in the spoil" at face {
    Role "beetles as long as a forearm". Species beetle. Numbers 1. Level 1. Temperament defensive. Lair face.
  }
  Goal false.`;

describe('in the dark, beside a danger', () => {
  it('leads with the light, then the danger', async () => {
    const t = await Tiny.start(face, { horizon: ['inhabitants', 'belongings'], unread: true });
    await t.perform('go(t__cut,t__face)');
    expect(t.glance.acts[0]?.why).toBe('dark');
    expect(t.glance.offer?.primary[0]?.type).toBe('light');
    expect([t.costs.region, t.costs.world]).toEqual([undefined, undefined]);
  });
  // With an aim followed, the light is its next step, in gold: the gold had gone out on every dark threshold the aim
  // led over (the laboratory's blind walks).
  it('gilds the light, with an aim followed', async () => {
    const t = await Tiny.start(`${face.replace('Goal false.', '')}
      Objective spoil when true toward face "Clear the beetles out of {face}.".
      Goal false.`, { horizon: ['inhabitants', 'belongings'], follow: 'spoil', unread: true });
    await t.perform('go(t__cut,t__face)');
    expect(t.gold.map(a => a.why)).toEqual(['dark']);
  });
  // Come a second time into a town's crypt in pitch dark, a lantern carried, the gold had been on the way through it to
  // the old cisterns under the town, and the lantern's own row had no mark (careful-reader-v3-16, P113, 29 December):
  // a crypt is a room of its town, and only within a site had an aim waited on a light.
  it('gilds the light each time the aim goes on under a town in the dark, and then the way', async () => {
    const t = await Tiny.start(`
      Place ley "Ley" is settlement. Place church "the church" is room within ley indoors.
      Place crypt "the crypt" is room within ley underground 1 down.
      Place bones "the bone-house" is room within ley underground 1 down.
      Place old "the old cisterns" is site. Place gate "the gate-hall" is room within old underground.
      Passage stair "the crypt stair" is stair between church and crypt.
      Passage arch "the arch" is passage between crypt and bones. Passage gap "the gap" is passage between bones and gate.
      Initially Assert unlit(crypt). Initially Assert unlit(bones). Initially Assert unlit(gate).
      Objective sister when not been(party, gate) toward gate "Find your sister in {old}.".
      Company party "You" of 1 at church.
      Goal false.`, { horizon: ['inhabitants', 'belongings', 'probing'],
      party: [{ name: 'Isot', raceId: 'human', classId: 'ranger', gear: ['candle', 'torch'] }] as never, follow: 'sister' });
    const gold = () => t.gold.map(a => a.label), led: string[][] = [];
    await t.play('Down to the crypt'); led.push(gold());
    await t.play('Light a torch', 'To the bone-house', 'To the crypt', 'Up to the church');
    await t.perform(t.campaign.offered().find(o => o.schema === 'douse_light')!.id);
    await t.play('Down to the crypt'); t.look(); led.push(gold());
    await t.play('Light a candle'); t.look(); led.push(gold());
    expect(led).toEqual([['Light a torch'], ['Light a candle'], ['To the bone-house']]);
  });
  // A torch bought for the deep was on no page of the dark stair: the four had the candle, packed before it, and the
  // torch stood on the company's own page (careful-reader-v3-11, P90 to P94).
  it('leads with the brightest light carried, and keeps the others among the place\'s own rows', async () => {
    const ways = ['stair', 'gate'].map(w => `Place ${w} "the ${w}" is room underground.
      Passage to_${w} "the low way" is passage between gallery and ${w}.`).join(' ');
    const t = await Tiny.start(face.replace('Goal', `${ways} Goal`), { horizon: ['inhabitants', 'belongings'],
      party: [{ name: 'Wynn', raceId: 'human', classId: 'ranger', gear: ['candle', 'torch'] }] as never });
    const framed = MenuTree.framed({ screen: t.screen, leaf: t.leaf } as unknown as Frame);
    const at = (page: number) => MenuTree.question(framed, { kind: 'place', page })!.place!;
    const first = at(0), pages = Array.from({ length: first.page.own! }, (_, n) => at(n).rows.map(r => r.label));
    expect(pages[0]![0]).toBe('Light a torch');
    expect(pages.slice(1).flat()).toContain('Light a candle');
  });
});
