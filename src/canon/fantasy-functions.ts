import folk from '../../data/generation/scenes/folk.json';
import { FamilyNames } from './family-names';
import { Fighting } from '../rules/fighting';

// The functions the fantasy rules give the expressions (OR-7212: the rules import no domain), beside the kernel's
// own: an ability score's modifier, and the names of a story's people (apart, another, kindred). Given by the
// setting's install at the composition root (src/canon/setting-install.ts: Expressions.extend), never as the runtime
// loads, so that the runtime's content and the mechanics' text read them of the expressions (Expressions.stdlib).
export class FantasyFunctions {
  private static readonly families = (folk as unknown as { family: Record<string, string[]> }).family;
  private static readonly given = (folk as unknown as { given: Record<string, Record<string, string[]>> }).given;
  // An ability score's modifier (the rules' own: Fighting.statMod).
  static statMod(score: unknown): number { return Fighting.statMod(score); }
  // The name of one of a story's people, apart from the names the country's folk have (two Caelynns on one quay:
  // PT-28): the name drawn, or, when one of the folk has it already, that name with a family's to it, as a town names
  // its own once its people's names have all been given (Communities.distinct). The family is chosen by who they are
  // (`by`: their part in the story), so two of a country's stories that draw one taken name do not give it one family.
  static apart(drawn: unknown, taken: unknown, ancestry: unknown, ...by: unknown[]): string {
    const name = String(drawn), had = new Set(Array.isArray(taken) ? taken.map(String) : []);
    if (!had.has(name)) { return name; }
    const families = FantasyFunctions.families[String(ancestry)] ?? FantasyFunctions.families.human!;
    let h = 2166136261;
    for (const ch of [name, ...by].join('|')) { h = Math.imul(h ^ ch.charCodeAt(0), 16777619); }
    const named = families.map((_, i) => `${name} ${families[((h >>> 0) + i) % families.length]!}`);
    return named.find(n => !had.has(n)) ?? named[0]!;
  }
  // One of the company's own family is called by a given name of their own, of their people and their sex, none of the
  // country's folk's: a mother come home to was Jassin Galanodel, at the inn where Jassin the charcoal-burner was
  // looking for work (play 10), a dwarf's mother Ulfgar, and an elf's mother and brother both Lia. Chosen by who they
  // are ("she:drover_wife": their pronoun and their part); failing one, apart.
  static another(drawn: unknown, taken: unknown, ancestry: unknown, who: unknown): string {
    const name = String(drawn), had = new Set(Array.isArray(taken) ? taken.map(String) : []);
    const [pronoun = 'she', part = ''] = String(who).split(':');
    const folk = FantasyFunctions.given[String(ancestry)] ?? FantasyFunctions.given.human!;
    const all = folk[pronoun] ?? folk.she ?? [], free = all.filter(n => !had.has(n));
    let h = 2166136261;
    for (const ch of [name, part].join('|')) { h = Math.imul(h ^ ch.charCodeAt(0), 16777619); }
    // Every given name of theirs taken already (a dwarf town's ten women's names), one of them with a family's to it,
    // never a name of the other sex (the fever's mother had been Brottor Strakeln: OWN-51).
    return free.length ? free[(h >>> 0) % free.length]!
      : FantasyFunctions.apart(all.length ? all[(h >>> 0) % all.length]! : drawn, taken, ancestry, part);
  }
  // One of a family a story casts, named with the rest of it (see FamilyNames): who the family is (its town and
  // story), their part in it and the family's parts ("Lowmouth:drover|son|she:wife:elder he:son"), and the
  // protagonist's name where they are of it.
  static kindred(taken: unknown, ancestry: unknown, family: unknown, own?: unknown): string {
    const [key = '', part = '', roster = ''] = String(family).split('|');
    const names = FamilyNames.household({ key, people: String(ancestry), roster,
      taken: Array.isArray(taken) ? taken.map(String) : [], ...typeof own === 'string' && own ? { own } : {} });
    return names[part] ?? part;
  }
  static readonly functions = { statMod: FantasyFunctions.statMod, apart: FantasyFunctions.apart,
    another: FantasyFunctions.another, kindred: FantasyFunctions.kindred };
}

