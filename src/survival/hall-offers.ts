import { Charms, slotNames, type CharmName } from '../rules/charms';
import { Masteries, type MasteryName } from '../rules/masteries';
import type { HallDraws } from './hall-draws';
import { HallLessons } from './hall-lessons';
import { HallLevels } from './hall-levels';
import { HallQuiver } from './hall-quiver';
import type { HallSelf } from './hall-self';
import type { ArmId, Offered, SpellId } from './hall-types';

// What a level is a choice of (DR-726, DR-727): at some a spell, one of three; and at others a charm, and which slot it
// goes to, on the spell there or alone.
export class HallOffers {
  // At which levels a charm is offered, the second among them, as whoever is new to it comes that far; at all others a
  // spell, while there is one to be had.
  private static readonly charms: readonly number[] = [2, 4, 5, 7, 8, 10];
  private static readonly most = 3;
  constructor(private readonly draws: HallDraws) {}
  at(level: number, self: HallSelf): Offered | undefined {
    if (self.calling !== 'mage') { return this.arts(level, self); }
    const had = self.charms.masteries ?? [], all = Object.keys(HallLessons.masteries) as MasteryName[];
    const masteries = HallLevels.past(level) ? this.some(all.filter(m => !had.includes(m)), level) : [];
    return masteries.length ? { spells: [], masteries } : this.lesser(level, self);
  }
  // What there is to choose at once as a limit is gone: a spell for the slot, or a charm for where there is room.
  then(mastery: MasteryName, level: number, self: HallSelf): Offered | undefined {
    const spells = mastery === 'second' ? this.some(self.lessons, level) : [];
    return spells.length ? { spells } : mastery === 'third' ? this.grafts(level, self) : undefined;
  }
  private lesser(level: number, self: HallSelf): Offered | undefined {
    const spells = HallOffers.charms.includes(level) ? [] : this.some(self.lessons, level);
    return spells.length ? { spells } : this.grafts(level, self);
  }
  private grafts(level: number, self: HallSelf): Offered | undefined {
    const charm = this.charm(level), slots = HallOffers.slots(self, charm);
    return slots.length ? { spells: [], charm, slots } : undefined;
  }
  private arts(level: number, self: HallSelf): Offered | undefined {
    const spells = this.apart(self.lessons, level);
    return spells.length ? { spells, again: self.arms.filter(a => spells.includes(a)) } : undefined;
  }
  // Of what goes on an arrow one for each place is offered, before there is a second of any.
  private apart(all: readonly (SpellId | ArmId)[], level: number): readonly (SpellId | ArmId)[] {
    const by = this.sorts(all, level), parts = by.map(id => HallQuiver.is(id) ? HallQuiver.part(id) : id);
    const firsts = by.filter((_, i) => parts.indexOf(parts[i]!) === i);
    return [...firsts, ...by.filter(id => !firsts.includes(id))].slice(0, HallOffers.most);
  }
  private some<T extends SpellId | ArmId | MasteryName>(all: readonly T[], level: number): readonly T[] {
    return this.sorts(all, level).slice(0, HallOffers.most);
  }
  private sorts<T extends SpellId | ArmId | MasteryName>(all: readonly T[], level: number): readonly T[] {
    const by = new Map(all.map(id => [id, this.draws.of('offer', level, id)]));
    return [...all].sort((a, b) => by.get(a)! - by.get(b)!);
  }
  private charm(level: number): CharmName {
    const all = Object.keys(HallLessons.charms) as CharmName[];
    return all[Math.floor(this.draws.of('charm', level) * all.length)]!;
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
