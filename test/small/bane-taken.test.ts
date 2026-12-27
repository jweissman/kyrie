import { describe, expect, it } from 'bun:test';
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
