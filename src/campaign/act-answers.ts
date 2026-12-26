import { Delta, type WorldDelta, type WorldRule } from 'kyr-lang';
import type { ActConsequenceKind } from '../record/act-consequence';
import type { CampaignEvent } from '../record/command-event';
import { EventDelta } from '../record/event-delta';

// What came of an act, by kind: the vocabulary the setting's Atlas declares its promises in (data/rules/atlas.mercy,
// Keeps; OR-10740, DR-369). First the typed consequences the engine tells (ActConsequence), each by its kind; then what
// an act answers with and no line of the engine's says, read here alone, by relation, from the world's own change
// (WorldDelta), never from words:
// - answered: the very thing the act is done to changed (its state, or a change of it made), not any other thing;
// - tried: a try made at the thing it is done to, how it works found out;
// - struck: a power of the world's let loose on the company (a wonder's);
// - swayed: someone told a thing moved to act by it (the rule the telling wakes, its writes made: Telling);
// - willing: someone come willing to go with the company;
// - confronted: whoever is not of the company met: their standing toward it, their wakefulness, how long they wait;
// - arrived: somewhere the company had never been, come to.
type Read = 'answered' | 'tried' | 'struck' | 'swayed' | 'willing' | 'confronted' | 'arrived';
export type ActAnswer = ActConsequenceKind | Read;
// on: what the act is done to, by id; moved: the rule a telling was to wake, where it was one.
export interface AnswersAt { company: string; on: ReadonlySet<string>; moved?: WorldRule }
export class ActAnswers {
  // Every kind there is, so that a declaration that names none of them is refused (test/small/atlas-keeps).
  static readonly kinds: Readonly<Record<ActAnswer, true>> = { acquired: true, spent: true, joined: true, parted: true,
    agreed: true, 'led-out': true, 'gone-off': true, 'put-by': true, condition: true, opened: true, learned: true, moved: true,
    'fight-ended': true, aim: true, experience: true, mana: true, changed: true,
    health: true, 'level-ready': true, level: true, regard: true, answered: true, tried: true, struck: true,
    swayed: true, willing: true, confronted: true, arrived: true };
  private static readonly standing: ReadonlySet<string> = new Set(['able', 'awake', 'hostile', 'fighting', 'engaged',
    'tolerates', 'warned', 'assails', 'patience']);
  // Of every event the act brought, one after another (a wonder kindled, then a badger fallen on the company).
  static of(events: readonly CampaignEvent[], at: AnswersAt): ReadonlySet<ActAnswer> {
    return new Set(events.flatMap(e => [...(e.consequences ?? []).map(c => c.kind),
      ...this.read(EventDelta.of(e), at)]));
  }
  static read(delta: WorldDelta, { company, on, moved }: AnswersAt): Read[] {
    const ours = new Set([company]);
    return [...this.come(delta, 'state', on) || this.come(delta, 'changedBy', on) ? ['answered' as const] : [],
      ...this.come(delta, 'tried', on) ? ['tried' as const] : [],
      ...this.come(delta, 'strikes', ours, 1) ? ['struck' as const] : [],
      ...moved && this.made(delta, moved) ? ['swayed' as const] : [],
      ...this.come(delta, 'willing', ours, 1) ? ['willing' as const] : [],
      ...delta.changes.some(c => this.standing.has(c.name) && c.args[0] !== company) ? ['confronted' as const] : [],
      ...this.come(delta, 'been', ours) ? ['arrived' as const] : []];
  }
  // Whether a relation has come to hold of one of these, by which of its arguments names them.
  private static come(delta: WorldDelta, name: string, whose: ReadonlySet<string>, by = 0): boolean {
    return Delta.facts(delta, name).some(args => whose.has(args[by] ?? ''));
  }
  // Whether a rule's writes are among what changed: each by its relation and whom it is of, where it names them.
  private static made(delta: WorldDelta, rule: WorldRule): boolean {
    return rule.effects.some(c => Delta.named(delta, c.call.name, c.kind === 'retract' ? '-' : '+')
      .some(d => !c.call.args[0] || c.call.args[0].startsWith('?') || d.args[0] === c.call.args[0]));
  }
}
