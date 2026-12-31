import { DeclaredReads } from 'kyr-lang';
import type { PlaySession } from '../../src/session/play-session';
import { QuantityCaution } from './caution';
import { QuantityStaging, type Stager } from './staging';

// A hand taken on in the town, where the company's next fight is one it refuses (OR-10543; the lead, 28 December). s9's
// and s10's careful lives had gone down three times running past the one band left on their way, reckoned more than two
// of the first level could take, fought nothing, and come home four coin the poorer each time, while the traveller at
// the house's fire would have come along for six. A player who reads that a fight is beyond the company as it is looks
// for one more. Only then: a company with a fight it would still take goes down as it is. Read over eleven lives,
// seven take one on: six come home with more coin at the fifth return, and one, whose foe is still too much, with five
// less.
export class QuantityHands {
  static readonly house = 'region__s1_taproom';
  // The lives whose last expedition ended with nothing left on its way but what it would not fight.
  private static readonly refused = new WeakSet<PlaySession>();
  static came(s: PlaySession, trip: { approach: { avoided: number; turned: string } }): void {
    const { avoided, turned } = trip.approach;
    if (avoided > 0 && ['nothing on', 'beyond'].includes(turned)) { this.refused.add(s); } else { this.refused.delete(s); }
  }
  // A copy of a life, to be gone on from another way (EconomyLoop.trips): as this one's last expedition ended.
  static alike(from: PlaySession, to: PlaySession): void {
    if (this.refused.has(from)) { this.refused.add(to); }
    const invested = QuantityStaging.invested.get(from);
    if (invested !== undefined) { QuantityStaging.invested.set(to, invested); }
  }
  // At the house, whoever is there for hire asked whether they would come, and taken on at their price: one a time.
  // With the Company's old hand or without her (QuantityStaging.enlists): a life read against the same without her is
  // to differ by her alone.
  static async take(s: PlaySession, d: Stager): Promise<void> {
    await this.stood(s, d);
    if (!this.refused.has(s) || !this.waiting(s).length) { return; }
    await d.walk(s, this.house);
    for (const hand of this.waiting(s)) {
      for (const row of [`${hand}_brings`, `recruit(${hand})`]) {
        const id = d.ids(s).find(x => x.startsWith(row));
        if (id && await d.act(s, id) && id.startsWith('recruit(')) { return; }
      }
    }
  }
  // The Company's own hand, who goes down for nothing with a company that asks after the one of theirs who is not up
  // (data/generation/town/notice.kyrt's {t}_stands and {t}_take_hand): asked for by one that a band has sent back,
  // where it still would not fight them. It is the second outing that the town sets, and the reader had never asked
  // for it (OR-13005): tazegoze's thief, monk and mage, the first level emptied but for whoever holds the way down,
  // went back twice to the same shut way, the page naming the one who lay past it and the Company's hand at the fire.
  private static async stood(s: PlaySession, d: Stager): Promise<void> {
    const by = ['sentBack', 'sentHome'].flatMap(r => DeclaredReads.optional(s.campaign.world, r))
      .filter(r => r.args[0] === 'party');
    if (!by.some(r => QuantityCaution.mortal(s, r.args[1]!))) { return; }
    await d.walk(s, this.house);
    for (const row of ['region__s1_stands', 'region__s1_take_hand']) {
      const id = d.ids(s).find(x => x.startsWith(row));
      if (id) { await d.act(s, id); }
    }
  }
  // Who is for hire at the house at a price the purse holds, the cheapest first: not the Company's old hand, who is
  // saved for and whose price is kept beside the purse (QuantityStaging.enlist).
  private static waiting(s: PlaySession): string[] {
    const w = s.campaign.world, gold = w.number({ kind: 'call', name: 'quantity', args: ['party', 'gold'] });
    return w.measured('hire').map(m => ({ who: m.call.args[0]!, price: m.value }))
      .filter(h => h.price <= gold && h.who !== QuantityStaging.veteran && w.one('at', h.who) === this.house)
      .sort((a, b) => a.price - b.price).map(h => h.who);
  }
}
