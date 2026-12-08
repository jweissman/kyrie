import { describe, expect, it } from 'bun:test';
import { QuantityExpeditions } from '../../scripts/quantity/expeditions';
import { QuantityHoldings, type Holdings } from '../../scripts/quantity/holdings';

// The world gate's purse walk plays as a careful player does (OR-8016): home, it sells what it found below and keeps
// the kit the life set out with (it had sold a mage's staff and spellbook, a thief's tools and a warrior's mail after
// the first trip, and read the first purse richer by them); and it counts what the company carries in every pack of
// the company, a companion's too (it had bought eight torches where it wanted two, each into the companion's pack).
// Both on a hand-built state, no world.
const ware = (item: string, kind: string) => `sell_ware(${item},${kind},region__member_party_1,region__s1_merchant,`
  + `region__trade_arms,region__s1_shop)`;
const kit = [['region__party_1__staff', 'staff'], ['region__party_1__spellbook', 'spellbook'],
  ['region__party_1__scale', 'scale'], ['region__party_1__thieves_tools', 'thieves_tools']];
const kinds = new Map([...kit, ['region__s1_ud_vent_left0', 'ring_of_minor_strength'],
  ['region__s1_ud_vent_torch', 'torch']].map(([item, kind]) => [ware(item!, kind!), kind!]));
const kind = (id: string) => kinds.get(id) ?? '';
describe('the purse walk\'s selling and buying', () => {
  it('sells what was found below, never the kit a life set out with nor the gear it goes down with', () => {
    const ids = [...kit.map(([item, k]) => ware(item!, k!)), ware('region__s1_ud_vent_torch', 'torch'),
      ware('region__s1_ud_vent_left0', 'ring_of_minor_strength')];
    const found = new Set(['region__s1_ud_vent_left0', 'region__s1_ud_vent_torch']);
    expect(QuantityExpeditions.sold(ids, found, kind)).toBe(ware('region__s1_ud_vent_left0', 'ring_of_minor_strength'));
    // The staff, the spellbook, the mail and the tools are offered for sale, and none is sold.
    expect(QuantityExpeditions.sold(ids.slice(0, 5), found, kind)).toBeUndefined();
    // A valuable is sold first, wherever it came from.
    const bell = 'sell_valuable(region__s1_shrine_bell,s1_bell_kind,region__member_party_1,region__s1_merchant)';
    expect(QuantityExpeditions.sold([...ids, bell], found, kind)).toBe(bell);
  });
  it('counts a companion\'s pack as the company\'s, so that a second set is not bought', () => {
    const owned: [string, string][] = [['torch_a', 'region__member_s1_ud_waiting_person'],
      ['torch_b', 'region__member_s1_ud_waiting_person'], ['candle_a', 'region__party_1'],
      ['torch_c', 'region__member_s1_merchant']];
    const members = new Set(['region__member_party_1', 'region__member_s1_ud_waiting_person']);
    const w = {
      related: (name: string) => name === 'ownedItem' ? owned.map(([i, h]) => ({ name, args: [i, h] })) : [],
      one: (name: string, id: string) => name === 'itemKind' ? id.replace(/_\w$/, '') : undefined,
      test: (c: { name: string; args: string[] }) => c.name === 'memberOf' && members.has(c.args[0]!) && c.args[1] === 'party',
    } as unknown as Holdings;
    expect(QuantityHoldings.ours(w, 'region__member_s1_ud_waiting_person')).toBe(true);
    expect(QuantityHoldings.ours(w, 'region__member_s1_merchant')).toBe(false);
    // Two torches in the companion's pack, the merchant's own not counted: the company's two are already carried.
    expect(QuantityHoldings.count(w, 'torch')).toBe(2);
    expect(QuantityHoldings.count(w, 'candle')).toBe(1);
  });
});
