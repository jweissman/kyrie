import type { Operator } from 'kyr-lang';
import type { CampaignView } from '../campaign-view';
import { GroundRules } from './ground-rules';

// What the questions people can be asked rest on (a topic's `when knows(actor, boots)`). A line of a place that teaches
// one of these is never held behind the place's others: "Ask whose boots stand at the stair · seen for yourself" had
// stood on a page where no boots were told of (careful-reader-v3-8, #105: OR-10877). Read from the topics' own
// conditions, as a row's ground is.
type Part = { text: string; teaches?: string; aspect?: string; asked?: true };
export class AskedAbout {
  private static readonly kept = new WeakMap<readonly Operator[], { n: number; facts: ReadonlySet<string> }>();
  static marked<P extends { parts: Part[] }>(campaign: CampaignView, paragraphs: P[]): P[] {
    if (!paragraphs.some(p => p.parts.some(x => x.teaches))) { return paragraphs; }
    const facts = this.facts(campaign.module.actions);
    return paragraphs.map(p => ({ ...p, parts: p.parts.map(x => x.teaches && facts.has(x.teaches)
      ? { ...x, asked: true as const } : x) }));
  }
  private static facts(actions: readonly Operator[]): ReadonlySet<string> {
    const kept = this.kept.get(actions);
    if (kept?.n === actions.length) { return kept.facts; }
    const facts = new Set(actions.filter(a => a.topic).flatMap(a => GroundRules.grounds(a.requires))
      .flatMap(g => g.kind === 'knows' ? [g.on] : []));
    this.kept.set(actions, { n: actions.length, facts });
    return facts;
  }
}
