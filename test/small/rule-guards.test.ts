import { describe, expect, it } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ModuleParser, type Call, type Predicate, type Query, type WorldRule } from 'kyr-lang';

// A rule's guard (AX-10, perf4): a query of nothing (`faced()`) asked first of a rule's condition, so that a watch in
// which it fails asks no more of the rule (the temperaments' rules had gone through every creature with a temper
// every watch, about half of all the rules' solving on the golden walk). A guard changes nothing a rule does only if
// every binding that satisfies the rule satisfies the guard: then the rule is the guard and the rule, and its
// bindings, their order and what it fires are what they were in every world. Proved here of the shared rules' text,
// not of a walk: the guard's body is found within the rule's (each query the rule asks read as its body, its own
// variables kept apart), by a map of the guard's variables onto the rule's terms (conjunctive containment), so the
// guard holds wherever the rule does.
type Atom = { name: string; args: string[] };
class Guards {
  static readonly dir = join(import.meta.dir, '../../data/rules');
  static modules() {
    return readdirSync(this.dir).filter(f => f.endsWith('.kyr')).sort()
      .map(f => ModuleParser.parse(readFileSync(join(this.dir, f), 'utf8')));
  }
  static conjuncts(p: Predicate): Predicate[] {
    return p.kind === 'and' ? [...this.conjuncts(p.left), ...this.conjuncts(p.right)] : [p];
  }
  // The guard of a rule: its first part, a query asked of nothing, or of a temper named (facesOf(temper_savage)); its
  // body asked of that.
  static guard(rule: WorldRule, queries: Map<string, Query>): Predicate | undefined {
    const first = this.conjuncts(rule.when)[0]!;
    if (first.kind !== 'call' || (first.args.length && first.name !== 'facesOf')) { return undefined; }
    const query = queries.get(first.name);
    return query && this.asked(query, first, 0);
  }
  // The facts a condition is sure to ask, its queries read as their bodies (a query's parameters as what it is asked
  // of, its own variables renamed apart); what is asked under a negation, an or or a comparison is not among them.
  static atoms(p: Predicate, queries: Map<string, Query>, fresh = { n: 0 }): Atom[] {
    return this.conjuncts(p).flatMap(part => {
      if (part.kind !== 'call') { return []; }
      const q = queries.get(part.name);
      return q ? this.atoms(this.asked(q, part, ++fresh.n), queries, fresh) : [{ name: part.name, args: part.args }];
    });
  }
  private static asked(q: Query, call: Call, n: number): Predicate {
    const by = new Map(q.parameters.map((p, i) => [p.name, call.args[i]!]));
    const rename = (a: string) => by.get(a) ?? (a.startsWith('?') ? `?${q.name}#${n}.${a.slice(1)}` : a);
    const walk = (x: Predicate): Predicate => x.kind === 'call' ? { ...x, args: x.args.map(rename) }
      : x.kind === 'and' || x.kind === 'or' ? { ...x, left: walk(x.left), right: walk(x.right) }
        : x.kind === 'not' ? { ...x, value: walk(x.value) } : x;
    return walk(q.body);
  }
  // Whether every atom of the guard maps onto one of the rule's, its variables bound consistently and anything else
  // matched as it is (the rule's own variables are fixed, as any binding of the rule fixes them).
  static within(guard: Atom[], rule: Atom[], map = new Map<string, string>()): boolean {
    const [first, ...rest] = guard;
    if (!first) { return true; }
    return rule.some(r => {
      if (r.name !== first.name || r.args.length !== first.args.length) { return false; }
      const next = new Map(map);
      const fits = first.args.every((a, i) => {
        if (!a.startsWith('?')) { return a === r.args[i]; }
        const was = next.get(a);
        if (was !== undefined) { return was === r.args[i]; }
        next.set(a, r.args[i]!); return true;
      });
      return fits && this.within(rest, rule, next);
    });
  }
  static implied(rule: WorldRule, queries: Map<string, Query>): boolean {
    const guard = this.guard(rule, queries)!;
    // A guard asks only facts and queries, joined: what it asks under a negation or an or would not be read so.
    const plain = (p: Predicate): boolean => p.kind === 'call' || (p.kind === 'and' && plain(p.left) && plain(p.right));
    const rest = this.conjuncts(rule.when).slice(1).reduce((a, b) => ({ kind: 'and' as const, left: a, right: b }));
    return plain(guard) && this.within(this.atoms(guard, queries), this.atoms(rest, queries));
  }
}

describe('a rule asked first of a guard', () => {
  const modules = Guards.modules(), queries = new Map(modules.flatMap(m => m.queries).map(q => [q.name, q]));
  const guarded = modules.flatMap(m => m.rules ?? []).filter(r => Guards.guard(r, queries));
  it('asks nothing the rule does not: the guard holds wherever the rule does', () => {
    // The temperaments' meeting the company (faced, facesOf), an ambusher next door (waylaid), an owner's things
    // carried (borrowed) and a company laden (burdened).
    expect(guarded.map(r => r.id)).toEqual(expect.arrayContaining(['temper_warns', 'temper_bars', 'temper_springs',
      'temper_betrayed', 'owner_objects', 'servant_tells', 'laden_felt']));
    expect(guarded.filter(r => !Guards.implied(r, queries)).map(r => r.id)).toEqual([]);
  });
  it('is found out where it asks more than the rule', () => {
    // A guard asking a temperament of whoever stands with the company, before a rule that asks none (one that fears
    // what the company carries: temper_shies), would hold it back where the rule held.
    const shies = modules.flatMap(m => m.rules ?? []).find(r => r.id === 'temper_shies')!;
    const faced: Call = { kind: 'call', name: 'faced', args: [] };
    expect(Guards.implied({ ...shies, when: { kind: 'and', left: faced, right: shies.when } }, queries)).toBe(false);
    const warns = guarded.find(r => r.id === 'temper_warns')!;
    const unmet: Query = { ...queries.get('faced')!, name: 'unmet', body: { kind: 'and', left: queries.get('faced')!.body,
      right: { kind: 'call', name: 'routed', args: ['?g'] } } };
    const asked = new Map([...queries, ['unmet', unmet]]);
    const when = Guards.conjuncts(warns.when).slice(1).reduce((a, b) => ({ kind: 'and' as const, left: a, right: b }));
    expect(Guards.implied({ ...warns, when: { kind: 'and', left: { kind: 'call', name: 'unmet', args: [] }, right: when } },
      asked)).toBe(false);
  });
});
