import { type Predicate, type Wanted, type WorldRule, Bearing, ModuleWriter } from 'kyr-lang';
import { Bringing } from './bringing';
import { ClockAhead } from './clock-ahead';
import { ProcessMemo } from './process-memo';
import { ProcessNeeds } from './process-needs';
import type { ProcessSource } from './process-view';

// What clears a way shut now. idle: the things a rule asks the state of before it does, and that are not so yet, each
// with where it stands; opens: with none of them idle, the hour at which time alone has the way open.
export interface WayClearing { idle: readonly { thing: string; at?: string }[]; opens?: number }

// A way that opens once a count is run down (or up), and the rule that runs it: a level under water, and the pumps that
// drain it (OR-13050; impatient-presser-v3-9, P73 to P84: at the edge of a drowned hall, the sluice opened and the
// wheel going, the water an hour from gone, the page had no gold and no word, and the player did not know whether
// to wait, fight or go back). Read of the rules, never of their words: what a way opens by is known where it says so
// itself (WayBars), and here where it says only how far the count has to go.
export class WayClears {
  static of(at: ProcessSource, passage: string, opened: WorldRule | undefined): WayClearing | undefined {
    if (!opened) { return undefined; }
    return ProcessMemo.once(at, `clears|${passage}`, () => this.read(at, opened));
  }
  private static read(at: ProcessSource, opened: WorldRule): WayClearing | undefined {
    const { module, world } = at, wants = ProcessNeeds.parts(module, opened.when)
      .filter(p => !(p.kind === 'call' && p.name === 'unopened') && !world.test(p));
    const counts = wants.map(p => this.counted(at, p)), by = counts.map(c => c && this.running(at, c));
    // All that is not so yet is such a count, each run by a rule.
    if (!wants.length || !by.every(rules => rules?.length)) { return undefined; }
    const idle = by.flatMap(rules => rules!.map(r => this.idle(at, r)).sort((a, b) => a.length - b.length)[0]!);
    if (idle.length) { return { idle }; }
    const opens = ClockAhead.soon(at, wants);
    return opens === undefined ? undefined : { idle, opens };
  }
  // The counts a condition asks, by the way they have to go; none of the clock's own, which nobody sets going.
  private static counted({ module }: ProcessSource, p: Predicate): Wanted[] | undefined {
    const asked = p.kind === 'compare' ? Bearing.asked(p, 'up') : [];
    const counts = new Set(module.measures.map(m => m.name).filter(n => !ClockAhead.clock.includes(n)));
    return asked.length && asked.every(c => counts.has(c.name)) ? asked : undefined;
  }
  // The rules that move one, a step at a time.
  private static running({ module }: ProcessSource, counts: readonly Wanted[]): WorldRule[] {
    return Bringing.rules(module, counts).map(([n]) => module.rules![n]!)
      .filter(r => r.effects.some(e => ['increase', 'decrease'].includes(e.kind) && counts.some(c => c.name === e.call.name)));
  }
  // The things whose state a rule asks, that are not in it.
  private static idle({ world: w }: ProcessSource, rule: WorldRule): WayClearing['idle'] {
    return Bearing.asked(rule.when, 'up').filter(c => c.name === 'state' && c.way === 'up'
      && !w.test(ModuleWriter.call('state', ...c.args))).map(c => {
      const at = w.one('at', c.args[0]!);
      return { thing: c.args[0]!, ...at ? { at } : {} };
    });
  }
}
