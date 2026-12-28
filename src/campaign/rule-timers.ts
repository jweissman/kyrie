import { KeyedReads, Stamps, World, WorldReads, type Call, type Predicate, type Value, type WorldRule,
  type Module } from 'kyr-lang';
import type { Held } from './rule-holds';

type Compare = Extract<Predicate, { kind: 'compare' }>;
type Operator = Compare['operator'];
// When a rule held idle on the clock may hold (OR-2071): a reading of the clock (watch(clock), hour(clock),
// untilLight(clock), any measure of the clock) compared, as a part of its condition, with what that part's other side
// comes to. A rule that holds nowhere, and would be held on that reading, holds at a later watch only where the
// reading has come to where that other side wants it, or something else it reads has been written: of each binding of
// the rest of its condition, the other side's value, and of those the first the reading reaches (meal: eats(?g) and
// watch(clock) >= nextMeal(?g), held to the watch of the soonest meal; a closed part, watch(clock) >= 30, to the
// thirtieth). So it is held on everything else it reads, and on that: woken by the clock's tick only when the reading
// has come to it (when), not by every watch's (hunger, meal, weariness and ambition_advances had been a sixth of the
// golden walk's rules solved, every watch for each; and some seventy rules a watch woken by the clock to fail again).
// Exact in either direction the reading goes: at any reading the part holds of a binding just where the other side
// says, whatever came before it (a placement's watches caught up from the first: CampaignTick.caughtUp).
// The reading (its measure's name and key) and what it waits for: the reading op one of these values.
export interface Timer { name: string; key: string; op: Operator; values: readonly number[] }
type Held2 = Partial<Held> | undefined;
interface Reading {
  part: Predicate; at: { call: Call; operator: Operator; other: Value }; key: string; rest: Predicate[];
  rereads: boolean;
}
export class RuleTimers {
  private static readonly flipped: Record<Operator, Operator> = { '>=': '<=', '<=': '>=', '>': '<', '<': '>',
    '==': '==', '!=': '!=' };
  // A held rule's keys with its clock's reading taken out, and when that reading lets it hold; none where it is not
  // held on a reading of the clock it reads only in one part (as compared there), or compares it as != .
  static of(rule: WorldRule, world: World, held: Held2): { reads: string[]; timer: Timer } | undefined {
    if (!held?.reads) { return undefined; }
    for (const { part, at, key, rest, rereads } of this.readings(rule, world)) {
      if (!held.reads.includes(key)) { continue; }
      const other = at.other;
      if (held.part !== part && (held.part || !World.variables(rule.when) || rereads)) { return undefined; }
      if (held.part === part) {
        const values = [world.number(other, {})];
        const timer = { name: at.call.name, key: World.key(at.call), op: at.operator, values };
        return { reads: held.reads.filter(k => k !== key), timer };
      }
      // The values are what the rest of the condition gives, so it is held on what that read too: a meal found idle
      // before the clock came to it, with no ration in hand, was held to no watch at all, and on nothing a ration
      // bought writes (OR-7793's fixed point asked it there; the solve had stopped at the clock, unread past it).
      const solved = WorldReads.apart(() => [...world.solve(this.joined(rule, part, rest), {})]
        .map(b => world.number(other, b)));
      const also = KeyedReads.read(solved) ?? this.reads(world, [...rest, other]);
      const timer = { name: at.call.name, key: World.key(at.call), op: at.operator, values: solved.value };
      return { reads: [...new Set([...held.reads, ...also])].filter(k => k !== key), timer };
    }
    return undefined;
  }
  // A rule's parts that read the clock as compared (not as !=), each with its key, the rest of the condition and
  // whether the rest (or the other side) reads that reading too: of the rule's shape and its module alone, so made once
  // a rule and module (OR-4881: every rule held again had been taken apart, and each comparison written out to be
  // searched, as it was held).
  private static readonly clocked = new WeakMap<Module, WeakMap<WorldRule, Reading[]>>();
  private static readings(rule: WorldRule, world: World): Reading[] {
    let by = this.clocked.get(world.module);
    if (!by) { by = new WeakMap(); this.clocked.set(world.module, by); }
    let readings = by.get(rule);
    if (!readings) {
      const parts = this.conjuncts(rule.when);
      readings = parts.flatMap(part => {
        const at = this.read(world, part);
        if (!at || at.operator === '!=') { return []; }
        const key = Stamps.key(at.call.name, 'clock'), rest = parts.filter(p => p !== part);
        // A query's reads are filed by name alone (KeyedReads.of): one that reads the clock rereads it too (the
        // messenger who comes in the last watch of a night was held to the watch her road let her, and never asked).
        const read = this.reads(world, [...rest, at.other]);
        return [{ part, at, key, rest, rereads: read.includes(key) || read.includes(at.call.name) }];
      });
      by.set(rule, readings);
    }
    return readings;
  }
  // Whether a rule held to the clock may hold now: its reading come to where it waits for one of its values.
  static due(timer: Timer | undefined, world: World): boolean {
    if (!timer) { return false; }
    const v = world.held(timer.name)[1]?.get(timer.key)?.value ?? 0, { op, values } = timer;
    return values.some(x => op === '>=' ? v >= x : op === '>' ? v > x : op === '<=' ? v <= x : op === '<' ? v < x
      : v === x);
  }
  // A reading of the clock compared, read as "the reading <operator> the other side".
  private static read(world: World, part: Predicate): { call: Call; operator: Operator; other: Value } | undefined {
    if (part.kind !== 'compare') { return undefined; }
    if (this.clock(world, part.left) && !this.mentions(part.right, part.left.name)) {
      return { call: part.left, operator: part.operator, other: part.right };
    }
    if (this.clock(world, part.right) && !this.mentions(part.left, part.right.name)) {
      return { call: part.right, operator: this.flipped[part.operator], other: part.left };
    }
    return undefined;
  }
  private static clock(world: World, v: Value): v is Call {
    return v.kind === 'call' && v.args.length === 1 && v.args[0] === 'clock' && world.measures(v.name);
  }
  private static mentions(v: Value, name: string): boolean { return JSON.stringify(v).includes(`"name":"${name}"`); }
  private static reads(world: World, parts: (Predicate | Value)[]): string[] {
    return parts.flatMap(p => KeyedReads.of(world.module, p));
  }
  // The rest of a rule's condition, once a rule and the part it is held to (so that what the world keeps of asking a
  // condition is kept for it).
  private static readonly rests = new WeakMap<WorldRule, { part: Predicate; rest: Predicate }>();
  private static joined(rule: WorldRule, part: Predicate, parts: Predicate[]): Predicate {
    const had = this.rests.get(rule);
    if (had?.part === part) { return had.rest; }
    const rest = parts.reduce((left, right) => ({ kind: 'and', left, right }), { kind: 'boolean', value: true } as Predicate);
    this.rests.set(rule, { part, rest });
    return rest;
  }
  private static conjuncts(p: Predicate): Predicate[] {
    return p.kind === 'and' ? [...this.conjuncts(p.left), ...this.conjuncts(p.right)] : [p];
  }
}
