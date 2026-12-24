import type { Tiny } from './tiny';
import { MillAlone } from './mill-alone';

// The ends of the mill at the ford (test/small/mill-endings, mill-after): a walk to the act that ends it, and what it
// leaves: what the company knows by it, where Morrow is, whether his paymaster deals with it, and whether it paid.
export interface MillKept { knows: string; morrow: string; backer: boolean; pays: boolean }
export class MillEnds {
  static readonly bound = ['Say nothing', 'Take his word'];
  static readonly kellTaken = ['Say nothing', 'Tell him to find it himself', 'Ask Wenna how to get out', 'Bank the fire',
    'Take Kell'];
  static id(name: string): string { return `oubliette__${name}`; }
  static paid(t: Tiny): number {
    return t.campaign.readout.creatures.find(c => t.campaign.readout.partyIds.includes(c.id))!.state.experience;
  }
  static kept(t: Tiny, before: number): MillKept {
    return { knows: ['turned', 'sold', 'reeve'].filter(f => t.journey.holds('knows', 'party', this.id(f))).join(' '),
      morrow: t.where(this.id('captain'))?.replace('oubliette__', '') ?? 'gone',
      backer: t.journey.holds('refusesService', this.id('storekeeper'), 'party'), pays: this.paid(t) > before };
  }
  static async by(steps: string[], last: string): Promise<{ t: Tiny; kept: MillKept; told: string }> {
    const t = await MillAlone.lit();
    t.journey.roll('pass');
    await t.play(...steps);
    const before = this.paid(t);
    await t.play(last);
    return { t, kept: this.kept(t, before), told: t.journey.latest };
  }
  // Whether Morrow holds the yard still, and whether the mill is known to be free.
  static won(t: Tiny): [boolean, boolean] {
    return [t.journey.holds('holds', this.id('captain'), this.id('yard')), t.journey.holds('knows', 'party', this.id('freed_mill'))];
  }
}
