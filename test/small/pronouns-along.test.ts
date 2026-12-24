import { describe, expect, it } from 'bun:test';
import { CampaignReading } from '../../src/presentation/campaign-reading';
import { Tiny } from '../support/tiny';

// A character is spoken of on their sheet in the words chosen for them, whoever goes along (OR-10879;
// careful-reader-v3-8, #44, #45, #90: "she, her" chosen, and "they are sly; their manner" once Aled had joined), and
// one who joins in the words they had before.
const yard = `
  Place yard "the yard" is room at 0, 0 outdoors.
  Company party "You" of 1 at yard.
  Person aled "Aled Hale" at yard { Role "a miller". Ancestry human. Calling warrior. Peaceable. Pronouns he. }
  Action free(actor: group, site: place) "Cut Aled loose" {
    Requires able(actor) and company(actor) and at(actor, site) and not travelsWith(aled, actor).
    Resolve enlist(aled, actor).
    On success { Assert travelsWith(aled, actor). } }
  Goal false.`;
describe('a sheet\'s pronouns', () => {
  it('are the hero\'s own with someone along, and theirs who joined', async () => {
    const t = await Tiny.start(yard, { horizon: ['inhabitants'], party: [{ name: 'Sibyl', raceId: 'human', classId: 'warrior', pronouns: 'she' }] });
    const said = () => t.world.related('memberOf').filter(r => r.args[1] === 'party')
      .map(r => CampaignReading.pronoun(t.campaign, r.args[0]!)).sort();
    expect(said()).toEqual(['she']);
    await t.play('Cut Aled loose');
    expect(said()).toEqual(['he', 'she']);
  });
});
