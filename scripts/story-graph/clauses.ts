import { ModuleWriter, WorldMade, type Call, type Change, type Module, type Observation, type Operator, type Predicate,
  type WorldRule } from 'kyr-lang';
import { Solver } from './solver';

export type ClauseKind = 'act' | 'topic' | 'rule' | 'line' | 'told' | 'engine';
// Something that may come of something: what it waits on, what it gives (facts, a name of it where anything of its
// kind would do as a ?variable), and what it ends. of: the declaration it is read from.
export interface Clause { id: string; of: string; kind: ClauseKind; when: Predicate; gives: Call[]; takes: Call[] }
// Who acts besides the company, and by which acts.
export interface Doer { id: string; actions: readonly string[] }

// Everything a module says may be done or may happen, as clauses of one form: an act (or a topic asked) by its
// Requires and what comes of it, whether it comes off or not; a rule by its when; a line of a place by where it is
// perceived, for what it teaches. A change made only if something holds is a clause of its own.
export class Clauses {
  // The kinds a schema's parameter is found among: of any other (a member, a spell, a kind of thing) it stands for any.
  private static readonly found = new Set(['group', 'place', 'passage', 'thing', 'scenery', 'fact', 'source', 'change',
    'condition', 'entity', 'byway', 'verb', 'commontalk']);
  // Left out: an act done by a spell (its caster named), which goes anywhere and opens anything; and stealing through
  // a room by two ways, each of which may be gone by itself.
  static left(a: Operator): boolean { return a.id === 'steal_by' || !!a.parameters?.some(p => p.name === 'caster'); }
  static of(module: Module, player: string, doers: readonly Doer[] = []): Clause[] {
    const acts = module.actions.filter(a => !this.left(a)), byId = new Map(acts.map(a => [a.id, a]));
    return [...acts.flatMap(a => this.act(a, player)),
      ...doers.flatMap(d => d.actions.flatMap(id => {
        const a = byId.get(id);
        // One of the shared rules' own (go, talk to) is anyone's, and where they may be is said of them (Reaching).
        return a && (a.parameters?.length ?? 0) <= 2 ? this.act(a, d.id) : [];
      })),
      ...(module.rules ?? []).flatMap(r => this.rule(module, r, player)),
      ...(module.observations ?? []).filter(o => o.teaches).map(o => this.line(module, o, player))];
  }
  // What an act is called as somebody's.
  static named(a: Operator, doer: string): string {
    return doer === 'party' || !a.parameters ? a.id : `${a.id}@${doer}`;
  }
  private static act(a: Operator, doer: string): Clause[] {
    const names = new Map((a.parameters ?? []).map(p => [p.name, p.name === 'actor' ? doer
      : this.found.has(p.type) || p.type.includes('__') ? `?${p.name}` : `*${p.type}`]));
    return this.changes({ id: this.named(a, doer), of: a.id,
      kind: a.topic ? 'topic' : 'act', when: Solver.renamed(a.requires, x => names.get(x) ?? x) },
    // What holds while its time passes (asleep, exploring), which the watches within it read.
    [...a.success, ...a.failure, ...(a.meanwhile ?? []).map(call => ({ kind: 'assert' as const, call }))], names);
  }
  // What a list of changes gives and ends, those made only if something holds apart.
  private static changes(at: Omit<Clause, 'gives' | 'takes'>, all: readonly Change[],
    names: ReadonlyMap<string, string> = new Map()): Clause[] {
    const own: Clause = { ...at, gives: [], takes: [] }, out = [own];
    for (const c of WorldMade.written(all)) {
      if (c.kind !== 'assert' && c.kind !== 'retract') { continue; }
      const call = { ...c.call, args: c.call.args.map(x => names.get(x) ?? x) };
      const into: Clause = c.when ? { ...at, gives: [], takes: [], id: `${at.id}#${out.length}`,
        when: { kind: 'and', left: at.when, right: Solver.renamed(c.when, x => names.get(x) ?? x) } } : own;
      if (c.when) { out.push(into); }
      into[c.kind === 'assert' ? 'gives' : 'takes'].push(call);
    }
    return out;
  }
  private static rule(module: Module, said: WorldRule, player: string): Clause[] {
    const r = this.put(said, player);
    const there: Predicate | undefined = r.place
      ? this.perceived(module, r.place, r.anchor, player) : undefined;
    const near: Predicate = there ? { kind: 'and', left: there, right: r.when } : r.when;
    return [...this.changes({ id: r.id, of: r.id, kind: 'rule', when: r.heard ? r.when : near }, r.effects),
      ...r.teaches ? [{ id: `${r.id}#told`, of: r.id, kind: 'told' as const, when: near, takes: [],
        gives: [ModuleWriter.call('knows', player, r.teaches)] }] : []];
  }
  // A question somebody puts to whoever comes (PutQuestions: `asks(them, ?c)`) is put to the company.
  private static put(r: WorldRule, player: string): WorldRule {
    if (!r.effects.some(e => e.call.name === 'asks' && e.call.args[1] === '?c')) { return r; }
    return { ...r, when: Solver.renamed(r.when, a => a === '?c' ? player : a),
      effects: r.effects.map(e => ({ ...e,
        call: { ...e.call, args: e.call.args.map(a => a === '?c' ? player : a) } })) };
  }
  private static line(module: Module, o: Observation, player: string): Clause {
    return { id: `line:${o.id}`, of: o.id, kind: 'line', gives: [ModuleWriter.call('knows', player, o.teaches!)],
      takes: [], when: { kind: 'and', left: this.perceived(module, o.place, o.anchor, player), right: o.when } };
  }
  private static both(left: Predicate, right: Predicate): Predicate { return { kind: 'and', left, right }; }
  // Where the company must stand to perceive what is told there: as the campaign's Anchoring says it, less those who
  // go along with it (who are where it is).
  static perceived(module: Module, place: string, anchor: string | undefined, player: string): Predicate {
    const call = ModuleWriter.call.bind(ModuleWriter), at = call('at', player, '?here');
    if (anchor === 'beside') { return this.both(at, call('connects', place, '?here', '?beyond')); }
    if (anchor === 'within') { return this.both(at, call('within', '?here', place)); }
    if (anchor !== 'near') { return call('at', player, place); }
    const has = new Set(module.relations.map(r => r.name)), ways: Predicate[] = [call('at', place, '?here')];
    if (has.has('on')) { ways.push(this.both(call('on', place, '?door'), call('connects', '?door', '?here', '?beyond'))); }
    if (has.has('inside')) { ways.push(this.both(call('inside', place, '?box'), call('at', '?box', '?here'))); }
    if (has.has('guards')) {
      ways.push(this.both(call('guards', place, '?way'), this.both(call('connects', '?way', '?here', '?there'),
        call('at', place, '?there'))));
    }
    if (has.has('ownedItem')) { ways.push(call('ownedItem', place, '?bearer')); }
    return this.both(at, ways.reduce((left, right) => ({ kind: 'or', left, right })));
  }
}
