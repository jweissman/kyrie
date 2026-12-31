import { Consequence, ModuleWriter, SaidOut, WorldReceipts, type Call, type Module, type Operator, type Predicate } from 'kyr-lang';
import type { CampaignLint } from './campaign-lint';
import { LintSource } from './lint-source';

// What an act claims, against what it writes (OR-2351; the fiction review of 29 November, review-2026-11-29-fiction.md:
// "a claimed consequence has a write"). Two claims an author makes in words and the world can keep:
//   learning: an act whose label is a lesson (learn, study, be taught, teach) must, done, change a repertoire or a
//             knowledge: something learned (Teach, learned), known (knows, a fact a rule or sight teaches as it reads
//             what the act wrote), a skill made one's own (proficient), not only a flag of the lesson (the circus's
//             court forms, a badge and not a capability);
//   will:     someone's "I will" in what an act tells must make a promise or an intention the world keeps (something a
//             rule, an aim, an act or a sight reads of what it writes), not be words alone (Maule's and Dov's promises,
//             made true at once or never). Said of the past, or by another ("she says she will"), it is talk.
// Advice in `bin/kyrie lint`, each said at its act; counted over the authored adventures as a ratchet that may only
// fall (test/claim-census, test/claim-census.baseline.json).
export type Claim = 'learning' | 'will';
export interface Claimed { claim: Claim; id: string; topic: boolean }
type Readers = { taught: Set<string> };
export class ClaimLint {
  // A label that is a lesson the company has, or gives: "Learn the Cuff's channels from {rill}", "Ask the Archivist to
  // teach you the Inward Reading", "Have {reader} study Corday's Grammar", "Teach Fusby a sentence"; not a question of
  // one ("Ask Gwen where she learned to bank a fire") nor a word for something else ("a Fitter's study of your face").
  static readonly lesson = new RegExp(String.raw`^(Learn|Study|Teach|Practi[sc]e)\b|\bteach(es)? ((you|us|me|him|her|them)\b`
    + String.raw`|\{\w+\})|\b(and|to) (learn|study|practi[sc]e)\b|^Have (\{\w+\}|\w+) (learn|study|practi[sc]e)\b|\blesson\b`);
  static readonly question = /\b(what|where|whether|how|who|why|when)\b.*\b(teach|taught|learn|study|lesson)/i;
  // An act that asks something of someone ("Ask Maule to take on the boy", "Beg the ferryman to wait"): what they
  // say they will do is the act's consequence, where in talk about something else it is only their talk.
  static readonly request = new RegExp(String.raw`^(Ask|Beg|Bid|Get|Persuade|Press|Tell|Urge|Hire|Pay) (\{\w+\}|(the |a |an )?`
    + String.raw`([A-Z][\w'’-]*|\w+)( [A-Z][\w'’-]*)*)( if \w+ would like)? to (?!(the|a|an|you|your|him|her|them|me|us|it|its`
    + String.raw`|his|their|our|my|this|that|whom?|where|what)\b)[a-z]+`);
  // Someone's own future, in quoted words ('I will', 'we'll', 'I shall'), not refused ('I will not').
  static readonly future = /['‘"“][^'’"”]*\b(I|we|We)(?: will|'ll|’ll| shall)\b(?! not\b|n't)/;
  // What a lesson may change: what is known, learned or made one's own.
  private static readonly knowing = new Set(['knows', 'learned', 'proficient', 'learnedFrom', 'toldBy', 'canTrain',
    'established']);
  static run(lint: CampaignLint) {
    const said = { learning: 'is a lesson that, done, changes no repertoire or knowledge: let it teach (Teach a spell, '
      + 'Assert knows(actor, fact), a rule that says and teaches what it wrote) or name it for what it does',
    will: 'tells someone\'s "I will" and makes no promise or intention the world keeps: write what they mean to do (an '
      + 'aim, a fact a rule answers, a promise), say it in the present where it is done at once, or tell it as talk' };
    for (const c of this.census(lint.module)) {
      lint.add('advice', c.claim, `${LintSource.at(lint.path, c.id, c.topic ? 'Topic' : 'Action')}${c.topic ? 'Topic'
        : 'Action'} ${c.id} ${said[c.claim]}`);
    }
  }
  // The adventure's own acts whose claims are not written, each once by its claim.
  static census(module: Module): Claimed[] {
    const withoutTopicMemory = module.actions.map(a => ({ ...a,
      success: a.success.filter(c => c.call.name !== 'acquainted'),
      failure: a.failure.filter(c => c.call.name !== 'acquainted') }));
    const inert = new Set(Consequence.census({ ...module, actions: withoutTopicMemory }).map(x => x.id));
    const readers = this.readers(SaidOut.module(module));
    const own = module.actions.filter(a => Consequence.own(a.id) && !a.recalls && !a.movement && !a.searchPlace);
    return own.flatMap(a => [
      ...this.learning(a, module, readers) ? [] : [{ claim: 'learning' as const, id: a.id, topic: !!a.topic }],
      ...this.will(a, inert) ? [] : [{ claim: 'will' as const, id: a.id, topic: !!a.topic }]]);
  }
  // A lesson that changes what is known or learned; true of an act that is no lesson.
  private static learning(a: Operator, module: Module, { taught }: Readers): boolean {
    if (!this.lesson.test(a.name) || this.question.test(a.name)) { return true; }
    if (a.resolve && a.resolve.name !== 'check' && this.teaching(module, a.resolve.args)) { return true; }
    return a.success.some(c => this.knowing.has(this.base(c.call.name)) || taught.has(this.key(c.call)));
  }
  // An "I will" said with something the world keeps; true of an act that says none.
  private static will(a: Operator, inert: Set<string>): boolean {
    const words = [a.report, a.otherwise, ...(a.told ?? []).map(t => t.text)].filter((t): t is string => !!t);
    if (!this.request.test(a.name) || !words.some(w => this.future.test(w))) { return true; }
    return !inert.has(a.id) || [...a.success, ...a.failure].some(c => this.base(c.call.name) === 'promiseMade');
  }
  // A hazard resolved by the act whose effect teaches ("Teach cure_disease to ally."), or a resolve of the rules that
  // endows (any but a bare check).
  private static teaching(module: Module, args: readonly string[]): boolean {
    const hazards = module.entities.filter(e => args.includes(e.id) && e.effect);
    return !hazards.length || hazards.some(h => /\bTeach\b/.test(h.effect!));
  }
  // What a rule or a sight that teaches reads: an act writing it teaches as it is read (`Rule … says "…" teaches f`).
  private static readers(module: Module): Readers {
    const taught = new Set<string>();
    const whens: Predicate[] = [...(module.rules ?? []).filter(x => x.teaches).map(r => r.when),
      ...(module.observations ?? []).filter(x => x.teaches).map(o => o.when)];
    for (const when of whens) {
      ModuleWriter.conditionCalls(when, call => { taught.add(this.key(call)); return call; });
    }
    return { taught };
  }
  // All once-only acts share a relation. Only the act whose receipt the lesson reads can teach it.
  private static key(call: Call): string {
    return WorldReceipts.is(call) ? call.args[0]! : call.name;
  }
  private static base(name: string): string { return name.includes('__') ? name.slice(name.lastIndexOf('__') + 2) : name; }
}
