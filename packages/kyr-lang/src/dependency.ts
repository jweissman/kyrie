import { KeyedReads } from './keyed-reads';

// What a reading of the world depends on, in one vocabulary for the rules woken (RuleWakes) and the groundings kept
// (KeptGroundings), as the external review of 29 November names it (OR-1436, OR-1700): a relation or measure whole; a
// keyed fact (a relation by the thing at its first or second place: KeyedReads' keys); a query's proposal space for
// arguments given (what Candidates proposes, a superset of its answers: reaches(party, ·)); the module; or everything
// (a reading that read the whole world). A change set is the keys the world's writes stamped since (Stamps). A key is
// a dependency said in one string; a query's proposal space has no stamp of its own, and is asked again, cheaply,
// before the reading that depends on it is (QueryNeeds).
export type Dependency =
  | { kind: 'relation'; name: string }
  | { kind: 'keyed'; name: string; at: 0 | 1; arg: string }
  | { kind: 'candidates'; query: string; args: readonly string[] }
  | { kind: 'module' }
  | { kind: 'everything' };
export type ChangeSet = ReadonlySet<string>;
export class Dependencies {
  // A key as the dependency it says.
  static of(key: string): Dependency {
    const { name, at, arg } = KeyedReads.apart(key);
    return at === undefined ? { kind: 'relation', name } : { kind: 'keyed', name, at, arg: arg! };
  }
  // Readable: at, at(party, ·), at(·, green), reaches(party, ·) proposes, the module, everything.
  static said(d: Dependency): string {
    switch (d.kind) {
      case 'relation': return d.name;
      case 'keyed': return d.at === 0 ? `${d.name}(${d.arg}, ·)` : `${d.name}(·, ${d.arg})`;
      case 'candidates': return `${d.query}(${d.args.map(a => a.startsWith('?') ? '·' : a).join(', ')}) proposes`;
      case 'module': return 'the module';
      case 'everything': return 'everything';
    }
  }
}
