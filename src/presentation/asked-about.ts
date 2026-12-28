import type { Operator } from 'kyr-lang';
import { ActIndex } from './act-index';
import { GroundRules } from './ground-rules';

// What the questions people can be asked rest on (a topic's `when knows(actor, boots)`). A line of a place that teaches
// one of these is never held behind the place's others: "Ask whose boots stand at the stair · seen for yourself" had
// stood on a page where no boots were told of (careful-reader-v3-8, #105: OR-10877). Read from the topics' own
// conditions, as a row's ground is.
// over: told over by something else on the same page, so held for a look (a trap's sign: MadeOut).
export type Part = { text: string; teaches?: string; aspect?: string; asked?: true; over?: true };
export class AskedAbout {
  static marked<P extends { parts: Part[] }>(of: { module: { actions: readonly Operator[] } }, paragraphs: P[]): P[] {
    if (!paragraphs.some(p => p.parts.some(x => x.teaches))) { return paragraphs; }
    const facts = this.ready(of.module);
    return paragraphs.map(p => ({ ...p, parts: p.parts.map(x => x.teaches && facts.has(x.teaches)
      ? { ...x, asked: true as const } : x) }));
  }
  // Every question of the world read once for its list of acts, in the idle slot where there is one
  // (AttentionReads.ready): a life's first way into a town had read 2,460 of them at the press.
  static ready(module: { actions: readonly Operator[] }): ReadonlySet<string> {
    return ActIndex.of(module.actions).asked(topic => this.facts(topic));
  }
  static facts(topic: Operator): string[] {
    return GroundRules.grounds(topic.requires).flatMap(g => g.kind === 'knows' ? [g.on] : []);
  }
}
