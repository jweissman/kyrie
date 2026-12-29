import { FictionalTime } from '../time';
import type { Names } from './known-names';
import { LineMoments, type Typed } from './line-moments';
import { Sentences } from './sentences';
import type { CampaignView } from '../campaign-view'; import type { CampaignEvent } from '../record';
import { EntityIndex, ObservationText, type Operator, Delta } from 'kyr-lang';
import type { ActionFeedback } from './action-feedback';
import type { ExchangeLine } from './narrator';
import { Voice } from '../narrative/voice';
import { RuleWords } from '../narrative/rule-words';
import type { Voiced } from '../narrative/telling';
import { SpeechTurns } from './speech-turns';
import { Typography } from './typography';
import { Words } from './words';

// What a talk's opening told: before the company's word, and the question put after its answer (Spoken.greeted).
export interface Greeted { before: ExchangeLine[]; asks: ExchangeLine[] }
// What someone told the company, as they told it: "'Brother Anselm's hand,' says Kendra." The page tells an answer
// so, and the Story keeps it so, not as "Kendra tells you what they have heard about the opened graves" (the cold
// evaluation).
export class Spoken {
  // What the company said, as said (OR-149, the owner's playtest: a conversation is talking to someone, not operating
  // records): a topic's words as the company says them, "You ask Owain how many head came down.", not the row's label.
  static said(operator: Operator | undefined, label: string): string {
    return operator?.topic ? Words.spoken(label) : operator?.schema === 'take_leave' ? Words.echo(label) : label;
  }
  // What a conversation tells it learned: what the one spoken with told, not what the place taught as it was asked
  // (four facts of the green's notices and boats had come under Owain's answer); the rest is in the Book as ever.
  // Known by the facts its topic teaches (ActionFeedback.learned), never by their names matched against the words
  // (OR-5201). A talk tells no lead somewhere to set out for: the words of one never began with a fact's name, so none
  // had been told, the same on all 132 talks of the golden walk, cold play 6, four page-lead lives and the repetition
  // census's walk.
  static kept(_campaign: CampaignView, operator: Operator | undefined, told: { feedback: ActionFeedback }):
    ActionFeedback {
    const feedback = told.feedback;
    if (!operator || !Spoken.talking(operator)) { return feedback; }
    const taught = new Set(operator.success.flatMap(c => c.kind === 'assert' && c.call.name === 'knows'
      ? [c.call.args.at(-1)!] : []));
    // Keep each discovery paired with its id. An authored response may begin with the same
    // words as a discovery and still have more to say (OR-9547).
    const learned = feedback.learned?.filter(id => taught.has(id));
    const discoveries = feedback.discoveries.filter((_, i) => taught.has(feedback.learned?.[i] ?? ''));
    const kept = { ...feedback, discoveries, learned, leads: [] };
    if (!feedback.fromFacts) { return kept; }
    const { ids, warning } = feedback.fromFacts;
    const words = discoveries.filter((_, i) => ids.includes(learned![i]!));
    if (warning) { words.push(warning); }
    return { ...kept, fromFacts: { ids: ids.filter(id => taught.has(id)), warning },
      result: FictionalTime.prose(words.join(' ')) };
  }
  // A word said to someone that may not come off is told by its roll, then by what they say back (OR-850): the roll
  // had come after their answer, and after the next question they put.
  // Each as it was made, with the roll it was (FeedbackLine).
  static rolled(speaker: string | undefined, fight: boolean, feedback: ActionFeedback): ({ text: string; kind: 'roll' }
    & Typed)[] {
    return (speaker && !fight ? feedback.immediate.filter(l => l.rolled) : [])
      .map(l => ({ text: l.text, kind: 'roll' as const, ...LineMoments.carried(l) }));
  }
  // A conversation's act: a topic, or turning to someone to talk.
  static talking(operator: Operator | undefined): boolean { return !!operator?.topic || operator?.schema === 'talk_to'; }
  // And anything said in one: news asked for (ask), a word that may not come off (Speaker), as well as a topic. News
  // asked of Samwise had the shrine's painted wall told under her answer.
  static within(operator: Operator | undefined): boolean {
    return this.talking(operator) || operator?.schema === 'ask' || !!operator?.speaker;
  }
  // A topic or a person's authored greeting gives the owner of a passage of Kyr prose. Its direct
  // quotations belong to that person. A passage consisting entirely of stage directions stays narration.
  // A voice table, on the other hand, can give a spoken line without any quotation marks at all.
  private static delivery(campaign: CampaignView, actor: string | undefined, text: string, form?: Voiced['delivery']) {
    if (!actor || !form || (form === 'prose' && !SpeechTurns.spans(Typography.curl(text)).some(s => s.quoted))) {
      return { kind: 'telling' as const };
    }
    const name = EntityIndex.of(campaign.module.entities).byId.get(actor)?.name ?? actor;
    return { kind: 'speech' as const, by: name.split(', ')[0]! };
  }
  static voiced(campaign: CampaignView, v: Voiced) {
    return v.delivery ? { text: v.text, ...this.delivery(campaign, v.actor, v.text, v.delivery) } : RuleWords.voiced(v);
  }
  // What a journey's legs before its last brought (Travel.way): what they taught as a revelation is, never held.
  static passed(way: ActionFeedback['way'] = []): ExchangeLine[] {
    return way.map(({ kept, taught, ...l }) => ({ ...l, ...taught ? { source: taught, passed: true as const } : {},
      kind: taught ? 'revelation' : kept ? 'change' : 'event' }));
  }
  // Only the response belongs to a topic's speaker. A greeting, an interruption or a bystander's
  // words in the same exchange keep their own speaker. A repeated answer may be a narrated reminder.
  static reply(campaign: CampaignView, action: Operator | undefined, event: CampaignEvent, text: string) {
    const again = event.voiced?.find(v => v.kind === 'answer-again');
    if (again) { return this.delivery(campaign, again.actor, text, again.delivery); }
    return this.delivery(campaign, event.speaker, text, action?.topic && event.response ? 'prose' : undefined);
  }
  // What a talk's opening told, where a word was said in it at the same press (CampaignEvent.greeted, OR-10820): what
  // came before the company's word (what they did as it came up, their greeting), and the question they put, which is
  // told after they have answered it. The talk had shown a question's answers with the question itself untold. Where
  // someone warns the company off as it opens, the warning is told and no greeting before it.
  static greeted(campaign: CampaignView, event: CampaignEvent): { greeted?: Greeted } {
    const { greeted } = event;
    if (!greeted) { return {}; }
    const [asks, events] = RuleWords.parted(campaign.module, RuleWords.said(greeted));
    if (Delta.facts(campaign.changed(event), 'warned').length) { return { greeted: { before: [], asks } }; }
    const voiced = (greeted.voiced ?? []).filter(v => !Voice.apart(v.kind)).map(v => this.voiced(campaign, v));
    return { greeted: { before: [...events, ...voiced].map(l => ({ ...l, before: true as const })), asks } };
  }
  static speech(text: string, speaker: string): string {
    const said = text.trim(), [first, ...rest] = Sentences.split(said);
    const lead = first!.replace(/\.$/, ',');
    return rest.length ? `‘${lead}’ says ${speaker}. ‘${rest.join(' ')}’` : `‘${lead}’ says ${speaker}.`;
  }
  // What came of a command, as the Story keeps it: what a question asked of someone taught the company, in their
  // words, by what it came to know; or, for anything else, what came of it.
  static told(campaign: CampaignView, event: CampaignEvent, names: Names): string[] {
    const answers = this.answer(campaign, event, names);
    return answers.length ? answers : event.response ? [event.response] : [];
  }
  private static answer(campaign: CampaignView, event: CampaignEvent, names: Names): string[] {
    const action = campaign.operator(event.action), informant = action?.schema === 'ask' ? action.bindings?.informant : '';
    if (!informant || event.result !== 'success') { return []; }
    const speaker = (names.get(informant) ?? informant).split(', ')[0]!;
    return Delta.facts(campaign.changed(event), 'knows').map(a => a.length === 2 ? a[1] : undefined)
      .map(fact => fact && campaign.module.entities.find(e => e.id === fact)?.name)
      .filter((text): text is string => !!text)
      .map(text => this.speech(ObservationText.render(text, campaign.world), speaker));
  }
}
