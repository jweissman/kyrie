import type { CampaignView } from '../campaign-view'; import type { CampaignEvent } from '../record';
import type { Told } from './narrator';
import { FictionalTime } from '../time';
import { FeedbackSights } from './feedback-sights';
import type { SightPart } from './line-moments';
import { CompanySenses } from './company-senses';
import { CompanyRecall } from './company-recall';
import { GlanceLines } from './glance-lines';
import { RuleWords } from '../narrative/rule-words';

// What is read in a thing changed is told after how the thing is now: a receipt read had told "A wheel; no wing."
// before the receipt it reads, "He was hit…" before the body under the cloth (cold play 6, CL-55). A reading is an
// observation of that aspect, perceived by the act.
interface Seen { text: string; kind: 'change'; sight?: SightPart; source?: string }
export class Readings {
  // The texts of what the act read, as perceived.
  static of(campaign: CampaignView, event: CampaignEvent): Set<string> {
    return new Set(this.aspected(campaign, event, 'reading'));
  }
  private static aspected(campaign: CampaignView, event: CampaignEvent, aspect: 'reading' | 'hearsay'): string[] {
    const defs = CompanySenses.observations(campaign);
    return (event.perceptions ?? []).filter(p => p.kind === 'observation'
      && defs.get(p.id.split('@')[0]!)?.aspect === aspect).map(p => FictionalTime.prose(p.text));
  }
  // What was seen where the company stayed, what was read in a thing changed last; and the act's result, unless it is
  // only what was read (told there). news: what somebody here told the company unasked, for the last of all: a talk is
  // over with an act, and what they had kept for the end of it follows what the act came to (TalkOver, OR-13285).
  // here: where the company stands.
  static last<R extends { text: string }>(campaign: CampaignView, told: Told, { changing, here }: { changing: boolean;
    here: string }, result: R[]): { seen: Seen[]; news: Seen[]; result: R[] } {
    const all: Seen[] = told.moved ? [] : this.again(campaign, told, here, this.sourced(told,
      FeedbackSights.lines(told.feedback)));
    const heard = new Set(this.aspected(campaign, told.event, 'hearsay')), [news, seen] = [true, false]
      .map(h => all.filter(l => heard.has(FictionalTime.prose(l.text)) === h)) as [Seen[], Seen[]];
    const read = changing ? this.of(campaign, told.event) : new Set<string>();
    if (!read.size) { return { seen, news, result }; }
    const later = seen.filter(l => read.has(FictionalTime.prose(l.text)));
    return { news, seen: [...seen.filter(l => !later.includes(l)), ...later],
      result: result.filter(l => !later.some(x => x.text === l.text)) };
  }
  // Each line seen with what it was made from, the perception it tells (observation:<id>, or rule:<id>), as the
  // relevance policy names its witnesses (ConsequencePolicy; ToldContract, OR-10066): known as it is made, by the
  // perception whose words it is, as again knows it.
  private static sourced<S extends { text: string }>(told: Told, seen: S[]): (S & { source?: string })[] {
    const perceived = (told.event.perceptions ?? []).map(p => ({ ...p, text: FictionalTime.prose(p.text) }));
    const said = RuleWords.sources(perceived);
    return seen.map(l => { const source = said.get(l.text);
      return source ? { ...l, source } : l; });
  }
  // The place seen again where the company stayed (a light lit where one had gone out) is recalled by its first
  // sentence, as a place come back to is (Narrator.recalled), and only what of it was not told before is told with it:
  // Wenna's torch lit in the bone hall told the hall, its casket and riddle, the spent switch, the scratched stone and
  // the frieze again, every word told before, under the fight the light fell into (OR-8570). Its own scene among what
  // was seen, told before, says it is seen again; a thing changed seen anew (a door shut, opened again) is told.
  private static again<S extends { text: string }>(campaign: CampaignView, told: Told, here: string, seen: S[]): S[] {
    const recall = CompanyRecall.of(campaign), defs = CompanySenses.observations(campaign);
    const said = new Map((told.event.perceptions ?? []).map(p => [FictionalTime.prose(p.text), p]));
    const before = seen.map(l => !!said.get(l.text) && recall.told(said.get(l.text)!.text));
    const scene = seen.findIndex((l, i) => {
      const def = defs.get(said.get(l.text)?.id.split('@')[0] ?? '');
      return !!def && def.place === here && (def.aspect ?? 'fixture') === 'fixture' && before[i];
    });
    if (scene < 0) { return seen; }
    return seen.flatMap((l, i) => i === scene ? [{ ...l, text: GlanceLines.recalled(l.text, 1) }]
      : before[i] ? [] : [l]);
  }
  // Where an act reveals something (an inciting event: the captain's threat through the grate), what else it made
  // seen (the pit by firelight, a way's shut words, Wenna's nail) is held for a look, so that the turn keeps to its
  // budget and the revelation is read whole, at 390 as at 1280: the oubliette's flint had told five paragraphs, and
  // the frame faded the threat out under the rows.
  // Only in a contested opening (held), whose page is its drama: elsewhere what the act made seen is told with it.
  // And each line revealed marked as a revelation.
  static revealing<L extends { text: string; kind: string }>(lines: L[], revealed: ReadonlySet<string>,
    plain: (text: string) => string, held = false): (L | L & { kind: 'revelation' })[] {
    return lines.map(l => revealed.has(plain(l.text)) ? { ...l, kind: 'revelation' as const } : l)
      .filter(l => !held || l.kind !== 'change' || !revealed.size);
  }
}
