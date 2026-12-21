import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { Journey } from '../../src/session/journey';
import { Burden } from '../../src/rules/burden';
import { Checks } from '../../src/rules/checks';
import { Tiny } from '../support/tiny';

// Haggling (the owner, 15 November: a skill check and a discount): one argument with a trader over everything on the
// shelf, once (OR-1852: a haggle for each ware had made a store's trade twenty-one rows longer than its wares). A good
// argument takes a coin off each ware, a poor one adds a coin to each and ends the matter. In the trade probe a scholar
// sells three torches for two coin: one haggle is offered, whatever the roll then no more, and every torch is priced
// by it.
describe('haggling over a price', () => {
  it('is offered once for the trader, and every ware is then priced by what the argument left it', async () => {
    const t = await Tiny.start(readFileSync('test/fixtures/probes/trade/site.kyr', 'utf8'),
      { horizon: ['services'], seed: 'journey',
        party: [{ name: 'Ama', raceId: 'human', classId: 'warrior' }] });
    const j = Journey.of(t.session);
    const haggles = () => j.choices().filter(c => /^Haggle\b/.test(c.label));
    expect(haggles().map(c => c.label)).toEqual([expect.stringMatching(/^Haggle with Teodor Halm · .* · one try$/)]);
    const halm = /^haggle_wares\(([^,)]+)/.exec(haggles()[0]!.command ?? '')![1]!;
    await j.play(haggles()[0]!.label);
    expect(haggles()).toEqual([]);
    const prices = t.session.campaign.world.related('soldBy').filter(r => r.args[1] === halm)
      .map(r => j.measure('price', r.args[0]!));
    expect(prices.length).toBe(3);
    // Every torch moved the same way: one coin, or three.
    expect(new Set(prices).size).toBe(1);
    expect([1, 3]).toContain(prices[0]!);
    const gold = j.measure('quantity', 'party', 'gold');
    const buy = j.choices().find(c => /^Buy a torch/.test(c.label))!;
    await j.play(buy.label);
    expect(gold - j.measure('quantity', 'party', 'gold')).toBe(prices[0]!);
  }, 30000);
});

describe('saving for a second descent', () => {
  it('lets a thief improve protection without buying heavy armour', async () => {
    const t = await Tiny.start(`Place yard "the yard" is room. Company party "You" of 1 at yard.
      Person nest "Nest" at yard { Role "an innkeeper". Peaceable. Pronouns she. Sells silvered_bracers for 80 coin from 1. }
      Initially Set quantity(party, gold) to 80.`, { horizon: ['services'],
      party: [{ name: 'Wenna', raceId: 'human', classId: 'thief' }] });
    const protection = () => t.campaign.fighters[0]!.equipment.modifiers?.ac ?? 0;
    const bare = protection();
    await t.perform('buy_item(t__nest_silvered_bracers_1,t__member_party_1)');
    expect(t.journey.measure('quantity', 'party', 'gold')).toBe(0);
    expect(protection()).toBe(bare);
    await t.journey.play('Pack › Silvered bracers › Equip');
    expect(protection()).toBe(bare - 1);
  });
  it('buys a ring that helps force a door and carry the spoils out', async () => {
    const t = await Tiny.start(`Place yard "the yard" is room. Company party "You" of 1 at yard.
      Person nest "Nest" at yard { Role "an innkeeper". Peaceable. Pronouns she. Sells ring_of_strength for 150 coin from 1. }
      Initially Set quantity(party, gold) to 150.`, { horizon: ['services'],
      party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] });
    const strength = () => {
      const c = t.campaign, hero = c.state.creatures.find(x => x.id === c.partyIds[0])!;
      return [Burden.capacity(c.catalog, hero), Checks.total(c.catalog, hero, 'brawn')] as const;
    };
    const [load, force] = strength();
    await t.journey.play('Buy a ring of strength — 150 coin');
    expect(t.journey.measure('quantity', 'party', 'gold')).toBe(0);
    expect(strength()).toEqual([load, force]);
    await t.journey.play('Pack › A ring of strength › Equip');
    expect(strength()).toEqual([load + 4, force + 1]);
  });
});
