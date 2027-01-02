import { EndingOrder, ObservationText, PutQuestions, type WorldRule, type Change, type EventLine, type World } from 'kyr-lang';
import type { Direction } from '../record/command-event';

export type Happening = { id: string; text: string; kind: 'event';
  directions?: Direction[]; lines?: EventLine[]; assailants?: string[]; warningSpent?: string; rivals?: string[] };

// Render each voice against the same binding and world as the event. A replay keeps
// the words that were heard even if a name or a measure later changes.
export class Happenings {
  // What a rule writes that a company asleep where it is said has to wake for: a question put to it, or asked again by
  // one of it who will not wait much longer (insists, bonds.kyr's); or what is done to it (whoever warns it, stops
  // it, falls on it, takes it or yields to it; a harm; the company gone from where it lay), and its end.
  // By what is written, never by the words (see Interruption.check): "‘Two days,’ says Thamior", which writes no more
  // than that he said it, had broken a night's rest, its six hours to begin again (OR-12523).
  private static readonly done: ReadonlySet<string> = new Set([PutQuestions.relation, 'insists', 'warned', 'halts',
    'assails', 'captured', 'strikes', 'yielded']);
  private static readonly waking = new WeakSet<Happening>();
  static wakes(told: Happening): boolean { return this.waking.has(told); }
  static rouses(effects: readonly Change[], player: string | undefined): boolean {
    return effects.some(({ kind, call }) => kind === 'assert' && (call.name === 'reached'
      || (call.name === 'at' && call.args[0] === player) || (this.done.has(call.name) && call.args[1] === player)));
  }
  // What is told in passing and breaks off no wait but a watchful one: somebody about their own day, by a rule that
  // comes round again and writes only where another than the company stands. A village's folk come in from the fields
  // and go off to them all day, and each had broken off "Wait until dark", pressed three times for one evening
  // (OR-13339). What comes but once writes that it has been, and what is said is heard: either breaks it off still.
  private static readonly passing = new WeakSet<Happening>();
  static passes(told: Happening): boolean { return this.passing.has(told); }
  private static routine(told: Happening, effects: readonly Change[], player: string | undefined): boolean {
    return effects.length > 0 && !told.lines?.some(l => l.by)
      && effects.every(({ kind, call }) => kind === 'assert' && call.name === 'at' && call.args[0] !== player);
  }
  // Told where the company has come to, and said where it was: "Cedric has news for you" on the green, and Cedric at
  // his counter.
  static asWent(text: string): string {
    return `As you go, ${text.replace(/^(?:The|An?) /, the => the.toLowerCase())}`;
  }
  static went(h: Happening): Happening {
    return { ...h, text: this.asWent(h.text),
      ...h.lines ? { lines: h.lines.map((l, i) => i ? l : { ...l, text: this.asWent(l.text) }) } : {} };
  }
  static heard(id: string, say: string, rule: WorldRule,
    at: { prior: World; next: World; effects: Change[]; player: string | undefined;
      binding: Record<string, string>; you?: string }): Happening {
    const { next, binding, prior } = at, rivals = EndingOrder.rivals(prior.module, rule, prior);
    const directions: Direction[] = [];
    // A rule saying a bound fact in full carries the parts the author declared for that fact.
    // No search by rendered words. A quotation embedded in a longer account stays in that account.
    const passage = rule.lines ?? (rule.by ? [{ text: say, by: rule.by }]
      : ObservationText.passage(say, next, binding));
    const lines = passage?.map(l => this.line(l, at, directions));
    const text = lines ? lines.map(l => l.text).join(' ') : this.line({ text: say, by: rule.by }, at, directions).text;
    // Only the rule that actually began an attack on the company can announce it.
    const assailants: string[] = [];
    let warningSpent: string | undefined;
    for (const c of at.effects) {
      if (c.kind !== 'assert' || !['assails', 'captured'].includes(c.call.name)
        || c.call.args[1] !== at.player || !at.player || prior.test(c.call) || !next.test(c.call)) { continue; }
      const foe = c.call.args[0]!;
      if (c.call.name === 'assails') { assailants.push(foe); }
      // An attack without warning is a surprise. A warning withdrawn without an attack
      // or seizure is a reprieve. Only the two changes together mean the stand was met.
      if (at.effects.some(x => x.kind === 'retract' && x.call.name === 'warned'
        && x.call.args[0] === foe && x.call.args[1] === at.player && prior.test(x.call) && !next.test(x.call))) {
        warningSpent ??= foe;
      }
    }
    const told: Happening = { id, text, kind: 'event', ...lines ? { lines } : {}, ...rivals.length ? { rivals } : {},
      ...warningSpent ? { warningSpent } : {},
      ...directions.length ? { directions } : {}, ...assailants.length ? { assailants } : {} };
    if (this.rouses(at.effects, at.player)) { this.waking.add(told); }
    if (!rule.by && this.routine(told, at.effects, at.player)) { this.passing.add(told); }
    return told;
  }
  // What someone says is theirs whole; what is told of the one who plays says "you" (SecondPerson).
  private static line(line: EventLine, at: { next: World; binding: Record<string, string>; you?: string },
    directions: Direction[]) {
    const places: string[] = [], you = line.by ? {} : { you: at.you };
    const text = ObservationText.read(line.text, at.next, at.binding, { places, ...you });
    for (const place of places) { directions.push({ place, ...line.by ? { by: line.by } : {} }); }
    return { ...line, text };
  }
}
