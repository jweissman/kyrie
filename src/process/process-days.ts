import { type Call, type Change, type Module, type Objective, type Predicate, type Value, type World,
  KyrObjectives } from 'kyr-lang';
import { Bringing } from './bringing';
import { ProcessMemo } from './process-memo';
import { ProcessNeeds } from './process-needs';
import type { ProcessSource } from './process-view';
import { Writers } from './writers';

// Each hour something waits for: a watch, or the measure that keeps it, counted from when its adventure came into the
// world (its own clock reads so many watches less: watch(clock) - 288).
type Hours = readonly { at: number | Call; from: number }[];
// What an act or a rule asks for that waits for an hour, with the hours it could come at.
type Waited = { want: Call; from: Hours }[];

// What makes something so: what it asks for, and an act's own names, which stand for anyone.
interface Maker { act: boolean; asks?: Predicate; own: ReadonlySet<string> }

// The hour before which a process cannot end, where all that would end it wants something of the world that only the
// hour brings about (OR-10722): the Finding is given at the Hearing, which a rule opens at noon on the seventh day, and
// nothing anyone does opens it sooner. Read of what acts require and rules wait for, never of their words. A process
// that only a day ends is ProcessDues' (the house's creditor, who comes whatever is done).
export class ProcessDays {
  // The first such hour, in watches; none where anything could end it sooner, or what waits for the hour is so.
  static of(at: Pick<ProcessSource, 'module' | 'world'>, of: Objective): number | undefined {
    const ways = ProcessMemo.of(at.module, `days|${of.id}`, () => this.read(at.module, KyrObjectives.ending(of)));
    if (!ways?.length || ways.some(w => w.every(x => at.world.test(x.want)))) { return undefined; }
    // Each way by the last hour it waits for; the first of the ways.
    return this.sorted(ways.flatMap(w => this.sorted(w.filter(x => !at.world.test(x.want))
      .flatMap(x => this.sorted(x.from.map(h => this.watch(at.world, h))).slice(0, 1))).slice(-1)))[0];
  }
  private static watch(world: World, h: Hours[number]): number {
    return h.from + (typeof h.at === 'number' ? h.at : world.number(h.at));
  }
  private static sorted(hours: number[]): number[] { return hours.toSorted((x, y) => x - y); }
  // Each act or rule that would end it, by what it wants that waits for an hour; none where one wants nothing that
  // does, or where it could end by what is learned or counted.
  private static read(module: Module, when: Predicate): Waited[] | undefined {
    const parts = ProcessNeeds.parts(module, when), ends = ProcessNeeds.ends(module, when);
    if (parts.some(p => p.kind !== 'not' && p.kind !== 'call')) { return undefined; }
    const ways = ends.flatMap(e => e.kind !== 'call' || e.name === 'knows' ? [[]] : this.makers(module, e)
      .map(m => this.waited(module, m)));
    return ways.every(w => w.length) ? ways : undefined;
  }
  // What an act or a rule asks for that waits for an hour, with the hours the rules that make each so begin at.
  private static waited(module: Module, m: Maker): Waited {
    const wants = ProcessNeeds.parts(module, m.asks).flatMap(p => p.kind === 'call' ? [p] : [])
      .filter(c => c.name !== 'at' && c.args.length && c.args.every(a => !m.own.has(a) && !a.startsWith('?')));
    return wants.flatMap(want => {
      const by = this.makers(module, want), from = by.map(x => x.act ? undefined : this.hour(module, x.asks));
      const hours = from.flatMap(n => n === undefined ? [] : [n]);
      return by.length && hours.length === by.length ? [{ want, from: hours }] : [];
    });
  }
  // The acts and rules that make a thing so, an act's own parameters standing for anyone.
  private static makers(module: Module, want: Call): Maker[] {
    const acts = Writers.acts(module, [want.name]).map(a => ({ act: true, asks: a.requires,
      made: [...a.success, ...a.failure], own: new Set((a.parameters ?? []).map(p => p.name)) }));
    const rules = Writers.rules(module, [want.name]).map(r => ({ act: false, asks: r.when, made: r.effects,
      own: new Set<string>() }));
    return [...acts, ...rules].filter(m => m.made.some(c => this.makes(c, want, m.own)));
  }
  private static makes(c: Change, want: Call, own: ReadonlySet<string>): boolean {
    if (c.kind !== 'assert') { return false; }
    return Bringing.meets({ ...c.call, args: c.call.args.map(x => own.has(x) ? `?${x}` : x) }, want);
  }
  private static hour(module: Module, when: Predicate | undefined): Hours[number] | undefined {
    for (const p of ProcessNeeds.parts(module, when)) {
      const from = p.kind === 'compare' && p.operator === '>=' ? this.clock(p.left) : undefined;
      if (from === undefined || p.kind !== 'compare') { continue; }
      if (p.right.kind === 'number') { return { at: p.right.value, from }; }
      if (p.right.kind === 'call' && p.right.args.every(a => !a.startsWith('?'))) { return { at: p.right, from }; }
    }
    return undefined;
  }
  // How many watches behind the world's the clock it reads is; none where it reads no clock.
  private static clock(v: Value): number | undefined {
    if (v.kind === 'call') { return v.name === 'watch' ? 0 : undefined; }
    return v.kind === 'arith' && v.op === '-' && v.right.kind === 'number' && this.clock(v.left) === 0
      ? v.right.value : undefined;
  }
}
