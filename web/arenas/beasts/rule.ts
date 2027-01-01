import { Beasts } from './beasts';
import type { Beast, Bodies, Two } from './kinds';
import told from './kin.json';
import { Peoples, type Arms } from './peoples';

// A creature as the books tell it: as little as says what it is made like.
export interface Creature { name: string; type: string; attacks: readonly string[] }
// How it was made. well: with all that it is known by; passably: as what is nearest to it, and told for it; not: its
// kind of body is not drawn yet, or it would be told as another beast. lacks: what it is known by that is not drawn.
// Of a person, as is their people, and arms what they hold (Peoples).
export interface Ruled { body: Bodies; as: string; how: 'well' | 'passably' | 'not'; beast?: Beast; arms?: Arms;
  lacks: readonly string[] }
type V = readonly [number, number, number];
interface Line { as: string; size?: string; names: readonly string[] }
interface Named { as: string; near: boolean; own: readonly string[]; at: number }

// From a creature's name, its type, its size and its blows to a kind of body and its measures (DR-714).
export class BeastRule {
  private static readonly tall: Readonly<Record<string, number>> = told.sizes;
  private static readonly lines: readonly Line[] = told.kin;
  private static readonly dyes = told.dyes as unknown as Readonly<Record<string, V>>;
  // The measures that are parts of others, or angles, and no lengths.
  private static readonly parts = ['limb', 'croup', 'waist', 'rise', 'droop', 'snout', 'jaw', 'stoop', 'broad', 'rears'];
  // What is said of a dead thing besides what it was.
  private static readonly undead = ['skeleton', 'zombie', 'human', 'warrior', 'commoner', 'advanced', 'skeletal'];
  private static words(text: string): string[] { return text.toLowerCase().split(/[^a-z]+/).filter(Boolean); }
  // Where the words of one name are in another for the last time, one after the other; less than 0 if nowhere.
  private static within(words: readonly string[], own: readonly string[]): number {
    return words.findLastIndex((_, at) => own.every((w, i) => words[at + i] === w));
  }
  // The line whose name is in this one: of most words, and then the last of them.
  private static named(words: readonly string[]): Named | undefined {
    const all = this.lines.flatMap(({ as, names }) => names.map((name): Named => {
      const own = this.words(name);
      return { as, near: name.includes('~'), own, at: this.within(words, own) };
    }));
    return all.filter(({ at }) => at >= 0).sort((a, b) =>
      b.own.length - a.own.length || b.at - a.at || Number(a.near) - Number(b.near))[0];
  }
  // What it is known by, and whether each of those is drawn.
  private static marked(words: readonly string[]): (typeof told.marks)[number][] {
    return told.marks.filter(({ names }) => names.some(n => this.within(words, this.words(n)) >= 0));
  }
  // What it is made as by what it is and how it strikes, where its name is not known.
  private static typed({ type, attacks }: Creature): string {
    const is = this.words(type), does = attacks.flatMap(a => this.words(a));
    const lines: readonly { as: string; type?: string; does?: string }[] = told.types;
    return lines.find(line => (!line.type || is.includes(line.type)) && (!line.does || does.includes(line.does)))!.as;
  }
  static of(creature: Creature): Ruled {
    const words = this.words(creature.name), named = this.named(this.living(words)) ?? this.named(words);
    const as = named?.as ?? this.typed(creature), known = this.marked(words);
    const wants = known.filter(({ state }) => state !== 'drawn'), lacks = wants.map(({ part }) => part);
    const own = (Beasts.all as Readonly<Record<string, Beast>>)[as];
    const undrawn = wants.some(({ state }) => state === 'must'), all = !!named && !named.near && known.length > 0;
    if (Peoples.names.includes(as)) {
      const how = undrawn ? 'not' : all && !wants.length ? 'well' : 'passably';
      return { body: 'person', as, how, lacks, arms: this.holds(creature, { ...told.tools, ...told.arms }) };
    }
    if (!own) { return { body: as as Bodies, as, how: 'not', lacks }; }
    const beast = this.dyed(this.armed(this.sized(own, as, creature.type), creature), words);
    const bones = words.includes('skeleton') && as !== 'skeleton', four = beast.kind !== 'two';
    const well = all && !wants.length && !(bones && four);
    const how = undrawn ? 'not' : well ? 'well' : 'passably';
    return { body: beast.kind, as, how, lacks, beast: bones ? this.bones(beast) : beast };
  }
  // What a dead thing was, which is how it is made.
  private static living(words: readonly string[]): readonly string[] {
    const left = words.filter(w => !this.undead.includes(w));
    return left.length ? left : words;
  }
  private static bones(beast: Beast): Beast {
    const { colours, holds } = Beasts.all.skeleton as Two;
    if (beast.kind !== 'two') { return { ...beast, colours }; }
    return { ...beast, colours, bare: true, wears: undefined, ear: 0, belly: 0, limb: beast.limb * 0.5,
      holds: beast.holds ?? holds };
  }
  private static sized(beast: Beast, as: string, type: string): Beast {
    const { tall } = this, own = this.lines.find(line => line.as === as)?.size ?? 'Medium';
    return this.scaled(beast, (tall[type.split(' ')[0]!] ?? tall.Medium!) / tall[own]!);
  }
  // Every length of it so many times as long; and its limbs a little thicker than that where it is larger.
  static scaled(beast: Beast, by: number): Beast {
    const thick = (beast.kind !== 'two' ? Math.sqrt(by) : by) * by ** 0.08;
    const all = Object.entries(beast).map(([name, n]): [string, unknown] =>
      [name, typeof n === 'number' && !this.parts.includes(name) ? n * by : n]);
    return { ...Object.fromEntries(all) as unknown as Beast, limb: beast.limb * thick };
  }
  // What it strikes with: the first of these that one of its blows is named for.
  private static holds({ attacks }: Creature, arms: Readonly<Record<string, readonly string[]>>): Arms | undefined {
    const does = attacks.flatMap(a => this.words(a));
    return Object.entries(arms).find(([, all]) => all.some(w => does.includes(w)))?.[0] as Arms | undefined;
  }
  private static armed(beast: Beast, creature: Creature): Beast {
    if (beast.kind !== 'two') { return beast; }
    const holds = this.holds(creature, told.arms) as Two['holds'];
    return { ...beast, holds, blow: holds === 'spear' ? 'thrust' : holds ? 'swing' : 'claw' };
  }
  // Dyed as a hide is, which is nearer to grey than the word for it.
  private static dyed(beast: Beast, words: readonly string[]): Beast {
    const dye = words.map(w => this.dyes[w]).find(Boolean);
    if (!dye) { return beast; }
    const grey = (dye[0] + dye[1] + dye[2]) / 3, [r, g, b] = dye.map(n => n + (grey - n) * 0.35) as [...V];
    return { ...beast, colours: { ...beast.colours, hide: [r, g, b], under: [r + 20, g + 18, b + 14] } } as Beast;
  }
}
