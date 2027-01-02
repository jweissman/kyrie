import { slotNames, type CharmName, type SlotName } from '../rules/charms';
import type { Family } from '../rules/spell-family';
import { HallLessons } from './hall-lessons';
import type { SpellId } from './hall-types';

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
// large: of a sphere, what part of the greatest it is.
export interface Cell { goes: Goes; says: string; on: Readonly<Partial<Record<CharmName, string>>>; large?: number }

// What a thing does in each place (DR-758, DR-759, OR-14433): the rule and its words in one cell, so that neither is
// changed without the other. First by its kind and the place, and over that what was made by hand for one thing. A kind
// that has no cell for a place does not go there.
export class HallPlaces {
  // What is always about one goes off at whoever strikes, whatever it is.
  private static readonly thorns: Cell = { goes: 'thorns', says: 'Whoever strikes you is struck by it.', on: {
    fork: 'It strikes somebody else near you, too.', chain: 'It goes on to those behind them.',
    linger: 'Then it stays about you a while.', widen: 'And it strikes whoever stands beside them.' } };
  private static readonly ring: Cell = { goes: 'sphere', says: 'A lesser sphere of flame, out from you.', large: 0.6, on: {
    fork: 'A second follows it.', linger: 'It stands a while, and lets nobody in.', widen: 'Half as far again.' } };
  private static readonly kinds: Readonly<Partial<Record<Kind, Partial<Record<SlotName, Cell>>>>> = {
    ball: {
      aura: this.thorns,
      reaction: { goes: 'outburst', says: 'Bursts from you, and throws them back.', on: {
        fork: 'And bursts where the blow came from.', chain: 'Then bursts on the next of them.',
        widen: 'Half as far again.' } },
      signature: { goes: 'sphere', says: 'One great sphere goes out from you.', on: {
        fork: 'A second follows it.', linger: 'It stands a while, and lets nobody in.', widen: 'Half as far again.' } },
    },
    // It is held there for as long as there is anybody in it, and no longer by any charm.
    cone: { primary: { goes: 'often', says: 'Held on whoever is close.', on: { linger: '' } } },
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
    burning_hands: { aura: { ...this.thorns, says: 'Flames lick at whoever strikes you.' }, signature: this.ring },
    ray_of_frost: { aura: { ...this.thorns, says: 'Chills whoever strikes you.' },
      signature: { ...this.ring, says: 'A lesser sphere of frost, out from you.' } },
    scorching_ray: { aura: { ...this.thorns, says: 'Burns whoever strikes you.' },
      signature: { ...this.ring, large: 0.75 } },
    magic_missile: { aura: { ...this.thorns, says: 'A missile for whoever strikes you.' }, signature: { goes: 'all', says: 'All at once, one to each near you.', on: {} } },
    fireball: { aura: { says: 'Sets fire to whoever strikes you.' },
      signature: { says: 'One great sphere of fire, out from you.' } },
    ice_storm: { signature: { says: this.sphere.says } },
    cone_of_cold: { signature: this.sphere },
    lightning_bolt: { signature: { ...this.sphere, says: 'A sphere of lightning, leaping from its edge.' } },
  };
  // The tools, by what each is in the catalogue. All else that is not a spell is worn, or only carried.
  private static readonly tools: Readonly<Record<string, Tool>> = { rope: 'line' };
  static tool(id: string): boolean { return id in this.tools; }
  static kind(id: string): Kind { return HallLessons.has(id) ? HallLessons.family(id) : this.tools[id] ?? 'worn'; }
  // What is in the table for a thing in a place; nothing, where it cannot go there.
  static of(id: string, slot: SlotName): Cell | undefined {
    const cell: Cell | undefined = HallLessons.has(id) && slot === HallLessons.slot(id)
      ? { goes: 'itself', says: HallLessons.all[id].says, on: {} } : this.kinds[this.kind(id)]?.[slot];
    const all: Partial<Cell> = { ...cell, ...this.hand[id]?.[slot] }, { goes, says, on = {}, large } = all;
    return goes && says ? { goes, says, on, ...large && { large } } : undefined;
  }
  // The places that it can go to, in the order that they are always told in.
  static all(id: string): SlotName[] { return slotNames.filter(slot => this.of(id, slot)); }
  static large(id: string): number { return this.of(id, 'signature')?.large ?? 1; }
  static goes(id: string, slot: SlotName): Goes { return this.of(id, slot)?.goes ?? 'itself'; }
  // What a charm upon it does there; nothing, or no words, where it does nothing.
  static charm(id: string, slot: SlotName, charm: CharmName): string | undefined {
    const own = this.of(id, slot);
    return own?.on[charm] ?? (own && ['itself', 'often', 'all'].includes(own.goes) && HallLessons.has(id)
      ? HallLessons.charms[charm]?.on[id] : undefined);
  }
  // Whether one more charm can be put on it there: one that does something, and that it has not, as a second of one is
  // only more of it (DR-773). A sphere goes in one way at a time. sign: the charm of the signature's place itself.
  static takes(id: SpellId, slot: SlotName, charm: CharmName, { had, sign }: { had: readonly CharmName[];
    sign?: CharmName | undefined }): boolean {
    if (had.includes(charm) || !this.charm(id, slot, charm)) { return false; }
    if (this.goes(id, slot) === 'sphere' && charm !== 'widen') {
      return !had.some(c => c === 'fork' || c === 'linger') && (!sign || sign === 'fork');
    }
    return true;
  }
}
