import { Caches, ModuleParser, type Predicate } from 'kyr-lang';
import type { Ledger } from './ledger';

type Binding = Record<string, string>;
// A condition as its author wrote it, and all of them up to and with it, as one.
interface Joined { text: string; upTo: Predicate }

// What a slot, or a row Deem proposes, asks of the ledger: its conditions as one, under a single assignment of
// whatever they name that is not yet bound (?home in `square(?home, ?chapel)`), in whatever order they are written.
// Asked each by itself, two that are true of different things had passed together (OR-10485: a stair to a storey that
// is not the next).
export class Conditions {
  // Each condition read once, whoever asks it: a kit's are asked again of every country drawn.
  private static weigh(text: string): number { return Caches.text(text) + Caches.parse(text.length); }
  private static readonly parsed = Caches.make<string, Predicate>({ name: 'conditions of kits', layer: 'setting',
    scope: 'process', weigh: Conditions.weigh });
  constructor(private readonly ledger: Ledger) {}
  joined(texts: readonly string[]): Joined[] {
    const all: Joined[] = [];
    for (const text of texts) {
      const right = Conditions.predicate(text), left = all.at(-1)?.upTo;
      all.push({ text, upTo: left ? { kind: 'and', left, right } : right });
    }
    return all;
  }
  // Every assignment under which all of them hold: none where they cannot.
  met(all: readonly Joined[], at: Binding): Binding[] { return all.length ? this.solve(all.at(-1)!.upTo, at) : [at]; }
  // The first that cannot hold together with those before it: what an author reads as why.
  failed(all: readonly Joined[], at: Binding): string | undefined {
    return all.find(c => !this.ledger.test(c.upTo, at))?.text;
  }
  holds(text: string, at: Binding): boolean { return this.ledger.test(Conditions.predicate(text), at); }
  solve(asked: string | Predicate, at: Binding): Binding[] {
    return this.ledger.solve(typeof asked === 'string' ? Conditions.predicate(asked) : asked, at);
  }
  static predicate(text: string): Predicate {
    let p = this.parsed.get(text);
    if (!p) { p = ModuleParser.predicate(text); this.parsed.set(text, p); }
    return p;
  }
}
