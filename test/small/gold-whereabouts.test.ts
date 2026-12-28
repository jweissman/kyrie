import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Stakes } from '../../src/presentation/stakes';
import { Companions } from '../../src/process';
import { Outmatched } from '../../src/presentation/outmatched';
import { LightSought } from '../../src/presentation/light-sought';
import { CompanyRecall } from '../../src/presentation/company-recall';
import { Means } from '../../src/presentation/means';
import { AimWords } from '../../src/presentation/aim-words';
import { AimLeading } from '../../src/presentation/aim-lead';
import { ModuleWriter } from 'kyr-lang';

// The gold's other parts read where the company knows someone to be, never where the world has them (OR-881, after
// OR-880's main path; knowledge belongs to characters, truth to the world): an aim written toward a person, whoever
// would go along, who sells a light, the seller of what a barred way needs, and the words an aim introduces a stranger
// by. Hythe: the green the company stands on, the lane a step off where Osric the eel-man and Hob the hired hand stand,
// Mabel's shop off the lane, and a dark cellar under the green. Seen on the lane and left, Osric goes into the shop
// unseen.
const hamlet = (more = '') => `
  Place hythe "Hythe" is settlement.
  Place green "the green" is room within hythe outdoors.
  Place lane "the lane" is room within hythe outdoors.
  Place shop "Mabel's shop" is room within hythe indoors.
  Place cellar "the cellar" is room within hythe underground.
  Passage g_l "the lane gate" is path between green and lane.
  Passage shop_door "the shop door" is door between lane and shop.
  Passage stair "the cellar stair" is passage between green and cellar.
  Initially Assert unlit(cellar).
  Person osric "Osric" at lane { Role "an eel-man". Ancestry human. Peaceable. Pronouns he. }
  Person mabel "Mabel" at shop { Role "a chandler". Ancestry human. Peaceable. Pronouns she.
    Sells torch for 1 coin from 4. }
  Relation metOsric(group).
  Rule osric_met when at(party, lane) and at(osric, lane) { Assert metOsric(party). }
  Rule osric_goes when at(party, green) and metOsric(party) and at(osric, lane) {
    Retract at(osric, lane). Assert at(osric, shop). }
  Company party "You" of 1 at green.
  ${more}
  Goal false.`;
const gold = (t: Tiny) => t.gold.map(a => a.label);

describe('an aim written toward someone', () => {
  it('leads to where the company last saw them: never seen, nowhere; moved unseen, where they were', async () => {
    const t = await Tiny.start(hamlet('Objective seek when true toward osric "Find {osric}.".'), { horizon: ['belongings'] });
    t.follow('seek');
    const seek = t.campaign.module.objectives!.find(o => o.id === 't__seek')!;
    const known = (id: string) => CompanyRecall.whereabouts(t.campaign, t.screen, id);
    // Never seen: his address is nowhere the company knows, and nothing is gold (before: the lane, where he stood).
    expect(Stakes.addresses(t.campaign, seek, known)).toEqual(new Set());
    expect(gold(t)).toEqual([]);
    // Seen on the lane, and gone into the shop while the company crossed back to the green: the lane, not the shop.
    await t.play('To the lane', 'To the green');
    expect(t.where('t__osric')).toBe('t__shop');
    expect(Stakes.addresses(t.campaign, seek, known)).toEqual(new Set(['t__lane', 't__hythe']));
    expect(gold(t)).toEqual(['To the lane']);
    // On the lane he is not there: the company sees that he is gone, knows no more where he is, and the gold does not
    // go on into the shop where he is (before: the shop's door). Read as at the aim still ('here'), it had been led on
    // into the rooms beyond, and from each of them back to the lane (gold-rounds-c, talirawe).
    await t.play('To the lane');
    expect(known('t__osric')).toBeUndefined();
    expect(AimLeading.at(t.campaign, t.screen)?.source).toBe('toward');
    expect(gold(t)).toEqual([]);
  }, 60000);
});

// The wager won, the bell in hand, and the page fifteen turns on the green "of no way there from here", the innkeeper
// who holds the money behind the inn's door a step off (kite's and a1's wager and lost sister: OR-12163).
describe('an aim that names a stranger of this town', () => {
  const to = (who: string) => `Objective pay when true toward ${who} "Take the bell to {${who}}, who holds the money.".`;
  const led = async (who: string, more = '') => {
    const t = await Tiny.start(hamlet(to(who) + more).replace('of 1 at green', 'of 1 at lane').replace('at lane { Role "an eel',
      'at cellar { Role "an eel'), { horizon: ['inhabitants', 'belongings', 'services'] });
    t.follow('pay');
    return gold(t);
  };
  it('leads to the shop their sign hangs over', async () => {
    expect(await led('mabel')).toEqual(['To Mabel\'s shop']);
  }, 60000);
  it('leads there too where the company has known them by name from the first', async () => {
    expect(await led('mabel', ' Initially Assert acquainted(mabel, party).')).toEqual(['To Mabel\'s shop']);
  }, 60000);
  it('leads nowhere to one who keeps no house of trade: nobody has said which room is his', async () => {
    expect(await led('osric')).toEqual([]);
  }, 60000);
});

describe('whoever would go along', () => {
  it('is someone the company knows where to find', async () => {
    const t = await Tiny.start(hamlet(`Person hob "Hob" at lane { Role "a hired hand". Ancestry human. Calling warrior.
      Peaceable. Pronouns he. }
      Initially Assert willing(hob, party). Initially Set hire(hob) to 0.`), { horizon: ['belongings'] });
    // Willing, and never seen: the help to be had is no one the company could go to (before: Hob, at the lane).
    expect([...Companions.possible(t.campaign)]).toEqual(['t__hob']);
    expect(Outmatched.hand(t.campaign)).toBeUndefined();
    await t.play('To the lane', 'To the green');
    expect(Outmatched.hand(t.campaign)).toEqual({ who: 't__hob', at: 't__lane', by: 't__lane', near: true,
      act: expect.stringMatching(/^go\(.*t__lane\)$/) });
  }, 60000);
});

describe('who sells what the company wants', () => {
  it('sells it at the shop the company knows they keep, never where they stand unseen', async () => {
    // Mabel gone out to the lane unseen, as the company comes to Hythe: her shop is known by its sign, she is not.
    const t = await Tiny.start(hamlet(`Objective rats when true toward cellar "Clear the rats out of {cellar}.".
      Initially Set quantity(party, gold) to 5.`), { horizon: ['belongings'], party: [{ name: 'Ilse', raceId: 'elf', classId: 'thief', outfit: 'own' }] });
    t.follow('rats');
    t.campaign.commitWorld(t.world.apply([{ kind: 'retract', call: ModuleWriter.call('at', 't__mabel', 't__shop') },
      { kind: 'assert', call: ModuleWriter.call('at', 't__mabel', 't__lane') }]));
    t.look();
    // The dark ahead down the cellar stair, nothing to see by: Mabel sells a light, at her shop (before: the lane).
    expect(LightSought.of(t.campaign, t.screen)).toEqual({ sellers: new Set(['t__mabel']), shops: new Set(['t__shop']) });
    expect(Means.sources(t.campaign, ['torch'])).toEqual([{ seller: 't__mabel', kind: 'torch', at: 't__shop' }]);
  }, 60000);
  it('is no one in a town the company has never been in', async () => {
    const t = await Tiny.start(hamlet(`Place ashby "Ashby" is settlement.
      Place stall "the oil stall" is room within ashby indoors.
      Person orm "Orm" at stall { Role "an oilman". Ancestry human. Peaceable. Pronouns he. Sells rope for 1 coin from 2. }`), { horizon: ['belongings'] });
    expect(Means.sources(t.campaign, ['rope'])).toEqual([{ seller: 't__orm', kind: 'rope' }]);
  }, 60000);
});

// Kellen keeps the shrine at Ramrehes; an aim that leads to him, never met, says who he is and where he is found. Gone
// down to Millholm's mill unseen, the words still say where he keeps, as whoever gave the aim would.
describe('an aim\'s words of a stranger', () => {
  it('say where they keep, never where they have gone unseen', async () => {
    const t = await Tiny.start(`
      Place ramrehes "Ramrehes" is settlement.
      Place shrine "the shrine" is room within ramrehes indoors.
      Place millholm "Millholm" is settlement.
      Place mill "the mill" is room within millholm indoors.
      Place hythe "Hythe" is settlement.
      Place green "the green" is room within hythe outdoors.
      Company party "You" of 1 at green.
      Person kellen "Kellen" at shrine { Role "a priest". Ancestry human. Peaceable. Pronouns he. }
      Entity stilled: fact "The dead are still.".
      Objective tell when true "The dead are still. {kellen} will want to know.".
      Objective pay when true "You owe {kellen} {quantity(party, gold)} coin.".
      Goal false.`, { horizon: ['belongings'] });
    const tell = t.campaign.module.objectives!.find(o => o.id === 't__tell')!;
    // By name, his calling's first words and where he is found (OR-1690: never his whole description).
    expect(AimWords.render(t.world, tell)).toBe('The dead are still. Kellen, a priest at Ramrehes, will want to know.');
    // Between commas before a sum as before a word.
    expect(AimWords.render(t.world, t.campaign.module.objectives!.find(o => o.id === 't__pay')!))
      .toMatch(/^You owe Kellen, a priest at Ramrehes, \d+ coin\.$/);
    t.campaign.commitWorld(t.world.apply([{ kind: 'retract', call: ModuleWriter.call('at', 't__kellen', 't__shrine') },
      { kind: 'assert', call: ModuleWriter.call('at', 't__kellen', 't__mill') }]));
    expect(t.where('t__kellen')).toBe('t__mill');
    expect(AimWords.render(t.world, tell)).toContain('at Ramrehes');
    expect(AimWords.whereabouts(t.world, 't__kellen')).toEqual(['t__shrine', 't__ramrehes']);
  }, 60000);
});
