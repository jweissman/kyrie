import { Charms, slotNames, type CharmName, type SlotName } from '../rules/charms';
import type { MasteryName } from '../rules/masteries';
import type { HallDraws } from './hall-draws';
import { HallLessons } from './hall-lessons';
import { HallLevels } from './hall-levels';
import { HallPlaces } from './hall-places';
import type { HallSelf } from './hall-self';
import type { ArmId, Offered, SpellId } from './hall-types';

// A charm, and where it would go.
type Goes = NonNullable<Offered['slots']>[number];

// What a level is a choice of (DR-726, DR-727): at some a spell, one of three; and at others a charm, and which slot it
// goes to, on the spell there or alone.
export class HallOffers {
  // At which levels a charm is offered, the second among them, as whoever is new to it comes that far; at all others a
  // spell, while there is one to be had.
  private static readonly charms: readonly number[] = [2, 4, 5, 7, 8, 10];
  // At which of those it is the signature's own, where that has none yet: a choice of how it goes off.
  private static readonly signs = 5;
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
    return spells.length ? { spells } : mastery === 'third' ? this.grafts(level, self, HallOffers.most) : undefined;
  }
  private lesser(level: number, self: HallSelf): Offered | undefined {
    if (level === HallOffers.signs && !self.charms.slots?.signature) { return this.signature(level); }
    const spells = this.some(self.lessons, level), { most } = HallOffers;
    // Once every place is taken, what there is grows: a spell would put another out, and is one of the three at most.
    const many = HallOffers.charms.includes(level) ? most : self.taken ? most - 1 : most - spells.length;
    const charms = this.grafts(level, self, many);
    if (!charms) {
      const all = this.more(spells, self, { level, many: most });
      return all.length ? { spells: all } : undefined;
    }
    return { ...charms, spells: this.more(spells, self, { level, many: most - HallOffers.heads(charms).length }) };
  }
  // So many spells: those, and where there are not as many, others for which something would go out of its place.
  private more(spells: readonly (SpellId | ArmId)[], self: HallSelf, { level, many }: { level: number; many: number }):
    readonly (SpellId | ArmId)[] {
    const rest = spells.length < many ? this.some(self.studies.filter(s => !spells.includes(s)), level) : [];
    return [...spells, ...rest].slice(0, many);
  }
  private signature(level: number): Offered {
    const all = this.some(Object.keys(HallLessons.signature) as CharmName[], level);
    return { spells: [], charm: all[0]!, slots: all.map(charm => ({ slot: 'signature', charm })) };
  }
  // With which charm the last level of them began, and the one before it, which the next does not begin with again.
  private led: { level: number; by?: CharmName; was?: CharmName | undefined } = { level: 0 };
  // So many charms beside one another, each with every place that it can go to, the one with the fewest on it first.
  private grafts(level: number, self: HallSelf, many: number): Offered | undefined {
    if (!many) { return undefined; }
    const all = Object.keys(HallLessons.charms) as CharmName[];
    const was = this.led.level === level ? this.led.was : this.led.by;
    const by = new Map(all.map(c => [c, this.draws.of('charm', level, c) + (c === was ? 1 : 0)]));
    const some = all.sort((a, b) => by.get(a)! - by.get(b)!).map(c => HallOffers.slots(self, c)).filter(s => s.length);
    const slots = some.slice(0, many).flat(), [first] = slots;
    if (first) { this.led = { level, by: first.charm, was }; }
    return slots[0] && { spells: [], charm: slots[0].charm, slots };
  }
  // What stands beside what on the page of a level: each thing by its number among all that could be asked for, a charm
  // by that of the first place it can go to.
  static heads({ spells, charm, slots = [], masteries }: Offered): number[] {
    if (masteries) { return masteries.map((_, n) => n); }
    const charms = charm ? slots.flatMap((s, n) => slots.findIndex(o => o.charm === s.charm) === n ? [n] : []) : [];
    return [...charms, ...spells.map((_, n) => slots.length + n)];
  }
  // The one with a number: a charm for a place, or a spell.
  static chosen({ spells, slots = [] }: Offered, n: number):
    { to?: Goes | undefined; spell?: SpellId | ArmId | undefined } {
    return { to: slots[n], spell: spells[n - slots.length] };
  }
  private arts(level: number, self: HallSelf): Offered | undefined {
    const spells = this.some(self.lessons, level);
    return spells.length ? { spells, again: self.arms.filter(a => spells.includes(a)) } : undefined;
  }
  private some<T extends SpellId | ArmId | MasteryName | CharmName>(all: readonly T[], level: number): readonly T[] {
    const by = new Map(all.map(id => [id, this.draws.of('offer', level, id)]));
    return [...all].sort((a, b) => by.get(a)! - by.get(b)!).slice(0, HallOffers.most);
  }
  // Every place that one can go to: the spell there has room for it, and it does something more there.
  private static slots({ pack, standing, tools, signed, charms, charms: { slots = {}, grafts = {} } }: HallSelf,
    charm: CharmName): { slot: SlotName; spell?: SpellId; charm: CharmName }[] {
    const { alone } = HallLessons.charms[charm]!, room = Charms.room(charms, pack.creature.base.level);
    const spells = [...standing, ...signed].map(s => ({ ...s, had: grafts[s.spell] ?? [] }));
    const all = slotNames.flatMap(slot => {
      const here = spells.filter(s => s.slot === slot && s.had.length < room
        && HallPlaces.takes(s.spell, slot, charm, { had: s.had, sign: slots.signature }));
      const taken = [...standing, ...tools].some(s => s.slot === slot);
      return [...here, ...!taken && alone[slot] && !slots[slot] ? [{ slot, had: [] }] : []];
    });
    return all.sort((a, b) => a.had.length - b.had.length).map(s => ({ slot: s.slot, ...'spell' in s && { spell: s.spell }, charm }));
  }
}
