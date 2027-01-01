import { Beasts } from './beasts';
import type { Beast, Bodies, Two } from './kinds';
import { dyes, kin, winged } from './kin';

// A creature as the books tell it: as little as says what it is made like.
export interface Creature { name: string; type: string; attacks: readonly string[] }
// How it was made. well: as what it is, by its name; passably: as what is nearest to it, by its name or its type; not:
// its kind of body is not drawn yet. lacks: what it would have that is not drawn.
export type Made = Readonly<{ body: Bodies; as: string; how: 'well' | 'passably' | 'not'; beast?: Beast; lacks: readonly string[] }>;
type Sized = 'Fine' | 'Diminutive' | 'Tiny' | 'Small' | 'Medium' | 'Large' | 'Huge' | 'Gargantuan' | 'Colossal';

// From a creature's name, its type, its size and its blows to a kind of body and its measures (DR-714).
export class BeastRule {
  private static readonly tall: Readonly<Record<Sized, number>> = { Fine: 9, Diminutive: 16, Tiny: 30, Small: 68, Medium: 114, Large: 176, Huge: 262, Gargantuan: 380,
    Colossal: 540 };
  // How tall a person of the size would be that each body is given at, where that is not a person's own.
  private static readonly own: Readonly<Partial<Record<string, Sized>>> = { bear: 'Large', horse: 'Large', ox: 'Large', elephant: 'Huge', cat: 'Large', ogre: 'Large',
    troll: 'Large', giant: 'Large', minotaur: 'Large', golem: 'Large', kobold: 'Small', goblin: 'Small', imp: 'Small', rat: 'Small', weasel: 'Medium', ape: 'Large' };
  private static readonly arms: readonly (readonly [Two['holds'], string])[] = [
    ['blade', 'sword longsword greatsword scimitar falchion dagger rapier daggers swords longswords blade'],
    ['club', 'club greatclub mace morningstar morningstars warhammer hammer axe battleaxe greataxe waraxe pick'],
    ['spear', 'spear longspear shortspear trident glaive halberd lance'], ['sling', 'sling']];
  private static words(text: string): string[] { return text.toLowerCase().split(/[^a-z]+/).filter(Boolean); }
  // The line whose name is in this one: of most words, and then the last of them.
  private static named(name: string): { as: string; near: boolean } | undefined {
    const words = this.words(name), all = kin.flatMap(([as, names]) => names.split(',').map(n => ({ as, near: n.includes('~'), own: this.words(n) })));
    const found = all.filter(({ own }) => words.some((_, at) => own.every((w, i) => words[at + i] === w)));
    const late = ({ own }: { own: string[] }): number => own.length * 100 + Math.max(...own.map(w => words.lastIndexOf(w)));
    return found.sort((a, b) => late(b) - late(a) || Number(a.near) - Number(b.near))[0];
  }
  // What is made as by what it is and how it strikes, where its name is not known.
  private static typed({ type, attacks }: Creature): string {
    const does = new Set(attacks.flatMap(a => this.words(a))), has = (...all: string[]): boolean => all.some(a => does.has(a)), is = (word: string): boolean => this.words(type).includes(word);
    if (is('ooze') || is('elemental')) { return 'shapeless'; }
    if (is('dragon')) { return 'dragon'; }
    if (is('vermin')) { return 'insect'; }
    if (is('plant') || has('tentacles', 'arms')) { return 'armed'; }
    if (has('hooves')) { return 'horse'; }
    if (is('animal') || is('beast')) { return has('talons') ? 'bird' : has('gore') ? 'ox' : has('claws', 'claw') ? 'cat' : 'wolf'; }
    return is('giant') ? 'ogre' : is('undead') ? 'dead' : is('construct') ? 'golem' : has('tail') ? 'lizardman' : 'man';
  }
  static of(creature: Creature): Made {
    const words = this.words(creature.name), dead = words.includes('skeleton'), named = this.named(this.living(words)) ?? this.named(creature.name);
    const as = named?.as ?? this.typed(creature), own = (Beasts.all as Readonly<Record<string, Beast>>)[as];
    const lacks = winged.some(w => words.includes(w)) ? ['wings'] : [];
    if (!own) { return { body: as as Bodies, as, how: 'not', lacks }; }
    const beast = this.dyed(this.armed(this.sized(own, as, creature.type), creature), words), bones = dead && as !== 'skeleton';
    const how = named && !named.near && !lacks.length && !(bones && beast.kind === 'four') ? 'well' : 'passably';
    return { body: beast.kind, as, how, lacks, beast: bones ? this.bones(beast) : beast };
  }
  // What a dead thing was, which is how it is made.
  private static living(words: readonly string[]): string {
    const left = words.filter(w => !['skeleton', 'zombie', 'human', 'warrior', 'commoner', 'advanced', 'skeletal'].includes(w));
    return left.length === words.length || !left.length ? words.join(' ') : left.join(' ');
  }
  private static bones(beast: Beast): Beast {
    const { colours, holds } = Beasts.all.skeleton as Two;
    return beast.kind === 'two' ? { ...beast, bare: true, wears: undefined, ear: 0, belly: 0, limb: beast.limb * 0.5, holds: beast.holds ?? holds, colours } : { ...beast, colours };
  }
  private static sized(beast: Beast, as: string, type: string): Beast {
    const size = type.split(' ')[0] as Sized;
    return this.scaled(beast, (this.tall[size] ?? this.tall.Medium) / this.tall[this.own[as] ?? 'Medium']);
  }
  // Every length of it so many times as long; and its limbs a little thicker than that where it is larger.
  static scaled(beast: Beast, by: number): Beast {
    const still = new Set(['limb', 'croup', 'waist', 'rise', 'droop', 'snout', 'jaw', 'stoop', 'broad']);
    const all = Object.entries(beast).map(([k, v]): [string, unknown] => [k, typeof v === 'number' && !still.has(k) ? v * by : v]);
    return { ...Object.fromEntries(all) as unknown as Beast, limb: beast.limb * (beast.kind === 'four' ? Math.sqrt(by) : by) * by ** 0.08 };
  }
  private static armed(beast: Beast, { attacks }: Creature): Beast {
    if (beast.kind !== 'two') { return beast; }
    const does = attacks.flatMap(a => this.words(a)), holds = this.arms.find(([, all]) => this.words(all).some(w => does.includes(w)))?.[0];
    return { ...beast, holds, blow: holds === 'spear' ? 'thrust' : holds ? 'swing' : beast.blow === 'bite' ? 'bite' : 'claw' };
  }
  // Dyed as a hide is, which is nearer to grey than the word for it.
  private static dyed(beast: Beast, words: readonly string[]): Beast {
    const dye = words.map(w => dyes[w]).find(Boolean);
    if (!dye) { return beast; }
    const grey = (dye[0] + dye[1] + dye[2]) / 3, [r, g, b] = dye.map(n => n + (grey - n) * 0.35) as [number, number, number];
    return { ...beast, colours: { ...beast.colours, hide: [r, g, b], under: [r + 20, g + 18, b + 14] } } as Beast;
  }
}
