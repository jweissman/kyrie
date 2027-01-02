import { slotNames, type CharmName, type SlotName } from '../rules/charms';
import type { Family } from '../rules/spell-family';
import { HallLessons } from './hall-lessons';
import type { SpellId } from './hall-types';

// What a thing is, to whoever would put it in a place (DR-759): a spell, by how its family goes; or a tool, by what it
// is made to do. worn: it has no place, and is only ever put on.
export type Tool = 'line' | 'vessel' | 'light';
export type Kind = Family | Tool | 'worn';
// How it goes off there: as its own kind does; oftener, and less at a time; on whoever strikes by hand; or about one,
// at a blow; or all of it at whoever strikes, and then it rests (answers); or, of a field, left all along one's way
// (trails), or a ball that goes oftener, for a shorter while (rolls); or, of a line, how it takes hold; or, of a
// vessel, how it breaks. all, sphere:
// let go by the hand, as many small ones at once, or as one great sphere.
export type Goes = 'itself' | 'often' | 'thorns' | 'outburst' | 'heaves' | 'lassoes' | 'binds' | 'answers' | 'trails'
  | 'flings' | 'pools' | 'breaks' | 'rolls' | 'all' | 'sphere' | 'orbits' | 'volley';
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
    // What is in a vessel is for a fire that comes from another place.
    vessel: {
      primary: { goes: 'flings', says: 'Harms nobody by itself. Fire then harms them threefold.', on: {} },
      area: { goes: 'pools', says: 'A pool that any fire sets alight.', on: {} },
      reaction: { goes: 'breaks', says: 'Breaks on whoever strikes you. Fire does more.', on: {} },
    },
    worn: {},
  };
  private static readonly sphere: Cell = { goes: 'sphere', says: 'One great sphere of cold, out from you.',
    on: { fork: 'A second follows it.', linger: 'It stands a while, and lets nobody in.', widen: 'Half as far again.' } };
  // All of it at whoever strikes: what a charm does to it is as it ever is; but of a field, of which a second lies
  // beyond them.
  private static readonly answers: Cell = { goes: 'answers', says: '', on: {} };
  private static readonly laid: Cell = { ...this.answers, on: { fork: 'And another beyond whoever struck.' } };
  private static readonly trails: Cell = { goes: 'trails', says: '', on: { fork: '' } };
  private static readonly hand: Readonly<Record<string, Partial<Record<SlotName, Partial<Cell>>>>> = {
    magic_missile: { aura: { goes: 'orbits', on: { fork: 'Each parts in two where it lands.' },
      says: 'Spheres gather and circle you. At three they fly; one can take a blow.' },
      area: { goes: 'volley', says: 'A volley, one to each near you.', on: {} },
      reaction: { ...this.answers, says: 'A whole volley, at whoever strikes you.' },
      signature: { goes: 'all', says: 'All at once, one to each near you.', on: {} } },
    burning_hands: { aura: { ...this.thorns, says: 'Flames lick at whoever strikes you.' },
      reaction: { ...this.answers, says: 'Flames out at whoever strikes you.' }, signature: this.ring },
    flaming_sphere: { area: { goes: 'rolls', says: 'Rolls into the thickest of them, and bursts.' },
      reaction: { ...this.answers, says: 'A ball rolls out, as you are struck.' } },
    web: { aura: { ...this.trails, says: 'Small webs, left all along your way.' },
      reaction: { ...this.answers, says: 'Spun on whoever strikes you, and those behind.' } },
    fireball: { primary: { goes: 'often', says: 'One small ball after another, at the nearest.', on: {
      fork: 'Two at a time, at two of them.', chain: 'Each then bursts on the next of them.' } },
      aura: { says: 'Sets fire to whoever strikes you.' },
      signature: { says: 'One great sphere of fire, out from you.' } },
    invulnerability: { reaction: { ...this.answers, says: 'Up at a blow. Spells die on it.' } },
    protection_from_arrows: { reaction: { ...this.answers, says: 'Up at a blow. The next shafts drop.' } },
    ray_of_frost: { primary: { says: 'Thin rays. Struck twice, they stand frozen.' },
      aura: { ...this.thorns, says: 'Chills whoever strikes you.' },
      reaction: { ...this.answers, says: 'A ray through whoever strikes you, and on.' },
      signature: { ...this.ring, says: 'A lesser sphere of frost, out from you.' } },
    scorching_ray: { primary: { says: 'Small hot rays, at whoever does not burn.' },
      aura: { ...this.thorns, says: 'Burns whoever strikes you.' },
      reaction: { ...this.answers, says: 'All its heat on whoever strikes you.' },
      signature: { ...this.ring, large: 0.75 } },
    acid_arrow: { aura: { ...this.thorns, says: 'Eats at whoever strikes you.' },
      reaction: { ...this.answers, says: 'An arrow for whoever strikes you. It clings.' } },
    grease: { aura: { ...this.trails, says: 'Left all along your way. They slip there.' },
      reaction: { ...this.laid, says: 'Laid about you. They slide away from you.' } },
    gust_of_wind: { aura: { ...this.thorns, says: 'Blows whoever strikes you off.' },
      reaction: { ...this.answers, says: 'Throws whoever strikes you far away.' } },
    shatter: { aura: { says: 'Rings in whoever strikes you.' } },
    lightning_bolt: { primary: { says: 'Leaps among the nearest, again and again.' },
      aura: { ...this.thorns, says: 'Leaps to whoever strikes you.' },
      reaction: { ...this.answers, says: 'A stroke through whoever strikes you, and on.' },
      signature: { ...this.sphere, says: 'A sphere of lightning, leaping from its edge.' } },
    ice_storm: { aura: { ...this.trails, says: 'Hail falls all along your way.' },
      reaction: { ...this.laid, says: 'Hail on all about you, when struck.' } },
    cone_of_cold: { aura: { ...this.thorns, says: 'Half freezes whoever strikes you.' },
      reaction: { ...this.answers, says: 'The whole breath, at whoever strikes you.' }, signature: this.sphere },
  };
  // The tools, by what each is in the catalogue. All else that is not a spell is worn, or only carried.
  private static readonly tools: Readonly<Record<string, Tool>> = { rope: 'line', oil_flask: 'vessel' };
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
    return own?.on[charm] ?? (own && ['itself', 'often', 'all', 'answers', 'trails', 'rolls'].includes(own.goes) && HallLessons.has(id)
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
