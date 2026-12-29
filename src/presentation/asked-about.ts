import type { Objective, Operator, Predicate } from 'kyr-lang';
import { ActIndex } from './act-index';
import { GroundRules } from './ground-rules';
import { SceneBudget } from './scene-budget';

// What the questions people can be asked rest on (a topic's `when knows(actor, boots)`). A line of a place that teaches
// one of these is never held behind the place's others: "Ask whose boots stand at the stair · seen for yourself" had
// stood on a page where no boots were told of (careful-reader-v3-8, #105: OR-10877). Read from the topics' own
// conditions, as a row's ground is. So with a line an aim comes of (an objective's `when knows(party, crypt)`): the aim
// is named from then on, and the words it came of had been left for a look (OR-13500).
// over: told over by something else on the same page, so held for a look (a trap's sign: MadeOut).
export type Part = { text: string; teaches?: string; aspect?: string; asked?: true; over?: true };
export class AskedAbout {
  static marked<P extends { parts: Part[] }>(
    of: { module: { actions: readonly Operator[]; objectives?: readonly Objective[] } }, paragraphs: P[]): P[] {
    if (!paragraphs.some(p => p.parts.some(x => x.teaches))) { return paragraphs; }
    const facts = this.ready(of.module), aims = this.aims(of.module.objectives);
    return paragraphs.map(p => ({ ...p, parts: p.parts.map(x => x.teaches
      && (facts.has(x.teaches) || aims.has(x.teaches)) ? { ...x, asked: true as const } : x) }));
  }
  // Whether a line of a place is told whatever the room (SceneBudget.bears), what rests on it counted.
  static bears(of: Parameters<typeof AskedAbout.marked>[0], line: { teaches?: string; aspect?: string }): boolean {
    const [marked] = this.marked(of, [{ parts: [{ text: '', ...line.teaches ? { teaches: line.teaches } : {},
      ...line.aspect ? { aspect: line.aspect } : {} }] }]);
    return marked!.parts.some(p => SceneBudget.bears(p));
  }
  // Every question of the world read once for its list of acts, in the idle slot where there is one
  // (AttentionReads.ready): a life's first way into a town had read 2,460 of them at the press.
  static ready(module: { actions: readonly Operator[] }): ReadonlySet<string> {
    return ActIndex.of(module.actions).asked(topic => this.facts(topic));
  }
  // What the aims of the world come of being known, read once for its list of them.
  private static readonly risen = new WeakMap<object, { length: number; facts: ReadonlySet<string> }>();
  private static aims(objectives: readonly Objective[] = []): ReadonlySet<string> {
    const had = this.risen.get(objectives); if (had?.length === objectives.length) { return had.facts; }
    const facts = new Set(objectives.flatMap(o => this.known(o.when)));
    this.risen.set(objectives, { length: objectives.length, facts });
    return facts;
  }
  private static known(p: Predicate): string[] {
    if (p.kind === 'and' || p.kind === 'or') { return [...this.known(p.left), ...this.known(p.right)]; }
    return p.kind === 'call' && p.name === 'knows' && p.args[1] ? [p.args[1]] : [];
  }
  static facts(topic: Operator): string[] {
    return GroundRules.grounds(topic.requires).flatMap(g => g.kind === 'knows' ? [g.on] : []);
  }
}
