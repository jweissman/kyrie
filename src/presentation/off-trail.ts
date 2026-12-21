import type { Call, Operator, Predicate, World } from 'kyr-lang';
import { HexBoundary } from '../hex-boundary';

// Striking out and following water cross the uncharted part of a wilderness directly.
// Casting about can leave it only through the rule the act enables. A rest there is still a rest.
export class OffTrail {
  static way(action: Operator, world?: World): boolean {
    const actor = action.bindings?.actor;
    if (!actor || !world?.module.charts) { return false; }
    const module = world.module;
    for (const change of action.success) {
      const { name, args } = change.call;
      if (name === 'at' && args[0] === actor && args[1] && HexBoundary.offTrail(module, args[1])) { return true; }
    }
    const here = this.place(action.requires, actor);
    if (!here || !HexBoundary.offTrail(module, here)) { return false; }
    return action.success.some(c => c.kind === 'assert' && c.call.args[0] === actor && module.rules?.some(r =>
      this.needs(r.when, c.call) && r.effects.some(e => e.kind === 'retract' && e.call.name === 'at'
        && e.call.args[0] === actor && e.call.args[1] === here)));
  }
  private static place(p: Predicate, actor: string): string | undefined {
    if (p.kind === 'and') { return this.place(p.left, actor) ?? this.place(p.right, actor); }
    return p.kind === 'call' && p.name === 'at' && p.args[0] === actor ? p.args[1] : undefined;
  }
  private static needs(p: Predicate, signal: Call): boolean {
    if (p.kind === 'and') { return this.needs(p.left, signal) || this.needs(p.right, signal); }
    return p.kind === 'call' && p.name === signal.name && p.args.length === signal.args.length
      && p.args.every((a, i) => a === signal.args[i]);
  }
}
