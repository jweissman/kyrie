import type { CampaignView } from '../campaign-view';
import type { CampaignEvent } from '../record';
import { FictionalTime } from '../time';
import type { Voiced } from './telling';
import { LineIndex, EntityIndex, type Module, type WorldRule } from 'kyr-lang';

// source: what the line was made from, a rule's words (rule:<id>) or an observation's (observation:<id>), as the
// relevance policy names its witnesses (ConsequencePolicy), so that a change it covers is known told by what was drawn
// (OR-10066), never by its words.
type Line = { text: string; kind: 'event' | 'change' | 'telling'; update?: true; halts?: true; source?: string; utterance?: string };

type Taught = Record<'teaching' | 'noting' | 'halting' | 'calling', Set<string>>;

// A put question is a whole utterance, including the attribution that follows it.
// asks: a question they put, which the company's answers are offered under: said whole, never owed (SpeechOwed).
type QuestionLine = Omit<Line, 'kind'> & { kind: 'speech'; by: string; asks?: true };

// What the world's rules say where the company hears them, against the record of what has been told: a rule's words
// told are kept (CampaignEvent.voiced, kind rule), and the same words of the same rule are not told again within a few
// days of the last time, but held back as heard already (CampaignEvent.unsaid). The bell on the east point had been
// told every first light, nine times in eight walks (the boredom census, BO-09). A rule with lines of its own for
// each time after the first (`again`, `then`) says them as its author wrote them, and is not held back; nor are words
// that broke off what the company was doing, which are what it is told of why.
export class RuleWords {
  static readonly rested = 3 * 24 * 60 / FictionalTime.minutesPerTick;
  static tell(campaign: CampaignView, event: CampaignEvent): { told: Voiced[]; unsaid: string[] } {
    const rules = LineIndex.of(campaign.module.rules);
    const heard = (event.perceptions ?? []).filter(p => p.kind === 'event'
      && rules.picked([p.id.split('@')[0]!]).some(r => r.say && !r.again));
    if (!heard.length) { return { told: [], unsaid: [] }; }
    const told: Voiced[] = [], unsaid: string[] = [];
    for (const p of heard) {
      const id = `rule.${p.id}`;
      const last = campaign.history.findLast(e => e !== event && e.elapsed < event.elapsed
        && (e.voiced ?? []).some(v => v.kind === 'rule' && v.id === id && v.text === p.text));
      if (last && !event.cut && event.elapsed - last.elapsed < this.rested) { unsaid.push(p.id); }
      else { told.push({ id, kind: 'rule', text: p.text }); }
    }
    return { told, unsaid };
  }
  // The rules whose words teach something (an event that teaches: a wonder met), by id.
  static teaching(campaign: CampaignView): Set<string> { return this.taught(campaign.module).teaching; }
  // Of them, those whose words are the very note they teach and which write nothing (a level's way through known:
  // DeepKnown, "You know this floor now…"), by id: said, they are a note taken, the log's and the Book's and never the
  // flow's (ScreenEconomy). Known by the rule's declaration (its words are the fact's own, and it writes nothing),
  // never by its words read (OR-5203).
  static noting(module: Module): Set<string> { return this.taught(module).noting; }
  private static taught(module: Module): Taught {
    const kept = this.teachers.get(module);
    if (kept) { return kept; }
    // halting: those that stop the company where it stands, to be answered before anything else (a band's or a keeper's
    // warning).
    // calling: those that call the company over to somebody, whose own rule then says what they have to say
    // (bonds.kyr's brings_up).
    // A question someone puts may teach something in its words (PutQuestions): it is said, their speech, and no wonder.
    const every = module.rules ?? [], rules = every.filter(r => r.teaches && r.say && !this.question(module, r.id));
    const facts = EntityIndex.of(module.entities).byId;
    const made = { teaching: new Set(rules.map(r => r.id)),
      noting: new Set(rules.filter(r => !r.effects.length && facts.get(r.teaches!)?.name === r.say).map(r => r.id)),
      halting: this.asserting(every, 'halts'), calling: new Set([
        ...this.asserting(every, 'bringingUp'), ...this.asserting(every, 'remindingOf')]) };
    this.teachers.set(module, made);
    return made;
  }
  private static asserting(rules: readonly WorldRule[], relation: string): Set<string> {
    return new Set(rules.filter(r => r.effects.some(c => c.kind === 'assert' && c.call.name === relation)).map(r => r.id));
  }
  private static readonly teachers = new WeakMap<object, Taught>();
  // The rules whose words come with what the company has changing (its coin, its rations: quantity), by id: what came
  // to the purse is said with it, never held back for room (OR-696, cold play 3: six coin picked up where rats warned,
  // the purse 6 → 12 with no line).
  static paying(campaign: CampaignView): Set<string> {
    const module = campaign.module, kept = this.paid.get(module);
    if (kept) { return kept; }
    const made = new Set((module.rules ?? []).filter(r => r.say && r.effects.some(c => c.call.name === 'quantity'))
      .map(r => r.id));
    this.paid.set(module, made);
    return made;
  }
  private static readonly paid = new WeakMap<object, Set<string>>();
  // The world's words a command is told in: not those held back as heard lately.
  static said(event: Pick<CampaignEvent, 'perceptions' | 'unsaid'>): NonNullable<CampaignEvent['perceptions']> {
    const unsaid = new Set(event.unsaid ?? []);
    return (event.perceptions ?? []).filter(p => p.kind === 'event' && !unsaid.has(p.id));
  }
  // A question put by someone (packages/kyr-lang/src/put-questions.ts) is the line of a rule `<question>_put`, said by
  // the question's speaker: told after their greeting, and in place of the tables'.
  // Who put a question among what was perceived, by the rule that put it: each instance and the one who said it.
  static askers(module: Module, perceived: readonly { id: string; text: string }[] = []): Map<string, string> {
    const out = new Map<string, string>();
    for (const p of perceived) {
      const q = this.question(module, p.id.split('@')[0]!);
      if (q) { out.set(p.id, q); }
    }
    return out;
  }
  // Whoever spoke in the world's words a command is told in: the lines `said by` them.
  static speakers(event: Pick<CampaignEvent, 'perceptions' | 'unsaid'>): Set<string> {
    return new Set(this.said(event).flatMap(p => p.lines ?? []).flatMap(l => l.by ? [l.by] : []));
  }
  // Who puts the question a rule puts, by its id; none of any other rule.
  private static question(module: Module, id: string): string | undefined {
    const rule = id.endsWith('_put') ? LineIndex.of(module.rules).get(id) : undefined;
    const q = rule && module.actions.find(a => a.id === id.slice(0, -'_put'.length));
    return q?.topic && q.speaker && q.speaker === rule!.place ? q.speaker : undefined;
  }
  // The question someone has put to the company that it has not answered, by the company's own record: the last they
  // put, unless something said since answers it (Operator.answers; PutQuestions). As they last asked it, its last
  // sentence that asks, without what led up to it ("What brings you up to the old woods?"). They ask it again when the
  // company turns to them again, and remark on it unanswered (OR-10821). passed: not once they have gone on to answer
  // the company since (Tan told her news, and then "Keep it to yourself, then", of her own question: OR-12072).
  static asked(campaign: CampaignView, person: string, passed = false): string | undefined {
    const answered = new Set<string>();
    for (const e of [...campaign.history].reverse()) {
      const by = this.askers(campaign.module, e.perceptions);
      const put = e.perceptions?.find(p => by.get(p.id) === person);
      if (put) { return answered.has(put.id.split('@')[0]!) ? undefined : this.asking(put.text); }
      if (passed && e.speaker === person) { return undefined; }
      const answers = campaign.operator(e.action)?.answers;
      if (answers) { answered.add(`${answers}_put`); }
    }
    return undefined;
  }
  private static asking(text: string): string {
    const upto = text.slice(0, text.lastIndexOf('?') + 1);
    return /(?:^|[.!?…]['’"”]? |(?:^|\s)(?=['‘"“]))['‘"“]?([^.!?…]+\?)$/.exec(upto)?.[1] ?? text;
  }
  // A line the voice tables or a rule told, as the act's telling says it, with the rule it was made from (source:
  // ToldContract, OR-10066).
  static voiced(v: Voiced): { text: string; kind: 'telling'; source?: string } {
    const rule = v.kind === 'rule' && v.id ? v.id.replace(/^rule\./, '').split('@')[0] : undefined;
    return { text: v.text, kind: 'telling', ...rule ? { source: `rule:${rule}` } : {} };
  }
  private static nameOf(module: Module, who: string) {
    return module.entities.find(e => e.id === who)?.name.split(', ')[0] ?? who;
  }
  // What was told, as event lines: the questions put, and the rest; what came to the purse with the world's words is a
  // change among the rest, said whatever the room (OR-696), and so is who calls the company over (calling: "'Nobody is
  // minding the market,' says Aiden", come home to the landing, with no word that he had called from his door:
  // OR-13157); and the words of a rule that notes (noting) an update. What a rule has whoever was spoken to say,
  // to words of the company's with no telling of their own (by), is the telling of them: "'Ruth Coll,' says Hob
  // Ware. 'At the shrine.'" had been drawn dim, as a thing that happens by (DR-528).
  static parted(module: Module, heard: readonly { id: string; text: string; lines?: import('kyr-lang').EventLine[] }[],
    told: { besides?: string; paid?: readonly string[]; by?: string | undefined } = {}):
    [QuestionLine[], (Line | QuestionLine)[]] {
    const asked = RuleWords.askers(module, heard), paid = new Set(told.paid);
    const { noting, halting, calling } = RuleWords.taught(module);
    const questions: QuestionLine[] = [], events: (Line | QuestionLine)[] = [];
    for (const p of heard) {
      if (p.text === told.besides) { continue; }
      const id = p.id.split('@')[0]!, speaker = asked.get(p.id);
      const source = { source: `rule:${id}`, ...noting.has(id) ? { update: true as const } : {},
        ...halting.has(id) ? { halts: true as const } : {} };
      if (speaker) {
        questions.push({ ...source, kind: 'speech', text: p.text, by: this.nameOf(module, speaker), asks: true });
        continue;
      }
      const answered = !!told.by && !!p.id.split('@')[1]?.split(',').includes(told.by);
      const kind = paid.has(p.id) || calling.has(id) ? 'change' : answered ? 'telling' : 'event';
      if (!p.lines) { events.push({ ...source, text: p.text, kind }); continue; }
      for (const [index, { text, by }] of p.lines.entries()) {
        const part = { ...source, text, utterance: `${p.id}#${index}` };
        events.push(by ? { ...part, kind: 'speech', by: this.nameOf(module, by) } : { ...part, kind });
      }
    }
    return [questions, events];
  }
  // What each perceived line was made from, as it was perceived (its id, and its kind): a rule's words (an event),
  // else an observation's.
  static sources(perceived: readonly { id: string; text: string; kind?: string }[] = []): Map<string, string> {
    return new Map(perceived.map(p => [p.text, `${p.kind === 'event' ? 'rule' : 'observation'}:${p.id.split('@')[0]!}`]));
  }
}
