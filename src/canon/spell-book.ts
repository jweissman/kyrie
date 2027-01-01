import type { Effect } from 'kyr-lang';
import concordance from '../../data/sources/srd35/concordance.json';
import srd from '../../data/sources/srd35/spells.json';
import { Canon } from './canon';
import { CanonRuntime } from './canon-runtime';
import type { Ability } from '../rules/catalog-schema';
import type { Parts } from '../looks/parts';
import { type BookSpell, SpellFactsOf, type SpellFacts } from '../looks/spell-facts';
import { spellHands } from '../looks/spell-hands';
import { SpellParts } from '../looks/spell-parts';

// A spell as it is played: how well the rule told it, and why not better; and whether a hand has changed it since.
export interface Played { key: string; name: string; level: number; school: string; how: 'well' | 'passably' | 'not';
  why: string; hand?: true; parts?: Parts }

// Every spell there is, told by the rule and then by any hand (DR-714): the book's, and the catalogue's own.
export class SpellBook {
  private static readonly books = srd.spells as unknown as Readonly<Record<string, BookSpell>>;
  private static readonly named = concordance.spells as unknown as Readonly<Record<string, string>>;
  static book(): Played[] {
    const ours = new Map(Object.entries(this.named).map(([id, key]) => [key, id] as const).reverse());
    return Object.entries(this.books).map(([key, book]) =>
      this.played(SpellFactsOf.all(key, book, this.own(ours.get(key)))));
  }
  static abilities(): Played[] {
    return Object.keys(Canon.abilities).map(id =>
      this.played(SpellFactsOf.all(this.named[id] ?? id, this.books[this.named[id] ?? ''], this.own(id))));
  }
  // The two together, each spell once, by name.
  static all(): Played[] {
    return [...new Map([...this.abilities(), ...this.book()].map(p => [p.key, p])).values()]
      .sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
  }
  private static played(facts: SpellFacts): Played {
    const { key, name, level, school } = facts, { parts, how, why } = SpellParts.read(facts), hand = spellHands[key];
    const told = { key, name, level, school, how, why };
    if (!parts) { return told; }
    return { ...told, ...hand && { hand: true as const },
      parts: { ...parts, ...hand, measure: { ...parts.measure, ...hand?.measure } } };
  }
  // What one written in a line of its own does is read from that line.
  private static own(id: string | undefined): Ability | undefined {
    const ability = id === undefined ? undefined : Canon.abilities[id];
    if (!ability?.effect || ability.effects) { return ability; }
    const { effects } = CanonRuntime.ability(id!, ability) as { effects?: Effect[] };
    return { ...ability, ...effects && { effects } };
  }
}
