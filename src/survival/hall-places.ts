import type { CharmName, SlotName } from '../rules/charms';
import type { Family } from '../rules/spell-family';
import { HallLessons } from './hall-lessons';
import type { SpellId } from './hall-types';

// How a spell goes off in a place: as its own kind does; on whoever strikes by hand; or about one, at a blow.
export type Goes = 'itself' | 'thorns' | 'outburst';
// A spell in one of the places it can go to: how it goes there, and the words for that; and what each charm upon it
// does there, where that is another thing than elsewhere.
export interface Cell { goes: Goes; says: string; on: Readonly<Partial<Record<CharmName, string>>> }

// What a spell does in each place (DR-758, OR-14433): the rule and its words in one cell, so that neither is changed
// without the other. First by family and place, and over that what was made by hand for one spell.
export class HallPlaces {
  private static readonly families: Readonly<Partial<Record<Family, Partial<Record<SlotName, Cell>>>>> = {
    ball: {
      aura: { goes: 'thorns', says: 'Whoever strikes you is struck by it.', on: { fork: 'Somebody else near you is, too.',
        chain: 'It goes on to those behind them.', linger: 'Then it stays about you a while.',
        widen: 'So is whoever stands beside them.' } },
      reaction: { goes: 'outburst', says: 'Bursts from you, and throws them back.', on: {
        fork: 'And bursts where the blow came from.', chain: 'Then bursts on the next of them.',
        linger: 'And it burns on about you.', widen: 'Half as far again.' } },
    },
  };
  private static readonly hand: Readonly<Partial<Record<SpellId, Partial<Record<SlotName, Partial<Cell>>>>>> = {
    fireball: { aura: { says: 'Sets fire to whoever strikes you.' } },
  };
  // What is in the table for a spell in a place; nothing, where it cannot go there.
  static of(id: SpellId, slot: SlotName): Cell | undefined {
    if (slot === HallLessons.slot(id)) {
      return { goes: 'itself', says: HallLessons.all[id].says, on: {}, ...this.hand[id]?.[slot] };
    }
    const cell = this.families[HallLessons.family(id)]?.[slot];
    return cell && { ...cell, ...this.hand[id]?.[slot] };
  }
  // The places that it can go to, in the order that they are always told in.
  static all(id: SpellId): SlotName[] {
    return (['area', 'aura', 'reaction'] as const).filter(slot => this.of(id, slot));
  }
  static goes(id: SpellId, slot: SlotName): Goes { return this.of(id, slot)?.goes ?? 'itself'; }
}
