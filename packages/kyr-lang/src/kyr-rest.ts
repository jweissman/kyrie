import type { Predicate, Value, WorldRule } from './module';
import { World } from './world';
import { KyrBound } from './kyr-bound';
import { ObservationText } from './observation-text';

// A rule that fired, as the reference interpreter tells it: which rule, for which of its ?variables, why (each
// condition of its `when` as it held, bound), what it said, and what it changed.
export interface KyrFiring {
  rule: string; binding: Record<string, string>; because: string[]; said?: string; changed: string[];
}
// A module's rules fired to rest (the reference interpreter's semantics, KyrInterpreter): a pass over the rules in
// the order they are written, then pass after pass over those that settle, each rule firing once for each binding
// of its ?variables for which its condition holds in the world as the firings before it left it; a firing that
// changes nothing is no firing, and says nothing. The rules are at rest after a pass in which none fires. Rules that
// never come to rest (one that undoes what another does, for ever) are refused after so many passes, naming the
// rules that were still firing.
export class KyrRest {
  static readonly passes = 64;
  static settle(world: World, rules: readonly WorldRule[]): { world: World; fired: KyrFiring[] } {
    const fired: KyrFiring[] = [];
    for (let pass = 0; pass < this.passes; pass++) {
      const before = fired.length;
      // After the first pass only the rules that settle (Rules settle) are asked again; every other is asked once,
      // in its order, as the host asks it in a watch (OR-7793).
      for (const rule of rules) { if (!pass || rule.settles) { world = this.fire(world, rule, fired); } }
      if (fired.length === before) { return { world, fired }; }
    }
    const last = [...new Set(fired.slice(-rules.length).map(f => f.rule))].join(', ');
    throw new Error(`The rules do not come to rest in ${this.passes} passes: ${last} still firing`);
  }
  private static fire(world: World, rule: WorldRule, fired: KyrFiring[]): World {
    for (const binding of this.instances(world, rule.when)) {
      if (!world.test(rule.when, binding)) { continue; }
      const next = world.apply(rule.effects.map(c => KyrBound.change(c, binding)));
      const changed = next.changes(world);
      if (!changed.length) { continue; }
      fired.push({ rule: rule.id, binding, because: this.because(world, rule.when, binding), changed,
        ...rule.say ? { said: ObservationText.render(rule.say, next, true, binding) } : {} });
      world = next;
    }
    return world;
  }
  // Each binding of a condition's ?variables for which it holds, once each (none to bind: the empty one, if it holds).
  private static instances(world: World, when: Predicate): Record<string, string>[] {
    if (!World.variables(when)) { return world.test(when) ? [{}] : []; }
    const seen = new Map<string, Record<string, string>>();
    for (const found of world.solve(when, {})) {
      const own = Object.fromEntries(Object.entries(found).filter(([k]) => !k.includes('.')));
      seen.set(JSON.stringify(own), own);
    }
    return [...seen.values()];
  }
  // Why a condition holds: each of its tests as it holds, bound (an `or`, the side that holds).
  static because(world: World, p: Predicate, b: Record<string, string>): string[] {
    switch (p.kind) {
      case 'call': return [World.format(KyrBound.call(p, b))];
      case 'not': return [`not ${this.because(world, p.value, b).join(' and ')}`];
      case 'and': return [...this.because(world, p.left, b), ...this.because(world, p.right, b)];
      case 'or': return world.test(p.left, b) ? this.because(world, p.left, b) : this.because(world, p.right, b);
      case 'compare': return [`${this.said(world, p.left, b)} ${p.operator} ${this.said(world, p.right, b)}`];
      default: return [String(p.value)];
    }
  }
  private static said(world: World, v: Value, b: Record<string, string>): string {
    const n = world.number(v, b);
    return v.kind === 'call' ? `${World.format(KyrBound.call(v, b))} = ${n}` : String(n);
  }
}
