import { slotNames, type CharmName, type SlotName } from '../rules/charms';
import type { Family } from '../rules/spell-family';
import { HallLessons } from './hall-lessons';

// What a thing is, to whoever would put it in a place (DR-759): a spell, by how its family goes; or a tool, by what it
// is made to do. worn: it has no place, and is only ever put on.
export type Tool = 'line' | 'vessel' | 'light';
export type Kind = Family | Tool | 'worn';
// How it goes off there: as its own kind does; oftener, and less at a time; on whoever strikes by hand; or about one,
// at a blow; or, of a line, how it takes hold. all,
// sphere: let go by the hand, as many small ones at once, or as one great sphere.
export type Goes = 'itself' | 'often' | 'thorns' | 'outburst' | 'heaves' | 'lassoes' | 'binds' | 'all' | 'sphere';
// A kind in one of the places: how it goes off there, and the words for that; and what each charm upon it does there,
// where that is another thing than elsewhere.
export interface Cell { goes: Goes; says: string; on: Readonly<Partial<Record<CharmName, string>>> }

// What a thing does in each place (DR-758, DR-759, OR-14433): the rule and its words in one cell, so that neither is
// changed without the other. First by its kind and the place, and over that what was made by hand for one thing. A kind
// that has no cell for a place does not go there.
export class HallPlaces {
  private static readonly kinds: Readonly<Partial<Record<Kind, Partial<Record<SlotName, Cell>>>>> = {
    ball: {
      aura: { goes: 'thorns', says: 'Whoever strikes you is struck by it.', on: { fork: 'Somebody else near you is, too.',
        chain: 'It goes on to those behind them.', linger: 'Then it stays about you a while.',
        widen: 'So is whoever stands beside them.' } },
      reaction: { goes: 'outburst', says: 'Bursts from you, and throws them back.', on: {
        fork: 'And bursts where the blow came from.', chain: 'Then bursts on the next of them.',
        widen: 'Half as far again.' } },
      signature: { goes: 'sphere', says: 'One great sphere goes out from you.', on: {
        fork: 'A second follows it.', linger: 'It stands a while, and lets nobody in.', widen: 'Half as far again.' } },
    },
    cone: { primary: { goes: 'often', says: 'Held on whoever is close.', on: {} } },
    ward: { primary: { goes: 'often', says: 'Stands up again the sooner.', on: {} } },
    ray: { primary: { goes: 'often', says: 'Again and again, at the nearest.', on: {} } },
    // A rope about oneself does nothing to anybody, and so it has no place there.
    line: {
      primary: { goes: 'heaves', says: 'Catches the nearest, and throws them into others.', on: {} },
      area: { goes: 'lassoes', says: 'Goes round the thickest, and hurls them together.', on: {} },
      reaction: { goes: 'binds', says: 'Binds whoever strikes you, hand and foot.', on: {} },
    },
    worn: {},
  };
  private static readonly sphere: Cell = { goes: 'sphere', says: 'One great sphere of cold, out from you.',
    on: { fork: 'A second follows it.', linger: 'It stands a while, and lets nobody in.', widen: 'Half as far again.' } };
  private static readonly hand: Readonly<Record<string, Partial<Record<SlotName, Partial<Cell>>>>> = {
    magic_missile: { signature: { goes: 'all', says: 'All at once, one to each near you.', on: {} } },
    fireball: { aura: { says: 'Sets fire to whoever strikes you.' },
      signature: { says: 'One great sphere of fire, out from you.' } },
    ice_storm: { signature: { says: this.sphere.says } },
    cone_of_cold: { signature: this.sphere },
    lightning_bolt: { signature: { ...this.sphere, says: 'A sphere of lightning, which leaps on from its edge.' } },
  };
  // The tools, by what each is in the catalogue. All else that is not a spell is worn, or only carried.
  private static readonly tools: Readonly<Record<string, Tool>> = { rope: 'line' };
  static tool(id: string): boolean { return id in this.tools; }
  static kind(id: string): Kind { return HallLessons.has(id) ? HallLessons.family(id) : this.tools[id] ?? 'worn'; }
  // What is in the table for a thing in a place; nothing, where it cannot go there.
  static of(id: string, slot: SlotName): Cell | undefined {
    const cell: Cell | undefined = HallLessons.has(id) && slot === HallLessons.slot(id)
      ? { goes: 'itself', says: HallLessons.all[id].says, on: {} } : this.kinds[this.kind(id)]?.[slot];
    const all: Partial<Cell> = { ...cell, ...this.hand[id]?.[slot] }, { goes, says, on = {} } = all;
    return goes && says ? { goes, says, on } : undefined;
  }
  // The places that it can go to, in the order that they are always told in.
  static all(id: string): SlotName[] { return slotNames.filter(slot => this.of(id, slot)); }
  static goes(id: string, slot: SlotName): Goes { return this.of(id, slot)?.goes ?? 'itself'; }
  // What a charm upon it does there; nothing, where it does nothing.
  static charm(id: string, slot: SlotName, charm: CharmName): string | undefined {
    const own = this.of(id, slot);
    return own?.on[charm] ?? (own && ['itself', 'often', 'all'].includes(own.goes) && HallLessons.has(id)
      ? HallLessons.charms[charm]?.on[id] : undefined);
  }
}
