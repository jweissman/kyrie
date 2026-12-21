import { WorldReceipts } from 'kyr-lang';
import type { PlaySession } from '../../src/session/play-session';

// What each return of the five expeditions changed, set against the last (QuantityExpeditions; the economy review's
// §8): the world of the loop, facts learned, the risk below, what the town remembers.
export class QuantityReturns {
  // What the company knows, holds and has done, and the world round it, at a return.
  static snapshot(s: PlaySession) {
    const w = s.campaign.world, facts = new Set<string>();
    for (const name of w.module.relations.map(r => r.name)) {
      for (const r of w.related(name)) { facts.add(`${name}(${r.args.join(',')})`); }
    }
    // Only conversations count toward the town's memory. A receipt for a one-off deed does not.
    const topics = w.related(WorldReceipts.relation).filter(c => WorldReceipts.source(w.module, c.args[0]!)?.topic);
    return { facts, topics: new Set(topics.map(c => c.args[0]!)), bands: this.bands(s) };
  }
  // What changed between two returns, each by a stated list: the world (who is dead, a thing's state, where a thing
  // or a band is, what is for sale, what is opened or searched, what is stale), facts learned, the risk below (bands
  // able in the deep place), and what people remember of the company (gratitude, tolerance, help, a word said or told).
  static readonly world = /^(dead|state|at|forSale|unopened|searched|stale|peaceable)\(/;
  static readonly memory =
    /^(grateful|tolerates|helpedBy|toldBy|witnessed|hostile|betrayed|paidUp|[\w]+__told)\(/;
  static compare(a: ReturnType<typeof QuantityReturns.snapshot>, b: typeof a) {
    const changed = [...b.facts].filter(f => !a.facts.has(f)).concat([...a.facts].filter(f => !b.facts.has(f)));
    const company = /\(party\b|region__member_|region__party_|_person\b/;
    // The world of the loop: the reference town and the dead place under its woods (region__s1_), not the country's
    // comings and goings elsewhere.
    return { world: changed.filter(f => this.world.test(f) && !company.test(f) && f.includes('region__s1_')).length,
      learned: [...b.facts].filter(f => f.startsWith('knows(party,') && !a.facts.has(f)).length,
      risk: Math.abs(b.bands - a.bands),
      memory: [...b.facts].filter(f => !a.facts.has(f) && this.memory.test(f)).length
        + [...b.topics].filter(id => !a.topics.has(id)).length };
  }
  // The bands able in the dead place under the woods.
  static bands(s: PlaySession): number {
    const c = s.campaign;
    return c.module.entities.filter(e => e.type === 'group' && e.id.startsWith('region__s1_ud_')
      && c.world.test({ kind: 'call', name: 'able', args: [e.id] })).length;
  }
}
