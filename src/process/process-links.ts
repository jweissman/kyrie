import { type Change, type Operator, type Predicate, type Wanted, type Way, Bearing, EntityIndex, ModuleWriter,
  World } from 'kyr-lang';
import { Bringing } from './bringing';
import { type ChainLink, ProcessChain } from './process-chain';
import { ProcessActs } from './process-acts';
import { ProcessAnswers } from './process-answers';
import { ProcessNeeds } from './process-needs';
import { ProcessSteps } from './process-steps';
import type { ProcessSource } from './process-view';

type Compared = Extract<Predicate, { kind: 'compare' }>;
// Something wanted that is not so: a fact; or a measure, by the comparison it is asked by.
interface Want { key: string; call: Wanted; told?: { operator: Compared['operator']; to: number } }
type Asks = string[][];

// The reading a chain of needs is made by (ProcessChain): from the acts that would end a process, what each asks that
// is not so, the acts and rules that make that so, and what those ask, until nothing more is asked. Each want is read
// once, so that acts that need each other end the reading, and no more than so many of them (most).
export class ProcessLinks {
  static readonly most = 64;
  private readonly wants = new Map<string, readonly ChainLink[]>();
  private readonly left: Want[] = [];
  private constructor(private readonly from: ProcessSource) {}
  // None where one of the acts that would bring what is waited on about asks nothing first (its place, and the hour,
  // are led to and waited for as they are): there is no chain to it. Nor where it may come of what befalls somebody (of
  // others): the den in thorn's quarry is cleared by putting the bear down as well as by smoking it out with lamp oil,
  // and the gold had gone back up from the adit to buy some.
  static of(from: ProcessSource, waited: readonly Wanted[], acts: ReadonlySet<string>): ProcessChain | undefined {
    const links = new ProcessLinks(from), open = waited.filter(w => links.wanting(w));
    if (!open.length || open.some(w => links.learned(w).length) || links.others(open)) { return undefined; }
    const ends = from.module.actions.filter(a => acts.has(a.id) && ProcessActs.could(from.module, a, open))
      .flatMap(a => links.act(a, {}));
    if (!ends.length || ends.some(l => !l.asks.length)) { return undefined; }
    for (let w = links.left.shift(); w; w = links.left.shift()) { links.wants.set(w.key, links.ways(w)); }
    return new ProcessChain(ends, links.wants);
  }
  // The same with no chain let go: every act that would bring any of it about, those that ask nothing first among them,
  // whoever else may bring it. For a search that weighs where each is done and what the way there costs (ActSearch).
  static every(from: ProcessSource, waited: readonly Wanted[], acts: ReadonlySet<string>): ProcessChain {
    const links = new ProcessLinks(from);
    const open = waited.filter(w => ProcessActs.holds(from.world, w) === (w.way === 'down')
      && !links.held(w) && links.somebodys(w));
    const ends = open.flatMap(call => from.module.actions
      .filter(a => acts.has(a.id) && ProcessActs.could(from.module, a, [call]) && links.does(a, call))
      .flatMap(a => links.act(a, links.bound(a, { key: World.key(call), call }))).map(l => links.about(l, call)));
    const seen = open.flatMap(w => links.learned(w));
    for (let w = links.left.shift(); w; w = links.left.shift()) { links.wants.set(w.key, links.ways(w)); }
    return new ProcessChain([...ends, ...seen], links.wants);
  }
  // Whether what it changes is changed of whoever it is wanted of, the company being who does it: nobody else is moved
  // by its own going.
  private does(act: Operator, call: Wanted): boolean {
    const who = this.doer(act), [of = ''] = call.args;
    const is = EntityIndex.of(this.from.module.entities).byId.get(of)?.type;
    // And what stands for a thing stands for nobody.
    const names = new Set((act.parameters ?? []).filter(p => is !== 'group' || p.type === is).map(p => p.name));
    const made = Bearing.moved(act.success).flatMap(m => m.call.name === call.name ? [m.call.args[0] ?? ''] : []);
    return !made.length || of.startsWith('?')
      || made.some(x => (x === who ? this.who === of : names.has(x) || x === of));
  }
  // Of something or somebody, or an author's own: that it is dark, or that anything at all is unlit, no act is led for.
  private somebodys({ name, args }: Wanted): boolean {
    return name.includes('__') || args.some(a => a !== this.who && !a.startsWith('?'));
  }
  // What is so of the company itself, whom it leads or speaks with, is what an aim stands on: undone, the aim is let go
  // of and not met (a boy to be taken home, told to make his own way).
  private held({ name, args, way }: Wanted): boolean {
    return way === 'down' && !name.includes('__') && args.includes(this.who);
  }
  // One whose own names say nobody and nowhere is done to whoever what is wanted is about (a blow struck, for a band to
  // be gone).
  private about(link: ChainLink, { args }: Wanted): ChainLink {
    if (link.at || link.whom?.length || Object.keys(link.of ?? {}).length) { return link; }
    return { ...link, whom: args.filter(id => id !== this.who && !id.startsWith('?')) };
  }
  private others(open: readonly Wanted[]): boolean {
    const { module } = this.from;
    // Whom a part names is read off it, and asked first; whether it is so is the world's, solved afresh for each, and
    // had been asked of every part of every rule before it (some 25 ms, each time anybody walked: OR-13587).
    return Bringing.rules(module, open).some(([at]) => ProcessNeeds.parts(module, module.rules![at]!.when)
      .some(p => this.theirs(p) && !this.so(p)));
  }
  private theirs(p: Predicate): boolean {
    const { byId } = EntityIndex.of(this.from.module.entities);
    return ProcessNeeds.reads(p).some(c => !ProcessLinks.ours(c.name)
      && c.args.some(x => x !== this.who && byId.get(x)?.type === 'group'));
  }
  private get who(): string { return this.from.playerActor ?? 'party'; }
  private wanting(w: Wanted): boolean {
    return ProcessLinks.ours(w.name) && ProcessActs.holds(this.from.world, w) === (w.way === 'down');
  }
  // The names this reads: an author's own, and what is so of a thing, held, known or been to. Where anyone is, the
  // hour, and the company's own state (awake, able, weary) are no act's to be led for.
  private static readonly shared = new Set(['state', 'holding', 'carries', 'knows', 'been', 'receipt']);
  private static ours(name: string): boolean { return name.includes('__') || this.shared.has(name); }

  // Every way a want may come to be so.
  private ways(w: Want): ChainLink[] {
    const { module } = this.from, { name, args } = w.call, last = args.at(-1) ?? '';
    const acts = Bringing.done(module, this.who, w.call).flatMap(at => this.bringing(module.actions[at]!, w));
    const rules = Bringing.rules(module, [w.call]).flatMap(([at]) => {
      const rule = module.rules![at]!, asks = this.brings(rule.effects, w) || rule.teaches === last
        ? this.asks(rule.when) : undefined;
      // One that asks nothing more waits for an hour, or for somebody: nothing to be done.
      return asks?.length ? [{ asks }] : [];
    });
    return [...acts, ...rules, ...this.learned(w.call), ...name === 'holding' ? [{ thing: last, asks: [] }] : [],
      ...name === 'been' && !last.startsWith('?') ? [{ at: last, asks: [] }] : []];
  }
  // Where a fact is seen, by anyone.
  private learned({ name, args }: Wanted): ChainLink[] {
    return name !== 'knows' ? [] : (this.from.module.observations ?? [])
      .filter(o => o.teaches === args.at(-1) && o.place && !o.by && !o.against)
      .flatMap(o => { const asks = this.asks(o.when); return asks ? [{ at: o.place, asks }] : []; });
  }
  private bringing(act: Operator, w: Want): ChainLink[] {
    return this.brings(act.success, w) ? this.act(act, this.bound(act, w)) : [];
  }
  // Whom and what an act's own names stand for, where what it does is to be the thing wanted.
  private bound(act: Operator, { call }: Want): Record<string, string> {
    const names = new Set((act.parameters ?? []).map(p => p.name)), who = this.doer(act);
    const made = Bearing.moved(act.success).find(m => m.call.name === call.name && Bringing.meets(call,
      Bringing.free(names, { ...m.call, args: m.call.args.map(x => (x === who ? this.who : x)) })));
    return Object.fromEntries(made?.call.args.flatMap((x, i) => names.has(x) && x !== who && call.args[i]
      && !call.args[i]!.startsWith('?') ? [[x, call.args[i]!]] : []) ?? []);
  }
  private doer(act: Operator): string { return act.parameters?.[0]?.name ?? 'actor'; }
  // An act as a link; none where something it asks not to be so is, or is so already.
  private act(act: Operator, bound: Readonly<Record<string, string>>): ChainLink[] {
    const names = (act.parameters ?? []).map(p => p.name), as: Record<string, string> = {
      ...Object.fromEntries(names.map(n => [n, `?${n}`])), ...bound, [this.doer(act)]: this.who };
    const asks = this.asks(act.requires, as), { at } = ProcessSteps.written(this.from.module, act);
    const by = ProcessNeeds.atoms(this.from.module, act.requires).filter(c => c.name === 'at')
      .map(c => as[c.args[0]!] ?? c.args[0]!).filter(id => id !== this.who);
    const whom = by.filter(id => !id.startsWith('?'));
    return asks ? [{ act: act.id, of: bound, ...at === undefined ? {} : { at }, asks,
      whom: [...new Set([...act.speaker ? [act.speaker] : [], ...whom])],
      ...whom.length < by.length ? { anyone: true as const } : {} }] : [];
  }

  // What a condition asks that is not so: all of these, each by any one of its wants; none where it cannot be led for.
  private asks(p: Predicate | undefined, as: Readonly<Record<string, string>> = {}): Asks | undefined {
    let all: Asks = [];
    for (const part of ProcessNeeds.parts(this.from.module, p)) {
      const one = this.part(part, as);
      if (!one) { return undefined; }
      all = [...all, ...one];
    }
    return all;
  }
  private part(p: Predicate, as: Readonly<Record<string, string>>): Asks | undefined {
    if (p.kind === 'or') {
      const [a, b] = [this.asks(p.left, as), this.asks(p.right, as)];
      // Either side: each of what the one asks with each of what the other does.
      return !a || !b ? a ?? b : a.flatMap(x => b.map(y => [...new Set([...x, ...y])]));
    }
    const reads = ProcessNeeds.reads(p);
    if (!reads.length || !reads.every(c => ProcessLinks.ours(c.name))) { return []; }
    const now = this.said(p, as);
    if (this.so(now)) { return []; }
    const want = this.want(now);
    return want && [[want.key]];
  }
  // Whether it is so now, or cannot be told by itself: a measure of nobody named, or a comparison with somebody only
  // another part names (OR-11771).
  private so(p: Predicate): boolean {
    const asked = ProcessLinks.unnamed(p) ? undefined : ProcessAnswers.alone(p);
    return !asked || this.from.world.test(asked);
  }
  private static unnamed(p: Predicate): boolean {
    return p.kind === 'compare' ? World.variables(p) : p.kind === 'not' ? this.unnamed(p.value)
      : (p.kind === 'and' || p.kind === 'or') && (this.unnamed(p.left) || this.unnamed(p.right));
  }
  private said(p: Predicate, as: Readonly<Record<string, string>>): Predicate {
    return ModuleWriter.conditionCalls(p, c => ({ ...c, args: c.args.map(x => as[x] ?? x) }));
  }
  // What is wanted as it is asked, to be read in its turn. What is asked not to be so is a guard, never led for: an act
  // is not undone to be done again. Nor is a measure told against another.
  private want(p: Predicate): Want | undefined {
    const [call] = p.kind === 'call' ? Bearing.asked(p, 'up') : [];
    const told = p.kind === 'compare' ? this.told(p) : undefined, want = told ?? (call && { key: World.key(call), call });
    if (want && !this.wants.has(want.key) && this.wants.size < ProcessLinks.most) {
      this.wants.set(want.key, []);
      this.left.push(want);
    }
    return want;
  }
  private told(p: Compared): Want | undefined {
    const by = p.left.kind === 'call' && p.right.kind === 'number' ? p
      : { ...p, left: p.right, right: p.left, operator: ProcessLinks.turned[p.operator] };
    if (by.left.kind !== 'call' || by.right.kind !== 'number') { return undefined; }
    const to = by.right.value, way = ProcessLinks.ways[by.operator]
      ?? (this.from.world.number(by.left) < to ? 'up' : 'down');
    return { key: `${World.key(by.left)}${by.operator}${to}`, call: { ...by.left, way },
      told: { operator: by.operator, to } };
  }
  // Which way a measure is to go to be more or less than a number; to be that number, or not, by where it stands.
  private static readonly ways: Partial<Record<Compared['operator'], Way>> = { '>': 'up', '>=': 'up', '<': 'down',
    '<=': 'down' };
  private static readonly turned = { '<': '>', '>=': '<=', '>': '<', '<=': '>=', '==': '==', '!=': '!=' } as const;

  // Whether these changes make a want so: a measure set, only to what it is wanted to be.
  private brings(changes: readonly Change[], w: Want): boolean {
    return !w.told || changes.some(c => c.call.name === w.call.name
      && (c.kind !== 'set' ? Bearing.way(c.kind) === w.call.way
        : c.value.kind !== 'number' || this.meets(c.value.value, w.told!)));
  }
  private meets(n: number, { operator, to }: NonNullable<Want['told']>): boolean {
    switch (operator) {
      case '>=': return n >= to; case '>': return n > to; case '<=': return n <= to; case '<': return n < to;
      case '==': return n === to; default: return n !== to;
    }
  }
}
