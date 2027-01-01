import { Charms, slotNames, type CharmName } from '../rules/charms';
import { HallClock } from './hall-clock';
import type { HallDraws } from './hall-draws';
import { HallLessons } from './hall-lessons';
import type { HallSelf } from './hall-self';
import type { Offered, SpellId } from './hall-types';

// What a level is a choice of (DR-726, DR-727): at some a spell, one of three; and at others a charm, and which slot it
// goes to, on the spell there or alone.
export class HallOffers {
  // At which levels a charm is offered, the second among them, as whoever is new to it comes that far; at all others a
  // spell, while there is one to be had.
  private static readonly charms: readonly number[] = [2, 4, 5, 7, 8, 10];
  private static readonly most = 3;
  // For how long one plays with what was chosen before the next choice comes, in seconds.
  static readonly apart = 25 * HallClock.ticks;
  constructor(private readonly draws: HallDraws) {}
  at(level: number, self: HallSelf): Offered | undefined {
    const spells = HallOffers.charms.includes(level) ? [] : this.some(self.lessons, level);
    if (spells.length) { return { spells }; }
    const charm = this.charm(level), slots = HallOffers.slots(self, charm);
    return slots.length ? { spells: [], charm, slots } : undefined;
  }
  private some(all: readonly SpellId[], level: number): readonly SpellId[] {
    const by = new Map(all.map(id => [id, this.draws.of('offer', level, id)]));
    return [...all].sort((a, b) => by.get(a)! - by.get(b)!).slice(0, HallOffers.most);
  }
  private charm(level: number): CharmName {
    const all = Object.keys(HallLessons.charms) as CharmName[];
    return all[Math.floor(this.draws.of('charm', level) * all.length)]!;
  }
  // Every slot that it can go to: the spell there has room for it, and it does something there.
  private static slots({ spells, charms: { slots = {}, grafts = {} } }: HallSelf, charm: CharmName): Offered['slots'] & object {
    const does = HallLessons.charms[charm]!;
    return slotNames.flatMap(slot => {
      const spell = spells[slot];
      if (spell) { return does.on[spell] && (grafts[spell] ?? []).length < Charms.places ? [{ slot, spell }] : []; }
      return does.alone[slot] && !slots[slot] ? [{ slot }] : [];
    });
  }
}
