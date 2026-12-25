import type { Species } from '../rules/catalog-schema';
import { Abilities } from '../ports/abilities';
import { Canon } from '../canon/canon';
import { Defenses } from '../rules/defenses';
import { Bestiary } from '../ports/bestiary';
import { CreatureVariants, type Variation } from '../creature-variants';
import { HandbookText } from './text';

// What a creature's own page says of the kinds it comes in, from the catalog's variations alone (OR-8604): the kinds
// it is always met as (a dragon's lineages, an elemental's elements, a golem's materials) and what each gives it, the
// power those kinds share (a dragon's breath), and the variations it may be met with besides, by axis.
export class CreatureKin {
  static parts(s: Species): [string, string][] {
    return [...this.kinds(s), ...this.shared(s)];
  }
  // What every kind of harm does to it, its own and what its nature gives it (the dead and radiance, mist and force):
  // a page says both in its one line, the traits it links saying only what they are (OR-11411).
  static borne(s: Species): Record<string, number> {
    const out = { ...Defenses.fractions(s.defenses) };
    for (const r of (s.traits ?? []).map(t => Canon.traits[Canon.resolve('traits', t)]?.modifiers?.resistances ?? {})) {
      for (const [type, by] of Object.entries(r)) { out[type] = (out[type] ?? 0) + by; }
    }
    return Object.fromEntries(Object.entries(out).filter(([, by]) => by));
  }
  // The kinds altered from it (the dog from the hound). Its kinds' powers are told in its body, never linked (OR-7785).
  static refs(id: string): string[] {
    return Bestiary.catalogued.filter(k => Bestiary.creature(k).variantOf === id).map(k => `species:${k}`);
  }
  private static structurals(s: Species): [string, Variation][] {
    return CreatureVariants.structuralsFor(s).map(id => [id, CreatureVariants.variations[id]!]);
  }
  // "A dragon is always of one lineage. Red: fire breath; resists fire." A sentence a kind that gives something; those
  // that give nothing are named in the first, beside the rest where some give and some do not ("A golem is always of
  // one material: clay or stone, or one of these. Iron: hurt by lightning.").
  private static kinds(s: Species): [string, string][] {
    const kinds = this.structurals(s);
    if (!s.requires || !kinds.length) { return []; }
    const said = kinds.map(([id, v]) => [HandbookText.capital(v.word || id), this.gives(v)] as const);
    const bare = said.filter(([, gives]) => !gives).map(([word]) => word.toLowerCase());
    const head = `${HandbookText.capital(this.a(s.name.toLowerCase()))} is always of one ${s.requires}`;
    const rest = bare.length === said.length ? '' : ', or one of these';
    return [['Kinds', [bare.length ? `${head}: ${this.or(bare)}${rest}.` : `${head}.`,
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
  // A page names no variations a kind may be met changed by (the owner, 25 December: excessive, and unnecessary):
  // what every kind may be is said once at the bestiary's head, and a page will link the variants actually met
  // (OR-10065), never list what could be.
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
