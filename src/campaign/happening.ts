import { EndingOrder, ObservationText, type WorldRule, type Change, type EventLine, type World } from 'kyr-lang';
import type { Direction } from '../record/command-event';

export type Happening = { id: string; text: string; kind: 'event';
  directions?: Direction[]; lines?: EventLine[]; assailants?: string[]; warningSpent?: string; rivals?: string[] };

// Render each voice against the same binding and world as the event. A replay keeps
// the words that were heard even if a name or a measure later changes.
export class Happenings {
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
    return { id, text, kind: 'event', ...lines ? { lines } : {}, ...rivals.length ? { rivals } : {},
      ...warningSpent ? { warningSpent } : {},
      ...directions.length ? { directions } : {}, ...assailants.length ? { assailants } : {} };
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
