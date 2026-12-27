import type { Operator } from 'kyr-lang';
import type { CampaignView } from '../campaign-view';
import { ActIndex } from './act-index';
import { GroundRules } from './ground-rules';
import { TalkWeight } from './talk-weight';

// What the questions people can be asked rest on (a topic's `when knows(actor, boots)`). A line of a place that teaches
// one of these is never held behind the place's others: "Ask whose boots stand at the stair · seen for yourself" had
// stood on a page where no boots were told of (careful-reader-v3-8, #105: OR-10877). Read from the topics' own
// conditions, as a row's ground is.
type Part = { text: string; teaches?: string; aspect?: string; asked?: true };
export class AskedAbout {
  static marked<P extends { parts: Part[] }>(of: { module: { actions: readonly Operator[] } }, paragraphs: P[]): P[] {
    if (!paragraphs.some(p => p.parts.some(x => x.teaches))) { return paragraphs; }
    const facts = ActIndex.of(of.module.actions).asked(topic => this.facts(topic));
    return paragraphs.map(p => ({ ...p, parts: p.parts.map(x => x.teaches && facts.has(x.teaches)
      ? { ...x, asked: true as const } : x) }));
  }
  // The questions raised by what the company learned as it came where it stands (CompanyRecall.met), each by its row
  // and by whom it is put to: open to it now, resting on what it was told there, and by its asking giving it an aim.
  // "Colin Brook's party is not up", said Alarion, and of eight led lives none was shown a row to ask after him
  // (OR-12177).
  static raised(campaign: CampaignView, learned: readonly string[]): string[] {
    const on = new Set(!learned.length ? [] : campaign.module.actions.filter(a => a.speaker
      && this.facts(a).some(f => learned.includes(f))).map(a => a.id));
    return on.size ? TalkWeight.aiming(campaign).filter(r => on.has(r.action.schema ?? ''))
      .flatMap(r => [r.choice.id, r.action.speaker!]) : [];
  }
  private static facts(topic: Operator): string[] {
    return GroundRules.grounds(topic.requires).flatMap(g => g.kind === 'knows' ? [g.on] : []);
  }
}
