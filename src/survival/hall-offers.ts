import { Charms, slotNames, type CharmName, type SlotName } from '../rules/charms';
import { Masteries, type MasteryName } from '../rules/masteries';
import { HallArms } from './hall-arms';
import type { HallDraws } from './hall-draws';
import { HallHeld } from './hall-held';
import { HallJoins } from './hall-joins';
import { HallLessons } from './hall-lessons';
import { HallLevels } from './hall-levels';
import type { HallSelf } from './hall-self';
import { HallSentence, type Word } from './hall-sentence';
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
    const offers = this.offers(level, self);
    return offers && HallOffers.told(offers, self);
  }
  // With where each of the spells would go, and with which of what they have each of them works.
  private static told(offers: Offered, self: HallSelf): Offered {
    const spells = HallOffers.cast(offers);
    return { ...offers, ...spells.length && { goes: spells.map(s => self.goes(s)) },
      ...HallJoins.offered({ ...offers, spells }, self.standing.map(s => s.spell)), words: this.words(offers, self) };
  }
  private static cast({ spells }: Offered): SpellId[] { return spells.filter((s): s is SpellId => !HallArms.is(s)); }
  // What would stand in each slot then, in the words of it.
  private static words(offers: Offered, self: HallSelf): Word[][] {
    const { charm, slots = [] } = offers;
    return charm ? slots.map(({ slot, spell }) => slot === 'signature'
      ? HallSentence.after(HallHeld.signature(), HallHeld.signature(charm))
      : HallSentence.after(this.as(self, slot, spell), this.as(self, slot, spell, charm)))
      : this.cast(offers).map(s => this.as(self, self.goes(s).slot, s));
  }
  private static as({ charms, charms: { grafts = {} }, pack }: HallSelf, slot: SlotName, spell?: SpellId,
    charm?: CharmName): Word[] {
    if (!spell) { return HallSentence.of({ slot, many: 0, room: 0, charms: [], alone: charm }); }
    const all = { ...charms, grafts: { ...grafts, [spell]: [...grafts[spell] ?? [], ...charm ? [charm] : []] } };
    return HallSentence.of({ slot, spell, ...HallHeld.cast(spell, pack.creature.base.level, all) });
  }
  private offers(level: number, self: HallSelf): Offered | undefined {
    const had = self.charms.masteries ?? [], all = Object.keys(HallLessons.masteries) as MasteryName[];
    const masteries = HallLevels.past(level) ? this.some(all.filter(m => !had.includes(m)), level) : [];
    return masteries.length ? { spells: [], masteries } : this.lesser(level, self);
  }
  // What there is to choose at once as a limit is gone: a spell for the slot, or a charm for where there is room.
  then(mastery: MasteryName, level: number, self: HallSelf): Offered | undefined {
    // A ward would not go there.
    const spells = mastery === 'second' ? this.some(self.lessons.filter(s => !HallLessons.ward(s)), level) : [];
    const then = spells.length ? { spells } : mastery === 'third' ? this.grafts(level, self) : undefined;
    return then && HallOffers.told(then, self);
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
  private arts(level: number, self: HallSelf): Offered | undefined {
    const spells = this.some(self.lessons, level);
    return spells.length ? { spells, again: self.arms.filter(a => spells.includes(a)) } : undefined;
  }
  private some<T extends SpellId | ArmId | MasteryName>(all: readonly T[], level: number): readonly T[] {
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
