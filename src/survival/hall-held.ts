import { Charms, type Charmed, type CharmName, type SlotName } from '../rules/charms';
import { Masteries } from '../rules/masteries';
import { HallCast } from './hall-cast';
import { HallLessons } from './hall-lessons';
import type { HallPack } from './hall-pack';
import { HallSentence, type Word } from './hall-sentence';
import { HallSignature } from './hall-signature';
import type { SpellId } from './hall-types';

// What one slot holds: the place of the pack that it is, where a spell can be put in it; the spell there; how many of
// it go off at once; the charms that are grafted on it, or the one that stands there alone; and for how many more there
// is room.
export interface Held { slot: SlotName; place?: number; spell?: SpellId; many: number; charms: readonly CharmName[];
  alone?: CharmName; room: number }

// All that whoever plays has in their slots, as the rules have it go off (OR-14389): every number of it is the one that
// the spell itself is cast by (Cast, Slot), so that whoever shows it has none of its own.
export class HallHeld {
  // Which slot each place of the pack is, the last of them only for one who has mastered it (Masteries).
  private static readonly places: readonly (readonly [place: number, slot: SlotName])[] = [[0, 'primary'], [1, 'area'],
    [4, 'area'], [2, 'aura'], [3, 'reaction']];
  static of(pack: HallPack): Held[] {
    const { sockets } = pack, { signature } = HallCast.spells(), signs = this.alone(pack, 'signature');
    return [...this.places.filter(([n]) => n < sockets.length).map(([place, slot]): Held => {
      const spell = sockets[place]!.spell as SpellId | undefined;
      const { base: { level }, state: { charms = {} } } = pack.creature;
      return { slot, place, ...spell ? { spell, ...this.cast(spell, level, charms) }
        : { ...this.alone(pack, slot), many: 0, room: 0 } };
    }), { slot: 'signature', spell: signature.ability as SpellId, ...signs,
      many: HallSignature.many(pack.creature.base.level),
      room: signs.alone ? 0 : 1 }];
  }
  // What the signature is at a level, in the words of a slot, with a charm in it or without.
  static signature(level: number, alone?: CharmName): Word[] {
    return HallSentence.of({ slot: 'signature', many: HallSignature.many(level), room: 0, charms: [], ...alone && { alone } });
  }
  private static alone({ creature: { state: { charms } } }: HallPack, slot: SlotName): Pick<Held, 'alone' | 'charms'> {
    const alone = charms?.slots?.[slot];
    return { charms: [], ...alone && { alone } };
  }
  // The missiles are as many as the level has them (HallCast), and each other spell is one; and what is grafted on it
  // has more of them go off.
  static cast(spell: SpellId, level: number, charms: Charmed):
  Pick<Held, 'many' | 'charms' | 'room'> {
    const grafts = charms.grafts?.[spell] ?? [], { many } = Charms.cast(HallLessons.family(spell), grafts);
    return { many: many * (spell === HallCast.spells().slot.ability ? HallCast.missiles(level) : 1), charms: grafts,
      room: Masteries.grafts(charms, Charms.places) - grafts.length };
  }
}
