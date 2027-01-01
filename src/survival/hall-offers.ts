import { Charms, slotNames, type CharmName } from '../rules/charms';
import { Masteries, type MasteryName } from '../rules/masteries';
import { signatureNames } from '../rules/signatures';
import { virtueNames, Virtues, type VirtueName } from '../rules/virtues';
import type { HallDraws } from './hall-draws';
import { HallJoins } from './hall-joins';
import { HallLessons } from './hall-lessons';
import { HallLevels } from './hall-levels';
import type { HallSelf } from './hall-self';
import type { Offered, SpellId } from './hall-types';

// What a level is a choice of (DR-726, DR-727): at some a spell, one of three; at others a charm, and which slot it
// goes to, on the spell there or alone; and at two a virtue (OR-14370).
export class HallOffers {
  // At which levels a charm is offered, the second among them, as whoever is new to it comes that far; at all others a
  // spell, while there is one to be had.
  private static readonly charms: readonly number[] = [2, 4, 7, 8, 10];
  private static readonly virtues: readonly number[] = [5, 15];
  private static readonly most = 3;
  constructor(private readonly draws: HallDraws) {}
  at(level: number, self: HallSelf): Offered | undefined {
    const offers = this.offers(level, self);
    return offers && HallOffers.told(offers, self);
  }
  // With where each of the spells would go, and with which of what they have each of them works.
  private static told(offers: Offered, self: HallSelf): Offered {
    const { spells } = offers;
    return { ...offers, ...spells.length && { goes: spells.map(s => self.goes(s)) },
      ...HallJoins.offered(offers, self.standing.map(s => s.spell)) };
  }
  private offers(level: number, self: HallSelf): Offered | undefined {
    const { virtues: leant = [] } = self.charms;
    if (HallOffers.virtues.includes(level) && leant.length < Virtues.most) {
      return { spells: [], virtues: this.some(virtueNames.filter(v => !leant.includes(v)), level) };
    }
    const had = self.charms.masteries ?? [], all = Object.keys(HallLessons.masteries) as MasteryName[];
    const masteries = HallLevels.past(level) ? this.some(all.filter(m => !had.includes(m)), level) : [];
    return masteries.length ? { spells: [], masteries } : this.lesser(level, self);
  }
  // What there is to choose at once as a limit is gone: a spell for the slot, or a charm for where there is room.
  then(mastery: MasteryName, level: number, self: HallSelf): Offered | undefined {
    const spells = mastery === 'second' ? this.some(self.lessons, level) : [];
    const then = spells.length ? { spells } : mastery === 'third' ? this.grafts(level, self) : undefined;
    return then && HallOffers.told(then, self);
  }
  // The signature that is kept from then on.
  static signatures(self: HallSelf): Offered | undefined {
    return self.charms.signature ? undefined : { spells: [], signatures: signatureNames };
  }
  private lesser(level: number, self: HallSelf): Offered | undefined {
    const spells = HallOffers.charms.includes(level) ? [] : this.some(self.lessons, level);
    return spells.length ? { spells } : this.grafts(level, self);
  }
  private grafts(level: number, self: HallSelf): Offered | undefined {
    for (const charm of this.charmed(level)) {
      const slots = HallOffers.slots(self, charm);
      if (slots.length) { return { spells: [], charm, slots }; }
    }
    return undefined;
  }
  private some<T extends SpellId | MasteryName | VirtueName>(all: readonly T[], level: number): readonly T[] {
    const by = new Map(all.map(id => [id, this.draws.of('offer', level, id)]));
    return [...all].sort((a, b) => by.get(a)! - by.get(b)!).slice(0, HallOffers.most);
  }
  // In an order of their own at each level, the first that goes anywhere being the one that is offered; and fork is the
  // first that anybody has, as it goes to every slot.
  private charmed(level: number): CharmName[] {
    const all = Object.keys(HallLessons.charms) as CharmName[];
    const by = new Map(all.map(c => [c, level === HallOffers.charms[0] && c === 'fork' ? -1
      : this.draws.of('charm', level, c)]));
    return all.sort((a, b) => by.get(a)! - by.get(b)!);
  }
  // Every slot that it can go to: the spell there has room for it, and it does something there.
  private static slots({ standing, charms, charms: { slots = {}, grafts = {} } }: HallSelf, charm: CharmName):
    Offered['slots'] & object {
    const does = HallLessons.charms[charm]!, room = Masteries.grafts(charms, Charms.places);
    return slotNames.flatMap(slot => {
      const here = standing.filter(s => s.slot === slot);
      if (here.length) { return here.filter(({ spell }) => does.on[spell] && (grafts[spell] ?? []).length < room); }
      return does.alone[slot] && !slots[slot] ? [{ slot }] : [];
    });
  }
}
