import { VoiceWords } from 'kyr-lang';
import { Persona, type Quarter } from '../ports/persona';
import { QualityWords } from './quality-words';
import { Words } from './words';

// Who somebody is, told by what stands out in them (DR-415; the owner, 25 December: "The most damning thing is how
// repetitious the character descriptions are"): first something seen (what they were before, what they wear, what they
// carry), then the three of their graded words farthest from the middle of their scales, each by a thing they do
// (data/generation/tables/persona.json's personaTelling), never by its word. A word at the middle is not told: every
// word they have stands on their sheet (words). The sentences are drawn from several shapes, and what is told of a
// word from several lines, by who they are (DR-013), so that somebody is told the same wherever they are met and two
// people of one life seldom alike: bun scripts/people-told.ts measures it.
// What of them can be seen: a trade they had, by its name; the armour worn and the weapon in hand, by theirs; and
// their people and calling ("dwarf warrior"), told where there is none of the rest, unless it is nothing to tell (a
// human of no calling): then that they go unarmed. apart: the lines told of others of the company, which they are told
// apart from (OR-12761: "has not been ill a day in his life" of Edwy, and "in her life" of Tilda beside him).
export interface Seen { trade?: string; worn?: string; hand?: string; kind?: string; apart?: ReadonlySet<string> }
// told: the whole of it, for their page; like: what they are like in a sentence, where what is seen of them stands
// beside it already; words: every graded word they have, by its quarter.
export interface PersonaShown { told: string; like: string; words: { quarter: string; words: string[] }[] }
interface Trait { word: string; well: boolean; does: string }

export class PersonaStory {
  // Every word but those that grade a quality's own faculty, which the quality's word says (OR-7999).
  static get said(): string[] {
    const faculties: string[] = Object.values(QualityWords.faculty);
    return Persona.order.filter(a => !faculties.includes(a));
  }
  // The company's wealth and sway are its coin and its station (PersonaFacts), the same for each of them: they tell
  // nobody from another, and would tell them anew with every sale.
  private static readonly shared = ['wealth', 'sway'];
  static readonly most = 3;
  // What they are like in a sentence, by how many of their words stand out (a rare life has fewer than two).
  private static readonly like = ['', '{Actor} {1}.', '{Actor} {1}, {and 2} {they} {2}.',
    '{Actor} {1}, {and 2} {they} {2}.'];
  private static readonly quarters: Record<Quarter, string> = { physical: 'Body', social: 'Standing', mental: 'Mind',
    spiritual: 'Nature' };
  // Somebody's telling from their words' values (Persona.unpack's, as the world holds them).
  static of(name: string, pronouns: string | undefined, held: Record<string, number>, seen: Seen): PersonaShown {
    const key = this.key(held);
    const traits = this.standing(held, key, seen.apart);
    const who = { actor: name, pronoun: pronouns ?? 'they', many: false, values: this.facts(seen) };
    const first = this.drawn(this.openings(seen, traits.length > 0), `${key}:seen`)!;
    // The shapes for the traits the first sentence leaves to tell: all of them, or all but the first.
    const left = '123'.slice(first.includes('{1}') ? 1 : 0, traits.length);
    const rest = left && this.drawn(Persona.of.told[left]!, `${key}:told`)!;
    const [told, like] = [[first, rest].filter(Boolean).join(' '), this.like[traits.length] || first]
      .map(text => VoiceWords.render(this.filled(text, traits), who));
    return { told: told!, like: like!, words: this.words(held) };
  }
  // The lines told of each of some people in turn, each apart from those before them.
  static apart(people: readonly Record<string, number>[]): Set<string> {
    const told = new Set<string>();
    for (const held of people) { this.standing(held, this.key(held), told).forEach(t => told.add(t.does)); }
    return told;
  }
  private static key(held: Record<string, number>): string {
    return this.said.filter(a => !this.shared.includes(a)).map(a => held[a]).join('');
  }
  // The three farthest from the middle, one before another as far by a keyed draw; those well said of them together,
  // so that a telling turns on a "but" once at most. A word whose every line is told of another already gives way to
  // the next as far, but where they would have nothing told of them.
  private static standing(held: Record<string, number>, key: string, apart?: ReadonlySet<string>): Trait[] {
    const all = this.farthest(held, key).map((word): Trait & { again: boolean } => {
      const lines = Persona.of.telling[`${word}+${Persona.grade(held[word]!)}`]!, own = lines.filter(l => !apart?.has(l));
      return { word, well: Persona.well(word, held[word]!), again: !own.length,
        does: this.drawn(own.length ? own : lines, `${key}:${word}:does`)! };
    });
    const own = all.filter(t => !t.again), far = (own.length ? own : all.slice(0, 1)).slice(0, this.most);
    const first = far[0]?.well;
    return [...far.filter(t => t.well === first), ...far.filter(t => t.well !== first)];
  }
  // The words told of somebody, the farthest from the middle first; none at the middle itself.
  static farthest(held: Record<string, number>, key: string): string[] {
    return this.said.filter(a => !this.shared.includes(a))
      .map(a => ({ a, far: Math.abs(Persona.grade(held[a]!) - 3.5), roll: this.roll(`${key}:${a}`) }))
      .filter(x => x.far > 1).sort((x, y) => y.far - x.far || x.roll - y.roll).map(x => x.a);
  }
  private static words(held: Record<string, number>): PersonaShown['words'] {
    const { said } = this;
    return Persona.quarters.map(q => ({ quarter: this.quarters[q],
      words: Persona.of.quarters[q].filter(a => said.includes(a)).map(a => Persona.word(a, held[a]!)) }));
  }
  // The first sentences that say what can be seen of them; their people and calling, or that they go unarmed, only
  // where nothing else can. One that goes on to a trait is for those who have any.
  private static openings(seen: Seen, any: boolean): string[] {
    const { kind, bare, ...more } = Persona.of.seen;
    const all = Object.entries(more).filter(([needs]) => needs.split('+').every(n => seen[n as keyof Seen]))
      .flatMap(([, lines]) => lines);
    return (all.length ? all : [...seen.kind ? kind! : [], ...bare!]).filter(l => any || !l.includes('{1}'));
  }
  private static facts(seen: Seen): Record<string, string> {
    const { trade, worn, hand, kind } = seen;
    return { ...kind ? { kind: Words.article(kind) } : {}, ...trade ? { trade: Words.article(trade) } : {},
      ...worn ? { coat: worn } : {},
      ...hand ? { hand: Words.article(hand), arm: hand } : {} };
  }
  // The traits set into a shape: {1} what the first has them do; {and 2} the word that joins the second to the first,
  // "and" where both are well said of them or both ill, else "but"; {Turn 3} a sentence of the third's own, begun with
  // "But" where it goes against the second.
  private static filled(text: string, traits: Trait[]): string {
    return text.replace(/\{(?:(and|Turn) )?([123])\}/g, (_, join: string | undefined, n: string) => {
      const at = Number(n) - 1;
      if (!join) { return traits[at]!.does; }
      const agrees = traits[at]!.well === traits[at - 1]!.well;
      return join === 'and' ? agrees ? 'and' : 'but' : agrees ? '{They}' : 'But {they}';
    });
  }
  // One of several by a key (DR-013): the same key draws the same.
  private static drawn(from: readonly string[], key: string): string | undefined {
    return from[Math.floor(this.roll(key) * from.length)];
  }
  private static roll(key: string): number {
    let h = 2166136261;
    for (let i = 0; i < key.length; i++) { h = Math.imul(h ^ key.charCodeAt(i), 16777619); }
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
  }
}
