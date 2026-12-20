import type { Campaign } from '../campaign/campaign';
import type { CampaignEvent } from '../campaign/campaign-types';
import { FictionalTime } from '../campaign/fictional-time';
import type { Voiced } from './telling';
import type { Module } from 'kyr-lang';

// source: what the line was made from, a rule's words (rule:<id>) or an observation's (observation:<id>), as the
// relevance policy names its witnesses (ConsequencePolicy), so that a change it covers is known told by what was drawn
// (OR-10066), never by its words.
type Line = { text: string; kind: 'event' | 'change'; update?: true; source?: string };

// A put question is a whole utterance, including the attribution that follows it.
type QuestionLine = Omit<Line, 'kind'> & { kind: 'speech'; by: string };

// What the world's rules say where the company hears them, against the record of what has been told: a rule's words
// told are kept (CampaignEvent.voiced, kind rule), and the same words of the same rule are not told again within a few
// days of the last time, but held back as heard already (CampaignEvent.unsaid). The bell on the east point had been
// told every first light, nine times in eight walks (the boredom census, BO-09). A rule with lines of its own for
// each time after the first (`again`, `then`) says them as its author wrote them, and is not held back; nor are words
// that broke off what the company was doing, which are what it is told of why.
export class RuleWords {
  static readonly rested = 3 * 24 * 60 / FictionalTime.minutesPerTick;
  static tell(campaign: Campaign, event: CampaignEvent): { told: Voiced[]; unsaid: string[] } {
    const rules = new Map((campaign.module.rules ?? []).filter(r => r.say && !r.again).map(r => [r.id, r]));
    const heard = (event.perceptions ?? []).filter(p => p.kind === 'event' && rules.has(p.id.split('@')[0]!));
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
  static teaching(campaign: Campaign): Set<string> { return this.taught(campaign.module).teaching; }
  // Of them, those whose words are the very note they teach and which write nothing (a level's way through known:
  // DeepKnown, "You know this level now…"), by id: said, they are a note taken, the log's and the Book's and never the
  // flow's (ScreenEconomy). Known by the rule's declaration (its words are the fact's own, and it writes nothing),
  // never by its words read (OR-5203).
  static noting(module: Module): Set<string> { return this.taught(module).noting; }
  private static taught(module: Module): { teaching: Set<string>; noting: Set<string> } {
    const kept = this.teachers.get(module);
    if (kept) { return kept; }
    const rules = (module.rules ?? []).filter(r => r.teaches && r.say);
    const facts = new Map(module.entities.map(e => [e.id, e.name]));
    const made = { teaching: new Set(rules.map(r => r.id)),
      noting: new Set(rules.filter(r => !r.effects.length && facts.get(r.teaches!) === r.say).map(r => r.id)) };
    this.teachers.set(module, made);
    return made;
  }
  private static readonly teachers = new WeakMap<object, { teaching: Set<string>; noting: Set<string> }>();
  // The rules whose words come with what the company has changing (its coin, its rations: quantity), by id: what came
  // to the purse is said with it, never held back for room (OR-696, cold play 3: six coin picked up where rats warned,
  // the purse 6 → 12 with no line).
  static paying(campaign: Campaign): Set<string> {
    const module = campaign.module, kept = this.paid.get(module);
    if (kept) { return kept; }
    const made = new Set((module.rules ?? []).filter(r => r.say && r.effects.some(c => c.call.name === 'quantity'))
      .map(r => r.id));
    this.paid.set(module, made);
    return made;
  }
  private static readonly paid = new WeakMap<object, Set<string>>();
  // The world's words a command is told in: not those held back as heard lately.
  static said(event: CampaignEvent): NonNullable<CampaignEvent['perceptions']> {
    const unsaid = new Set(event.unsaid ?? []);
    return (event.perceptions ?? []).filter(p => p.kind === 'event' && !unsaid.has(p.id));
  }
  // A question put by someone (packages/kyr-lang/src/put-questions.ts) is the line of a rule `<question>_put`, said by
  // the question's speaker: told after their greeting, and in place of the tables'.
  // Who put a question among what was perceived, by the rule that put it: each line's words and the one who said it.
  static askers(module: Module, perceived: readonly { id: string; text: string }[] = []): Map<string, string> {
    const out = new Map<string, string>();
    for (const p of perceived) {
      const id = p.id.split('@')[0]!, rule = id.endsWith('_put') ? module.rules?.find(r => r.id === id) : undefined;
      const q = rule && module.actions.find(a => a.id === id.slice(0, -'_put'.length));
      if (q?.topic && q.speaker && q.speaker === rule!.place) { out.set(p.text, q.speaker); }
    }
    return out;
  }
  // Who said each of the world's lines heard, by its words, where its Event names them (`said by`: OR-7919).
  static by(module: Module, event: CampaignEvent): Map<string, string> {
    const out = new Map<string, string>();
    for (const p of event.perceptions ?? []) {
      const by = p.kind === 'event' ? module.rules?.find(r => r.id === p.id.split('@')[0])?.by : undefined;
      if (by) { out.set(p.text, by); }
    }
    return out;
  }
  // A line the voice tables or a rule told, as the act's telling says it, with the rule it was made from (source:
  // ToldContract, OR-10066).
  static voiced(v: Voiced): { text: string; kind: 'telling'; source?: string } {
    const rule = v.kind === 'rule' && v.id ? v.id.replace(/^rule\./, '').split('@')[0] : undefined;
    return { text: v.text, kind: 'telling', ...rule ? { source: `rule:${rule}` } : {} };
  }
  // What was told, as event lines: the questions put, and the rest; what came to the purse with the world's words is a
  // change among the rest, said whatever the room (OR-696); and the words of a rule that notes (noting) an update.
  static parted(module: Module, perceived: readonly { id: string; text: string; kind?: string }[] | undefined,
    all: string[],
    told: { besides?: string; paid?: readonly string[] } = {}): [QuestionLine[], Line[]] {
    const asked = RuleWords.askers(module, perceived), said = all.filter(t => t !== told.besides);
    const paid = new Set(told.paid ?? []), noting = RuleWords.noting(module);
    const noted = new Set((perceived ?? []).filter(p => noting.has(p.id.split('@')[0]!)).map(p => p.text));
    const from = RuleWords.sources(perceived), at = { noted, from };
    const questions = said.filter(t => asked.has(t)).map(text => {
      const speaker = asked.get(text)!;
      const by = module.entities.find(e => e.id === speaker)?.name.split(', ')[0] ?? speaker;
      return { ...RuleWords.line(text, 'event', at), kind: 'speech' as const, by };
    });
    return [questions, said.filter(t => !asked.has(t))
      .map(text => RuleWords.line(text, paid.has(text) ? 'change' : 'event', at))];
  }
  // What each perceived line was made from, as it was perceived (its id, and its kind): a rule's words (an event),
  // else an observation's.
  static sources(perceived: readonly { id: string; text: string; kind?: string }[] = []): Map<string, string> {
    return new Map(perceived.map(p => [p.text, `${p.kind === 'event' ? 'rule' : 'observation'}:${p.id.split('@')[0]!}`]));
  }
  private static line(text: string, kind: Line['kind'], at: { noted: ReadonlySet<string>;
    from: ReadonlyMap<string, string> }): Line {
    const source = at.from.get(text);
    return { text, kind, ...at.noted.has(text) ? { update: true } : {}, ...source ? { source } : {} };
  }
}
