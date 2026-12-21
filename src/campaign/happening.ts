import { EndingOrder, ObservationText, type WorldRule, type Change, type EventLine, type World } from 'kyr-lang';

export type Happening = { id: string; text: string; kind: 'event';
  lines?: EventLine[]; assailants?: string[]; rivals?: string[] };

// Render each voice against the same binding and world as the event. A replay keeps
// the words that were heard even if a name or a measure later changes.
export class Happenings {
  static heard(id: string, say: string, rule: WorldRule,
    at: { prior: World; next: World; effects: Change[]; player: string | undefined;
      binding: Record<string, string> }): Happening {
    const { next, binding, prior } = at, rivals = EndingOrder.rivals(prior.module, rule, prior);
    const lines = rule.lines?.map(l => ({ ...l, text: ObservationText.render(l.text, next, true, binding) }));
    const text = lines ? lines.map(l => l.text).join(' ') : ObservationText.render(say, next, true, binding);
    // Only the rule that actually began an attack on the company can announce it.
    const assailants = at.effects.flatMap(c => c.kind === 'assert' && c.call.name === 'assails'
      && c.call.args[1] === at.player && !at.prior.test(c.call) && next.test(c.call) ? [c.call.args[0]!] : []);
    return { id, text, kind: 'event', ...lines ? { lines } : {}, ...rivals.length ? { rivals } : {},
      ...assailants.length ? { assailants } : {} };
  }
}
