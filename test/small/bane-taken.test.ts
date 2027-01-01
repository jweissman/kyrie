import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'fs';
import { DeepSites } from '../../src/world/deep/deep-sites';
import { KyrTemplates } from '../../src/world/kyr-template';
import { Tiny } from '../support/tiny';

// What the keeper of a deep site cannot bear (DeepSites.bane), come to in its room: taking it is the aim's step, gold.
// Written as holding while it is not carried, the aim was not for having it (ProcessNeeds.named; OR-11551), and in the
// embalmers' room of s7's barrow, the jar of noonlight on the page, the page said that nothing there was known to hold
// what the aim waited on (OR-12559).
const written = (group: string, more: Record<string, string>) => KyrTemplates.group(DeepSites.template, group,
  { id: 'bane', item: 'noonlight', room: 'embalmers', ...more }, 'deep sites').join('\n');
const halls = `
  Place halls "the halls of the dead" is site.
  Place gallery "the long gallery" is room within halls underground.
  Place embalmers "the embalmers' room" is room within halls underground.
  Place crypt "the crypt" is room within halls underground.
  Passage arch "an arch" is path between gallery and embalmers.
  Passage crack "a crack" is path between gallery and crypt.
  ${written('bane', { fact: '"What sleeps here cannot abide the day."', name: '"a jar of noonlight"', seen: '"A jar stands in a niche."' })}
  ${written('baneaim', { until: '', aim: '"Find the jar of noonlight in the embalmers\' room."' })}
  Company party "You" of 1 at gallery. Initially Assert established(bane). Initially Assert knows(party, bane).
  Goal false.`;
describe('what a keeper cannot bear, known of', () => {
  const at = async (...ways: string[]) => {
    const t = (await Tiny.start(halls, { horizon: ['inhabitants', 'probing', 'belongings'],
      party: [{ name: 'Moll', raceId: 'human', classId: 'cleric' }] })).follow('bane_aim');
    for (const way of ways) { await t.perform(way); }
    return t;
  };
  const taken = ['go(t__arch,t__embalmers)', 'take_item(t__bane_item,t__member_party_1)'];
  it('is the aim\'s step where it lies, and the aim is done with once it is carried', async () => {
    expect((await at()).gold.map(a => a.exit)).toEqual(['exit:t__embalmers']);
    const t = await at(taken[0]!);
    expect([t.gold.map(a => a.label), t.glance.continuance?.kind]).toEqual([['Look at a jar of noonlight'], 'step']);
    expect((await at(...taken)).screen.aims ?? []).toEqual([]);
  });
  // The pack too heavy for a pouch of coins, she had set it down in the hall of the bones, and the page there led her
  // away from it, back to the empty room.
  it('is its step again where it was set down, and nowhere else', async () => {
    const t = (await at(...taken, 'go(t__arch,t__gallery)', 'put_item(t__bane_item)')).follow('bane_aim');
    expect(t.gold.map(a => a.label)).toEqual(['Look at a jar of noonlight']);
  });
});

// The same form as an author writes it: held while the thing was not carried, an aim had no step where the thing lay,
// though the row was gold. The lines are the adventures' own, over a yard with the thing in it (OR-12560).
describe('a thing an aim is for having', () => {
  const aimed = (file: string, id: string) => readFileSync(`data/${file}.kyr`, 'utf8').split('\n')
    .find(l => l.trim().startsWith(`Objective ${id} `))!.replace('{ruin}', 'the yard');
  for (const [id, known, kind, file] of [['tithe', 'tithe_told', 'old_tithe', 'goings-on/oldcoin/situation'],
    ['book_in_tower', 'book_above', 'spellbook_kind', 'adventures/romance/abbey']] as const) {
    it(`is the step where it lies, and the aim is done with once it is carried (${id})`, async () => {
      const t = (await Tiny.start(`Place tower "the yard" is room. Place lane "the lane" is room.
        Passage gap "a gap" is path between tower and lane.
        Entity ${known}: fact "It lies in the yard.". Kind ${kind} "a thing of worth" is treasure worth 30 weighing 2.
        Item prize is ${kind} at tower. Company party "You" of 1 at tower. Initially Assert established(${known}).
        Initially Assert knows(party, ${known}).
        ${aimed(file, id)}
        Goal false.`, { horizon: ['inhabitants', 'probing', 'belongings'] })).follow(id);
      expect([t.gold.map(a => a.label), t.glance.continuance?.kind]).toEqual([['Look at a thing of worth'], 'step']);
      await t.perform('take_item(t__prize,t__member_party_1)');
      expect(t.screen.aims ?? []).toEqual([]);
    });
  }
});
