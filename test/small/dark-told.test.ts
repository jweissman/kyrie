import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { SceneTold } from '../../src/frame/scene-told';
import { MenuTree } from '../../src/frame/menu-tree';

// The dark told truly (the second blind playtest, 15 November: "You have no light to see by. A torch or a candle is a
// coin at a chandler's" was said, in both runs, to a company carrying a torch, a candle and the Light spell). The dark
// itself is the engine's to say, never the page's (OR-2310: its "It is dark here." over the undercroft's one sentence
// heard; SceneTold, OR-2413: the engine's note, every client drawing it): a company that can make a light is told
// nothing more, its lighting acts below; one the engine says has no light, and none it can make, where a light is had.
describe('the dark', () => {
  it('sends to the chandler only a company with nothing to light', async () => {
    const t = await Tiny.start(`Place cellar "the cellar" is room indoors.
      Initially Assert unlit(cellar).
      Company party "You" of 1 at cellar.`, { horizon: ['belongings'] });
    expect(t.screen.dark).toBe(true);
    expect(t.glance.need).toContain('Dark, a light to hand');
    expect(SceneTold.dark(t.screen, t.glance.need)).toBeUndefined();
    // Nor does the question's telling say it (Question.told), which every client draws.
    expect(MenuTree.question(t, { kind: 'place' }).told?.some(p => p.kind === 'dark')).toBe(false);
    const way = { blocked: undefined } as unknown as (typeof t.screen.exits)[number];
    const bare = { ...t.screen, items: t.screen.items.filter(i => !i.light), exits: [way] };
    expect(SceneTold.dark(bare, ['No light'])).toBe(SceneTold.unlit);
    expect(SceneTold.dark(bare, undefined)).toBeUndefined();
    // Nor a prison, no way out of it to be taken (the oubliette's pit, OR-7923): no chandler's is within reach.
    expect(SceneTold.dark({ ...bare, exits: [] }, ['No light'])).toBeUndefined();
    expect(SceneTold.dark({ ...bare, exits: [{ ...way, blocked: 'Sheer walls.' }] }, ['No light'])).toBeUndefined();
  });
  // "You take a lantern." and then "No light.", there and in every dark room after, with no word that it was dry,
  // in the cisterns' doorway (a blind play of 1 January, T14; OR-14229); and another was sent for a torch to a
  // chandler's that the town had not got.
  it('says that a lantern taken up is dry, and where oil or a light is sold, by the name of a shop it knows', async () => {
    const t = await Tiny.start(`Place gate "the gate" is room outdoors. Place hall "the hall" is room underground.
      Passage steps "the steps" is passage between gate and hall. Initially Assert unlit(hall).
      Company party "You" of 1 at gate.
      Person nell "Nell" at gate { Role "a dealer". Ancestry human. Peaceable. Pronouns she.
        Sells lamp_oil for 1 coin from 9. Sells candle for 1 coin from 9. }
      Item found "a lantern" is lantern at gate. Goal false.`, { horizon: ['services', 'belongings'],
      party: [{ name: 'Wynn', raceId: 'human', classId: 'warrior', outfit: 'own' }] });
    await t.perform('go(t__steps,t__hall)');
    expect(t.glance.need).toEqual(['No light', 'A light is cheap at the gate.']);
    await t.perform('go(t__steps,t__gate)');
    await t.play('Take');
    expect(t.glance.need).toContain('The lantern is dry: lamp oil is sold here.');
    await t.perform('go(t__steps,t__hall)');
    expect(t.glance.need).toEqual(['No light', 'The lantern is dry: lamp oil is sold at the gate.']);
    expect(SceneTold.unlit).not.toContain('chandler');
  });
  // "In the dark you can hear Beatrix close by", of a woman never met, seen or told of (careful-reader-v3-11, P90): a
  // voice is nobody's name, in the scene, on her row and in its why, till a light shows her or she is spoken to.
  it('names nobody the company does not know, till a light shows them or they are spoken to', async () => {
    const world = `Place mouth "the mouth" is room outdoors. Place gallery "the gallery" is room underground.
      Passage inway "the way in" is passage between mouth and gallery.
      Initially Assert unlit(gallery).
      Company party "You" of 1 at mouth.
      Person bea "Beatrix" at gallery { Role "a warrior who came alone". Ancestry human. Peaceable. Pronouns she.
        Greets "Beatrix nods to you.". }
      Person miller "the miller" at gallery { Role "a miller". Ancestry human. Peaceable. Pronouns he. }
      Goal false.`;
    const start = async () => {
      const t = await Tiny.start(world, { horizon: ['inhabitants', 'belongings'],
        party: [{ name: 'Wynn', raceId: 'human', classId: 'ranger', gear: ['torch'] }] as never });
      return t.perform('go(t__inway,t__gallery)');
    };
    const page = (t: Tiny) => [...t.leaf.presence, ...t.glance.offer!.primary.map(o => o.label),
      ...t.screen.people.map(p => p.name)].join(' | ');
    const t = await start();
    expect(t.leaf.presence).toEqual(['In the dark you can hear people breathing close by.']);
    expect(page(t)).not.toContain('Beatrix');
    expect([t.journey.offers('Talk to someone$'), t.journey.offers('Talk to someone else')]).toEqual([true, true]);
    await t.perform('light_item(t__party_1__torch)');
    expect(page(t)).toContain('Beatrix, a warrior who came alone');
    // The torch out again: seen once, she is known.
    await t.perform('wait_hour');
    expect(t.leaf.presence.join(' ')).toMatch(/In the dark you can hear .*Beatrix/);
    const asked = await start();
    await asked.play('Talk to someone$');
    expect(page(asked)).toContain('Beatrix');
  });
});
