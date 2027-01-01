import type { Leaf, ExchangeLine } from './narrator';
import type { CampaignEvent } from '../record';
import type { Note } from './noted';
import type { Part } from './asked-about';
import { Sentences } from './sentences';
import { SpeechTurns } from './speech-turns';

// What a scene tells at a glance, held to a budget (Mission 21: "a three-sentence initial narration budget, including
// sensory detail, without enforcing repetitive writing formulas"; the M20 retrospective's measurement: a town's heart
// told 442–663 words in 21–28 sentences before its four acts). A cap, not a template: it chooses which of the place's
// own sentences are told first and holds the rest for a deliberate look; it writes nothing.
//
// What is always told, whatever the budget: what has changed since the company was last here, and what bears on an
// aim it holds (a clue the place tells must never be the one held back). Then, up to the budget: the place's own first
// sentence (what it is), one sentence of its life now (who or what is about), and the place's next sentences in its
// own order. Each line is kept whole or held whole within its paragraph's order; nothing is cut mid-sentence.
//
// The kinds are the narrator's (Narrator.leaf): `standing` is the place's own telling (its first paragraph `lead`),
// `life` who and what is about, `changed` what is new since the last visit, `bearing` a clue: typed by what the
// observation is (SceneBudget.bears, from Observation.aspect and .teaches), never guessed from its words.
// `over` is what something else on the page tells better: held whatever the room (a trap's sign, once it is made out).
export type BudgetKind = 'lead' | 'standing' | 'life' | 'changed' | 'bearing' | 'over';
// group: the paragraph a line is told in (several observations of one place run on as one paragraph); lines of one
// group are told, and held, joined again as the paragraph they came from.
// heard: somebody the company does not know breathing close by in the dark (Strangers), told whatever the room is.
export interface BudgetLine { text: string; kind: BudgetKind; group?: number; heard?: true }
export interface Budgeted {
  // Told now, as paragraphs in the order the place tells them.
  told: { text: string; kind: BudgetKind }[];
  // Held for a deliberate look, whole paragraphs or the rest of one, in order.
  held: string[];
  // Sentences counted against the budget, and those told regardless of it.
  counted: number; always: number;
  // What came of coming here that the glance leaves to a deliberate look (see SceneBudget.typed), by its words.
  unsaid?: string[];
}
interface Split extends BudgetLine { i: number; sentences: string[] }
interface Tally { keep: Map<number, number>; counted: number; budget: number }
export class SceneBudget {
  // The place at a glance, within its budget; or, after something done where the company stands, nothing of it told
  // again, all of it held (see Leaf.glanced).
  static glanced(budget: ReturnType<typeof SceneBudget.typed>, stayed: boolean): NonNullable<Leaf['glanced']> {
    return stayed ? SceneBudget.held({ situation: budget.told.map(t => t.text), presence: [], held: budget.held })
      : { situation: budget.told.filter(t => t.kind !== 'life').map(t => t.text),
        presence: budget.told.filter(t => t.kind === 'life').map(t => t.text), held: budget.held,
        ...budget.unsaid ? { unsaid: budget.unsaid } : {} };
  }
  static held(g: NonNullable<Leaf['glanced']>): NonNullable<Leaf['glanced']> {
    return { situation: [], presence: [], held: [...g.situation, ...g.presence, ...g.held], stayed: true };
  }
  // The default budget (the owner, 12 November: a test that fails when scenes average more than three sentences).
  static readonly sentences = 3;
  static compose(lines: BudgetLine[], budget = SceneBudget.sentences): Budgeted {
    const split: Split[] = lines.map((l, i) => ({ ...l, i, sentences: Sentences.split(l.text) }));
    // Line index to how many of its sentences are told, from its start.
    const tally: Tally = { keep: new Map<number, number>(), counted: 0, budget };
    let always = 0;
    for (const l of split.filter(x => SceneBudget.always(x))) {
      tally.keep.set(l.i, l.sentences.length); always += l.sentences.length;
    }
    const lead = split.find(l => l.kind === 'lead') ?? split.find(l => l.kind === 'standing');
    SceneBudget.take(tally, lead);
    SceneBudget.take(tally, split.find(l => l.kind === 'life'));
    // Then the place's own words in its order: the rest of the lead, then each further paragraph's first sentence.
    SceneBudget.take(tally, lead, budget);
    for (const l of split.filter(x => x.kind === 'standing' && x !== lead)) { SceneBudget.take(tally, l); }
    const told: (Budgeted['told'][number] & { group?: number })[] = [], held: { text: string; group?: number }[] = [];
    for (const l of split) {
      const n = tally.keep.get(l.i) ?? 0, all = l.sentences.length;
      const group = l.group === undefined ? {} : { group: l.group };
      if (n > 0) { SceneBudget.join(told, { text: SpeechTurns.part(l.text, 0, n), kind: l.kind, ...group }); }
      if (n < all) { SceneBudget.join(held, { text: SpeechTurns.part(l.text, n, all), ...group }); }
    }
    return { told: told.map(({ text, kind }) => ({ text, kind })), held: held.map(h => h.text), counted: tally.counted,
      always };
  }
  // What is told regardless: a clue, what changed, and somebody heard in the dark. An aim met on a stair in the dark
  // had taken the page's sentences, and she who stood there was told nowhere; the next page then led back to "whoever
  // you heard" (OR-14228).
  private static always(l: BudgetLine): boolean { return l.kind === 'changed' || l.kind === 'bearing' || !!l.heard; }
  // A line joined to the one before it where both are of one paragraph, else a paragraph of its own.
  private static join<T extends { text: string; group?: number }>(list: T[], item: T) {
    const prior = list.at(-1);
    if (prior && item.group !== undefined && prior.group === item.group) { prior.text = `${prior.text} ${item.text}`; }
    else { list.push(item); }
  }
  // Up to n more of a line's sentences told, as far as the budget allows.
  private static take(tally: Tally, l: Split | undefined, n = 1) {
    if (!l || tally.counted >= tally.budget) { return; }
    const had = tally.keep.get(l.i) ?? 0, more = Math.min(n, l.sentences.length - had, tally.budget - tally.counted);
    if (more > 0) { tally.keep.set(l.i, had + more); tally.counted += more; }
  }
  // The narrator's telling, typed by what each observation is (never by its words), one observation at a time though
  // several run on as a paragraph: one that is a sign, a revelation, a reading or hearsay, or that teaches something
  // and is not the place's own standing look (a fixture, a feature, its weather or ambience: a town's history, which
  // a deliberate look keeps), or that a question rests on (asked: AskedAbout), bears on what the company may come to
  // know and is told whole; what was seen on coming
  // here and is gone already is told as what changed; who and what is about is the place's life. arrival: the
  // sentences what came of coming here has told already, which the place's own telling gives way to (never below its
  // first sentence).
  static readonly bearing: ReadonlySet<string> = new Set(['sign', 'revelation', 'reading', 'hearsay']);
  static readonly standing: ReadonlySet<string> = new Set(['fixture', 'feature', 'weather', 'ambience']);
  static bears(f: { teaches?: string; aspect?: string; asked?: true }): boolean {
    return !!f.asked || SceneBudget.bearing.has(f.aspect ?? '') || (!!f.teaches && !SceneBudget.standing.has(f.aspect ?? ''));
  }
  // arrival: what came of coming here (what was said and done there, a line each), which is the moment's news and comes
  // before the place's further words: its first line always, the rest as the three allow; what it leaves is held
  // with the place's own (the camp at Millholm had told eight sentences: the place's three and then five of the
  // brother's greeting and the dog's).
  static readonly heldable: ReadonlySet<string> = new Set(['telling', 'event', 'speech']);
  static typed(paragraphs: { parts: Part[] }[],
    presence: readonly (string | Pick<BudgetLine, 'text' | 'heard'>)[], gone: string[],
    arrival: { text: string; kind: string; passed?: true }[] = []): Budgeted {
    const lines: BudgetLine[] = [...paragraphs.flatMap((p, group) => p.parts.map((part, j): BudgetLine => ({
      text: part.text, group, kind: part.over ? 'over' : SceneBudget.bears(part) ? 'bearing'
        : group === 0 && j === 0 ? 'lead' : 'standing' }))),
    ...gone.map((text): BudgetLine => ({ text, kind: 'changed' })),
    ...presence.map((l): BudgetLine => ({ ...typeof l === 'string' ? { text: l } : l, kind: 'life' }))];
    // What is told regardless (a clue, what changed) counts against the three; the place's own first sentence is told
    // whatever (the bell gone from its frame, four sentences, had made the landing seven).
    const always = lines.filter(l => SceneBudget.always(l))
      .reduce((n, l) => n + SceneBudget.count(l.text), 0);
    const lead = lines.some(l => l.kind === 'lead') ? 1 : 0, told = SceneBudget.arrived(arrival, SceneBudget.sentences - lead - always);
    const spent = arrival.filter(l => !told.unsaid.includes(l.text)).reduce((n, l) => n + SceneBudget.count(l.text), 0);
    const budget = SceneBudget.compose(lines, Math.max(lead, SceneBudget.sentences - spent - always));
    return { ...budget, held: [...budget.held, ...told.unsaid], ...told.unsaid.length ? { unsaid: told.unsaid } : {} };
  }
  // What came of coming here, as the glance may hold it: one who joins or leaves the company on the way is told by the
  // world's words that say so, never held for a look (careful-reader-v3-4, P105: Wenna's parting at the mill had been
  // held behind the store come to, and she was gone from the company without a word; OR-10154).
  // Nor what the engine tells of what the act did (a line carrying a consequence: ToldConsequences, never an update of
  // the log's): the last ration eaten on coming into the Delvers' hall had been held behind the hound's warning, and
  // the rations went from one to none with no word (impatient-presser-v3-3, P115; OR-10302).
  // Nor a question someone puts there and then, which the company's answers are offered under (RuleWords.parted); nor
  // the words of what stops it there, to be answered first (a warning's: the king's rising in his barrow had been held
  // behind the two sentences of what his level was for).
  static arriving(event: Pick<CampaignEvent, 'consequences'>, lines: readonly ExchangeLine[], noted?: readonly Note[]):
    { text: string; kind: string; update?: true; passed?: true }[] {
    const kept = (event.consequences ?? []).some(o => o.kind === 'joined' || o.kind === 'parted');
    const all = this.first(lines, noted), offers = this.offers(noted) ? all.find(l => this.rank(l) === 1) : undefined;
    return all.filter(l => l.kind !== 'roll' && l.kind !== 'fight')
      .map(l => l === offers || l.asks || l.halts || kept && l.source?.startsWith('rule:') || (!l.update && !!l.consequences?.length)
        ? { ...l, kind: 'change' } : l);
  }
  // First, since the first is told whatever, what somebody there says that gives the company something to take up
  // (noted: an aim it is offered): "'Here,' says Payn Sallow from a niche. 'My leg is broken'" had been
  // held behind the ground scuffed on the way on, and the page asked him along, of whom it had told nothing (OR-12441).
  // After the act's own words, which say what was done (the climb out past Kell), and never held behind them: slipping
  // past a great snake had been told, and "My leg is broken" not, his aim in the book untold (impatient-presser-v3-9,
  // P32 and P70; OR-13056).
  private static first(lines: readonly ExchangeLine[], noted?: readonly Note[]): readonly ExchangeLine[] {
    if (!this.offers(noted)) { return lines; }
    return lines.toSorted((a, b) => this.rank(a) - this.rank(b));
  }
  private static offers(noted?: readonly Note[]): boolean { return !!noted?.some(n => n.kind === 'offered'); }
  private static rank(l: ExchangeLine): number {
    return l.source?.startsWith('act:') ? 0 : l.kind === 'speech' && l.source?.startsWith('rule:') ? 1 : 2;
  }
  // How many sentences what came of coming here has told, for the glance's own lines to give way to
  // (GlanceLines.within).
  static came(arrival: { text: string; update?: true }[], gone: readonly string[], unsaid: string[] = []): number {
    const held = new Set(unsaid), told = arrival.filter(l => !l.update && !held.has(l.text)).map(l => l.text);
    return [...told, ...gone].reduce((n, t) => n + SceneBudget.count(t), 0);
  }
  // Which lines of what came of coming here the glance tells: the first of the place's own (what was learned on the way
  // stands before it, OR-13500), any that is not the telling of it (a change, a revelation, a turn of a fight), and the
  // rest while room is left.
  private static arrived(lines: { text: string; kind: string; passed?: true }[], room: number): { unsaid: string[] } {
    let used = 0; const first = lines.findIndex(l => !l.passed);
    const unsaid: string[] = [];
    lines.forEach((l, i) => {
      const n = SceneBudget.count(l.text);
      if (i !== first && SceneBudget.heldable.has(l.kind) && used + n > room) { unsaid.push(l.text); return; }
      used += n;
    });
    return { unsaid };
  }
  // Sentences in a text, as the scene budget's spec counts them (test/scene-sentence-budget).
  static count(text: string): number { return Sentences.split(text).length; }
}
