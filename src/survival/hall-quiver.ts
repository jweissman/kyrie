import type { Art } from './hall-arts';
import type { ArmId } from './hall-types';

// What an arrow is, by the four places on it (DR-739): its head; what that is made of; what the shaft holds; and its
// feathers.
export type HeadName = 'plain' | 'broad' | 'bodkin' | 'blunt' | 'barbed' | 'venomed' | 'pitch';
export type MetalName = 'iron' | 'steel' | 'golden' | 'star_iron';
export type Substance = 'fire' | 'cold' | 'lightning' | 'acid' | 'force' | 'light' | 'shadow' | 'mind' | 'death'
  | 'earth' | 'air' | 'water' | 'growth';
export type FeatherName = 'goose' | 'owl' | 'seeking' | 'returning' | 'parting';
export interface Arrow { head: HeadName; metal: MetalName; shaft?: Substance; feathers: FeatherName }
export type ShaftId = `${Substance}_shaft`;
// What can be learned of an arrow, by its place on it. The bodkin is a head as the others are.
export type FletchId = Exclude<HeadName, 'plain'> | 'metal' | ShaftId | Exclude<FeatherName, 'goose'>;
type Part = 'head' | 'metal' | 'shaft' | 'feathers';

// The arrows that whoever has a bow makes, from what they have learned (DR-739, OR-14375). There is one of each place
// on an arrow, and it is chosen once, so that no two rangers' arrows need be alike; what was chosen can be learned
// again, and then does more. What each does to whoever is struck is HallTips'.
export class HallQuiver {
  static readonly arts: Readonly<Record<FletchId, Art>> = {
    broad: { name: 'Broad heads', says: 'A wide wound, that bleeds twice as fast.', again: ['It bleeds for twice as long.'] },
    bodkin: { name: 'Bodkin heads', says: 'Each arrow goes on through one more.',
      again: ['Each arrow goes on through two more.'] },
    blunt: { name: 'Blunt heads', says: 'Whoever is struck is thrown back.', again: ['They are thrown twice as far.'] },
    barbed: { name: 'Barbed heads', says: 'It stays in, and they go lame.', again: ['Lame for twice as long.'] },
    venomed: { name: 'Venomed heads', says: 'Poison works in whoever is struck.',
      again: ['The poison works for twice as long.'] },
    pitch: { name: 'Heads in burning pitch', says: 'Whoever is struck may catch fire.',
      again: ['It burns where it falls, as well.'] },
    metal: { name: 'Steel heads', says: 'Surer, and one more harm.',
      again: ['Golden heads: surer, and two more harm.', 'Star-iron heads: surer, and three more harm.'] },
    fire_shaft: { name: 'A shaft with fire in it', says: 'It bursts, and all who are near may burn.',
      again: ['It bursts half as wide again.'] },
    cold_shaft: { name: 'A shaft with cold in it', says: 'Each goes deeper, until they stand frozen.',
      again: ['Each goes twice as deep.'] },
    lightning_shaft: { name: 'A shaft with lightning in it', says: 'It leaps to two others who wear iron.',
      again: ['It leaps to four others.'] },
    acid_shaft: { name: 'A shaft with acid in it', says: 'It clings, and eats their armour.',
      again: ['It clings for twice as long.'] },
    force_shaft: { name: 'A shaft with force in it', says: 'Whoever stands by them is thrown as well.',
      again: ['All are thrown half as far again.'] },
    light_shaft: { name: 'A shaft with light in it', says: 'All who are near are blinded, and stray.',
      again: ['They stray for twice as long.'] },
    shadow_shaft: { name: 'A shaft with shadow in it', says: 'The next blow of whoever is struck misses.',
      again: ['Their next two blows miss.'] },
    mind_shaft: { name: 'A shaft with a whisper in it', says: 'Whoever is struck turns upon the rest.',
      again: ['They are turned for twice as long.'] },
    death_shaft: { name: 'A shaft with death in it', says: 'Whoever falls by it rises to fight for you.',
      again: ['Six of them at once, and not three.'] },
    earth_shaft: { name: 'A shaft with earth in it', says: 'Roots hold whoever is struck where they stand.',
      again: ['They hold for twice as long.'] },
    air_shaft: { name: 'A shaft with wind in it', says: 'It turns from walls, and blows foes aside.',
      again: ['It blows them twice as far.'] },
    water_shaft: { name: 'A shaft with water in it', says: 'It drenches: fire goes out, lightning and cold bite.',
      again: ['It drenches them twice as far about.'] },
    growth_shaft: { name: 'A shaft with thorns in it', says: 'Thorns grow where it comes down.',
      again: ['The thorns stand for twice as long.'] },
    owl: { name: 'Owl feathers', says: 'Unheard: from far off it strikes twice.', again: [] },
    seeking: { name: 'Seeking feathers', says: 'It bends toward whoever is near its way.', again: [] },
    returning: { name: 'Returning feathers', says: 'It comes back, through whoever is there.', again: [] },
    parting: { name: 'Parting feathers', says: 'It parts as it strikes, to two others.', again: [] },
  };
  static readonly all = Object.keys(this.arts) as FletchId[];
  private static readonly metals: readonly MetalName[] = ['iron', 'steel', 'golden', 'star_iron'];
  private static readonly feathers: readonly string[] = ['owl', 'seeking', 'returning', 'parting'];
  // How many arts one has before a shaft is offered that has something in it, and feathers that do anything.
  private static readonly from: Readonly<Record<Part, number>> = { head: 0, metal: 1, feathers: 2, shaft: 2 };
  static is(id: string): id is FletchId { return id in this.arts; }
  static part(id: FletchId): Part {
    return id === 'metal' ? id : id.endsWith('_shaft') ? 'shaft' : this.feathers.includes(id) ? 'feathers' : 'head';
  }
  // Whether one can learn this who has these: where its place is free, and not before its time.
  static open(id: FletchId, had: readonly ArmId[]): boolean {
    const part = this.part(id);
    return had.includes(id) || (had.length >= this.from[part] && !had.some(h => this.is(h) && this.part(h) === part));
  }
  private static has(arms: readonly ArmId[], part: Part): FletchId | undefined {
    return arms.find((id): id is FletchId => this.is(id) && this.part(id) === part);
  }
  // The arrow that one makes who has learned these.
  static arrow(arms: readonly ArmId[]): Arrow {
    const shaft = this.has(arms, 'shaft')?.replace('_shaft', '') as Substance | undefined;
    return { head: (this.has(arms, 'head') ?? 'plain') as HeadName, metal: this.metals[this.plus(arms)]!,
      ...shaft && { shaft }, feathers: (this.has(arms, 'feathers') ?? 'goose') as FeatherName };
  }
  // By how much its metal makes it surer and harder, as the books' +1 does.
  static plus(arms: readonly ArmId[]): number { return arms.filter(a => a === 'metal').length; }
  // How often its head has been learned, and its shaft.
  static twice(arms: readonly ArmId[], part: 'head' | 'shaft'): boolean {
    const id = this.has(arms, part);
    return !!id && arms.filter(a => a === id).length > 1;
  }
}
