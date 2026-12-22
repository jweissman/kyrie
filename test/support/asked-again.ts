import type { Campaign } from '../../src/campaign/campaign';
import type { Operator, Predicate } from 'kyr-lang';

// Every question that can be asked again can be: none of the copies waits on its own fact being unknown (the
// architecture review's A19, from its probe new-topic-again: 10 of What Tessary Owes' and 12 of a generated country's
// could never be offered), and none repeats more than teaching.
export class AskedAgain {
  static key(c: { name: string; args: string[] }) { return `${c.name}(${c.args.join(',')})`; }
  static negated(p: Predicate | undefined, out = new Set<string>()): Set<string> {
    if (!p) { return out; }
    if (p.kind === 'not' && p.value.kind === 'call') { out.add(this.key(p.value)); }
    if (p.kind === 'and' || p.kind === 'or') { this.negated(p.left, out); this.negated(p.right, out); }
    return out;
  }
  static dead(c: Campaign): string[] {
    const actions = c.module.actions as Operator[], byId = new Map(actions.map(a => [a.id, a]));
    return actions.filter(a => a.recalls).filter(a => {
      const asked = byId.get(a.id.slice(0, -'_again'.length))!, barred = this.negated(a.requires);
      return asked.success.some(e => e.kind === 'assert' && barred.has(this.key(e.call)));
    }).map(a => a.id);
  }
}
