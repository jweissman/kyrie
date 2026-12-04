import tongues from 'languages';
import data from '../../data/generation/scenes/tongue-names.json';
import folk from '../../data/generation/scenes/folk.json';
import naming from '../../data/generation/scenes/naming.json';
import places from '../../data/generation/tables/places.json';
import names from '../../data/generation/tables/names.json';
import { Names, type Chain } from '../ports/names';

interface Tongue {
  modifiers: string[]; heads: string[]; chained: number; places: number; stands?: Record<string, string>;
}
interface Tables { placeFeature: { groups: Record<string, string[]> }; placeAffix: { groups: Record<string, string[]> };
  townsfolkName: { groups: Record<string, string[]> } }

// The names of a people who speak a tongue of the languages project (data/generation/scenes/tongue-names.json: the
// lizardfolk and the kobolds in Vyrmál, the elder wyrm-speech), "a mix of generative and then Markov from the corpus"
// (the owner, 29 November, night). A person's name is first made as the tongue makes names, by meaning: a modifier and
// a head compounded by its own rules (black and claws, Svartrklær; fire and crest, Eldkambr). Then the name chain
// learns from those compounds and draws new names in their manner, none of them like a compound, nor like any name the
// setting already gives (its peoples' given names and its townsfolk's): so the people is not only its compounds. A
// tongue's place names are learnt the same way, from every name its dictionary says for what a country's places mean,
// and a settlement of it may take one (see PlaceNames).
export class TongueNames {
  static readonly peoples = data.peoples as Record<string, string>;
  private static readonly own = data.tongues as Record<string, Tongue>;
  private static readonly made = new Map<string, string[]>();
  private static readonly chains = new Map<string, Chain>();
  // The tongue a people's own names are in, where it has one.
  static of(people: string): string | undefined { return this.peoples[people]; }
  // A people's names: the compounds, then the chain's, the same every time.
  static people(people: string): string[] | undefined {
    const tongue = this.of(people), own = tongue ? this.own[tongue] : undefined;
    if (!tongue || !own) { return undefined; }
    let names = this.made.get(tongue);
    if (!names) {
      const compounds = this.compounds(tongue, own);
      const drawn = Names.chain(compounds).draw(own.chained, { random: Names.seeded(`tongue-names:${tongue}`),
        excluded: new Set([...compounds, ...this.given()].map(n => n.toLowerCase())) });
      names = [...compounds, ...drawn];
      this.made.set(tongue, names);
    }
    return names;
  }
  // Every modifier with every head the tongue has the words for, said as it says a compound.
  static compounds(tongue: string, own: Pick<Tongue, 'modifiers' | 'heads'> = this.own[tongue]!): string[] {
    const dictionary = tongues.getDictionary(tongue);
    return [...new Set(own.modifiers.flatMap(m => own.heads.filter(h => h !== m).flatMap(h => {
      try { return [this.say(dictionary, [m, h])]; } catch { return []; }
    })))].filter(n => n.length > 2);
  }
  // A word as a tongue says it: by the nearest it has, where its dictionary lacks it (Vyrmál's fen for a carr).
  static word(tongue: string, word: string): string { return this.own[tongue]?.stands?.[word] ?? word; }
  // How often a settlement of the tongue's takes a name in the manner of its place names: one in so many.
  static placed(tongue: string): number | undefined { return this.own[tongue]?.places; }
  // The chain of a tongue's place names: learnt from what its dictionary says for every meaning a country's places
  // are drawn to have (placeFeature and placeAffix, of every kind of country).
  static places(tongue: string): Chain {
    let chain = this.chains.get(tongue);
    if (!chain) {
      const t = { ...places, ...names } as unknown as Tables, dictionary = tongues.getDictionary(tongue);
      const said = Object.keys(t.placeFeature.groups).flatMap(k => (t.placeFeature.groups[k] ?? [])
        .flatMap(f => (t.placeAffix.groups[k] ?? []).flatMap(a => {
          try { return [this.say(dictionary, [...new Set([f, a])])]; } catch { return []; }
        })));
      // What the dictionary passes through as it is (a word it lacks) is no name of the tongue's.
      chain = Names.chain(said.filter(n => !this.english().has(n.toLowerCase())));
      this.chains.set(tongue, chain);
    }
    return chain;
  }
  private static say(dictionary: ReturnType<typeof tongues.getDictionary>, parts: string[]): string {
    return dictionary.translate(...parts as Parameters<typeof dictionary.translate>).trim();
  }
  // The words a country's places are drawn to mean, as they are said in English: never a name drawn by a chain.
  private static said?: Set<string>;
  static english(): Set<string> {
    const t = { ...places, ...names } as unknown as Tables;
    return this.said ??= new Set([...Object.values(t.placeFeature.groups), ...Object.values(t.placeAffix.groups)].flat()
      .map(w => w.toLowerCase()));
  }
  // Every name the setting already gives a person, of any people.
  private static given(): string[] {
    const lists = [folk.given, naming.more] as Record<string, Record<string, string[]>>[];
    const townsfolk = ({ ...places, ...names } as unknown as Tables).townsfolkName.groups;
    return [...lists.flatMap(l => Object.values(l).flatMap(o => Object.values(o).flat())),
      ...Object.values(townsfolk).flat()].filter((n): n is string => typeof n === 'string');
  }
}
