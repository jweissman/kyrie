import type { Species } from '../rules/catalog-schema';
import { Abilities } from '../ports/abilities';
import { Bestiary } from '../ports/bestiary';
import { CreatureVariants, type Variation } from '../creature-variants';
import { HandbookText } from './text';

// What a creature's own page says of the kinds it comes in, from the catalog's variations alone (OR-8604): the kinds
// it is always met as (a dragon's lineages, an elemental's elements, a golem's materials) and what each gives it, the
// power those kinds share (a dragon's breath), and the variations it may be met with besides, by axis.
export class CreatureKin {
  static parts(s: Species): [string, string][] {
    return [...this.kinds(s), ...this.shared(s), ...this.variants(s)];
  }
  // The kinds altered from it (the dog from the hound). Its kinds' powers are told in its body, never linked (OR-7785).
  static refs(id: string): string[] {
    return Bestiary.catalogued.filter(k => Bestiary.creature(k).variantOf === id).map(k => `species:${k}`);
  }
  private static structurals(s: Species): [string, Variation][] {
    return CreatureVariants.structuralsFor(s).map(id => [id, CreatureVariants.variations[id]!]);
  }
  // "A dragon is always of one lineage. Red: fire breath; resists fire." A sentence a kind that gives something; those
  // that give nothing are named in the first.
  private static kinds(s: Species): [string, string][] {
    const kinds = this.structurals(s);
    if (!s.requires || !kinds.length) { return []; }
    const said = kinds.map(([id, v]) => [HandbookText.capital(v.word || id), this.gives(v)] as const);
    const bare = said.filter(([, gives]) => !gives).map(([word]) => word.toLowerCase());
    const head = `${HandbookText.capital(this.a(s.name.toLowerCase()))} is always of one ${s.requires}`;
    return [['Kinds', [bare.length === said.length ? `${head}: ${this.or(bare)}.` : `${head}.`,
      ...said.filter(([, gives]) => gives).map(([word, gives]) => `${word}: ${gives}.`)].join(' ')]];
  }
  // What a kind gives, plainly: its powers by name, then what its nature makes it proof against or hurt by, once each
  // and without the fractions the stat block gives ("resists fire", "hurt by cold").
  private static gives(v: Variation): string {
    const powers = (v.abilities ?? []).map(a => HandbookText.ability(a).toLowerCase());
    const natures = (v.traits ?? []).flatMap(t => HandbookText.trait(t)).flatMap(line => line.split(/,\s*|\.\s*/))
      .map(said => said.trim().toLowerCase().replace(/^resists \d+% of /, 'resists ')
        .replace(/^takes \d+% more /, 'hurt by ')).filter(Boolean);
    const by = new Map<string, string[]>();
    for (const said of new Set(natures)) {
      const [, verb = '', what = said] = /^(resists|hurt by|immune to) (.+)$/.exec(said) ?? [];
      by.set(verb, [...by.get(verb) ?? [], what]);
    }
    return [...powers, ...[...by].map(([verb, what]) => `${verb ? `${verb} ` : ''}${this.and(what)}`)].join('; ');
  }
  private static and(words: string[]): string {
    return words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words.at(-1)}` : words[0]!;
  }
  // The power most of its kinds share, as its own entries describe it, under the word their names share ("fire
  // breath", "cold breath": Breath): only where two kinds or more say it alike.
  private static shared(s: Species): [string, string][] {
    const given = [...new Set(this.structurals(s).flatMap(([, v]) => v.abilities ?? []))];
    const said = new Map<string, number>();
    for (const a of given) {
      const d = Abilities.of(a)?.description;
      if (d) { said.set(d, (said.get(d) ?? 0) + 1); }
    }
    const [text, count] = [...said].sort(([, a], [, b]) => b - a)[0] ?? ['', 0];
    const words = given.map(a => HandbookText.ability(a).toLowerCase().split(' ').at(-1));
    const head = words.length && words.every(w => w === words[0]) ? words[0]! : '';
    return count >= 2 && head ? [[HandbookText.capital(head), text.replace(/\bthe creature\b/g, `the ${s.name.toLowerCase()}`)]]
      : [];
  }
  // "It may be met changed by material, clay, stone or iron": every variation of its own type that fits it, its kinds'
  // axis apart and none met only where an author names it. One that fits every type of its kind is the bestiary's to
  // say once (CreatureKin.common, OR-9871), never each page's.
  private static variants(s: Species): [string, string][] {
    const by = this.axes(([, v]) => !!v.types?.includes(s.type ?? '') && v.axis !== s.requires
      && v.kinds.includes(s.kind ?? 'animal'));
    return by.length ? [['Variants', `It may be met changed ${by.join('; ')}.`]] : [];
  }
  // What every kind may be met changed by, and what every beast besides: said once at the head of the bestiary.
  static common(): string {
    const all = this.axes(([, v]) => !v.types && v.kinds.includes('monster') && v.kinds.includes('animal'));
    const beasts = this.axes(([, v]) => !v.types && !v.kinds.includes('monster') && v.kinds.includes('animal'));
    return `Any kind may be met changed ${all.join('; ')}${beasts.length ? `; and a beast ${beasts.join('; ')}` : ''}.`;
  }
  private static axes(fits: (entry: [string, Variation]) => boolean): string[] {
    const axes = new Map<string, string[]>();
    for (const [id, v] of Object.entries(CreatureVariants.variations).filter(x => !x[1].unplaced && fits(x))) {
      axes.set(v.axis, [...axes.get(v.axis) ?? [], (v.word || id).replaceAll('_', ' ')]);
    }
    return [...axes].map(([axis, words]) => `by ${axis.replaceAll('_', ' ')}, ${this.or([...new Set(words)])}`);
  }
  private static or(words: string[]): string {
    return words.length > 1 ? `${words.slice(0, -1).join(', ')} or ${words.at(-1)}` : words[0]!;
  }
  private static a(word: string): string { return `${/^[aeiou]/.test(word) ? 'an' : 'a'} ${word}`; }
}
