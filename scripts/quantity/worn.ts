import type { PlaySession } from '../../src/session/play-session';
import { Canon } from '../../src/canon/canon';
import { QuantityHoldings } from './holdings';
import type { Stager } from './staging';

// Something worth saving for after the Company's old hand (OR-7390, OR-5443): a wonder worn that makes a body better
// below (the town's one, rolled on Deem's keptWonder: a ring of strength or boots of swiftness), bought for the
// protagonist once she has been taken on and the purse holds its price, and put on. A careful player with the hand
// paid for and coin to spare buys what makes the next fight surer; before her, the hand comes first.
export class QuantityWorn {
  static readonly shop = 'region__s1_taproom';
  static readonly seller = 'region__s1_innkeeper';
  // The body's abilities: what a fight below asks of whoever wears it.
  static readonly body = ['strength', 'dexterity', 'constitution'];
  // Whether a kind is a wonder worn that raises one of the body's abilities.
  static helps(kind: string): boolean {
    const mods = (Canon.item(kind) as { modifiers?: { attributes?: Record<string, number> } } | undefined)?.modifiers;
    return Object.entries(mods?.attributes ?? {}).some(([a, n]) => n > 0 && this.body.includes(a));
  }
  // The one the town sells that the purse holds and the company does not have, if any.
  static wanted(s: PlaySession): string | undefined {
    const w = s.campaign.world, gold = w.number({ kind: 'call', name: 'quantity', args: ['party', 'gold'] });
    return w.related('soldBy').filter(r => r.args[1] === this.seller && w.test({ kind: 'call', name: 'forSale',
      args: [r.args[0]!] })).map(r => ({ item: r.args[0]!, kind: w.one('itemKind', r.args[0]!) ?? '' }))
      .find(x => this.helps(x.kind) && QuantityHoldings.count(w, x.kind) === 0
        && w.number({ kind: 'call', name: 'price', args: [x.item] }) <= gold)?.kind;
  }
  private static gold(s: PlaySession): number {
    return s.campaign.world.number({ kind: 'call', name: 'quantity', args: ['party', 'gold'] });
  }
  // What it paid is kept beside its purse with what it paid her (invested): the ladder reads a thing worth saving for
  // bought as kept, not as a poorer return (s4's fifth expedition, the boots bought before it, had read as -3).
  static async buy(s: PlaySession, d: Stager, at: { hired: boolean; invested: WeakMap<PlaySession, number> }):
    Promise<void> {
    const kind = at.hired ? this.wanted(s) : undefined;
    if (!kind) { return; }
    await d.walk(s, this.shop);
    const buy = d.ids(s).find(id => id.startsWith('buy_item(') && id.includes(`_${kind}_`) && id.includes('member_party_1'));
    const before = this.gold(s);
    if (!buy || !await d.act(s, buy)) { return; }
    if (this.gold(s) < before) { at.invested.set(s, (at.invested.get(s) ?? 0) + before - this.gold(s)); }
    const wear = d.ids(s).find(id => id.startsWith('equip_item(') && id.includes(`,${kind},`) && id.includes('member_party_1'));
    if (wear) { await d.act(s, wear); }
  }
}
