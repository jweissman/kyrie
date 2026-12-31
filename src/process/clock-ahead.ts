import { type Call, type Change, type Module, type Predicate, type World, type Way, type WorldRule, type Kept,
  Bearing, KeptReading, ModuleWriter, QueryIndex } from 'kyr-lang';
import { FictionalTime, type Night } from '../time/fictional-time';
import { Bringing } from './bringing';
import { ProcessMemo } from './process-memo';
import { ProcessNeeds } from './process-needs';
import type { ProcessSource } from './process-view';
import { Writers } from './writers';

// The rules that turn something as time goes by, in their module's order, and whether any of them reads the clock.
interface Turning { rules: readonly WorldRule[]; clocked: boolean }
// What is waited for, and the parts of it that time is to turn (ClockAhead.first).
interface Turned { want: Predicate; turned: readonly Predicate[] }
// The rules found not to hold as a world is run on, each with what it read.
type Idle = Map<WorldRule, Kept<boolean>>;

// What time alone brings, nobody doing anything (OR-11706). A story keeps its own count of days (Wrayford's, one more
// at each dawn since the company came; the Lull's week, which turns at midnight), and an aim that waited on that count
// was said to be lost, for only a rule that reads the world's watches was read as waiting for a day. The rules that
// turn what is asked are run on from the world as it stands, hour by hour, in a copy of it that no one is given: no
// story's count is known here, nor what any is called. Nor does time alone move the company or fill its purse: a rule
// that asks where it is asks it of where it stands (OR-11799).
export class ClockAhead {
  // How far ahead is read. What comes later than this is no day to wait for.
  private static readonly days = 14;
  private static readonly hour = 60 / FictionalTime.minutesPerTick;
  static readonly clock: readonly string[] = ['watch', 'hour', 'day'];
  // The first watch from now at which one of these holds; none where none comes to within the days read. turned: the
  // parts of them that time is to turn, where the rest is so already.
  static first(source: ProcessSource, wants: readonly Predicate[], turned = wants, days = this.days):
    number | undefined {
    for (const { at, ahead } of this.hours(source, turned, days)) { if (wants.some(p => ahead.test(p))) { return at; } }
    return undefined;
  }
  // The first watch from now, before another (by), at which any of these holds, each found as `first` finds it: those
  // that the same rules turn, in one run of them, the fewest rules first, and none run past the soonest found. Six
  // ways a story could end, each an act that waits for the hour, had each run its seven hundred rules on for fourteen
  // days: a company's first page at its first inn, eight seconds (OR-13904).
  static soonest(source: ProcessSource, asks: readonly Turned[], by = Infinity): number | undefined {
    const runs: { rules: readonly WorldRule[]; asks: Turned[] }[] = [];
    for (const ask of asks) {
      const { rules, clocked } = this.turning(source, ask.turned);
      const same = runs.find(r => r.rules.length === rules.length && r.rules.every((x, i) => x === rules[i]));
      if (clocked && same) { same.asks.push(ask); } else if (clocked) { runs.push({ rules, asks: [ask] }); }
    }
    let soonest = by;
    for (const run of runs.sort((a, b) => a.rules.length - b.rules.length)) {
      for (const { at, ahead } of this.hours(source, run.asks[0]!.turned, this.days)) {
        if (at >= soonest) { break; }
        if (run.asks.some(({ want }) => ahead.test(want))) { soonest = at; break; }
      }
    }
    return soonest < by ? soonest : undefined;
  }
  // The first watch before another (by) at which all of one of these hold, read no further than that; none where it
  // comes with the first hours of the morning and holds there still: a day or a light waited for is what the night is
  // slept through to, and an hour of the evening is slept through (OR-13924).
  static through(source: ProcessSource, wants: readonly (readonly Predicate[])[], by: number): number | undefined {
    const turned = wants.flat().filter(p => this.turns(source, p));
    const day = 24 * this.hour, now = source.world.number(ModuleWriter.call('watch', 'clock'));
    let since: number | undefined;
    for (const { at, ahead } of this.hours(source, turned, (by - now) / day + 1)) {
      if (at >= by) { return since !== undefined && this.holds(wants, ahead) ? undefined : since; }
      if (since === undefined && this.holds(wants, ahead)) { since = at; }
      if (since !== undefined && !FictionalTime.early(since)) { return since; }
    }
    return since;
  }
  // Whether all of one of these hold.
  private static holds(wants: readonly (readonly Predicate[])[], world: World): boolean {
    return wants.some(ps => ps.every(p => world.test(p)));
  }
  // The first watch of the next day at which all of these hold, the rules run on watch by watch: what a rule does once
  // in a watch, however much is done in it (a level pumped dry), would go at a sixth of its pace by the hour
  // (OR-13050).
  static soon(source: ProcessSource, wants: readonly Predicate[]): number | undefined {
    for (const { at, ahead } of this.hours(source, wants, 1, 1)) { if (wants.every(p => ahead.test(p))) { return at; } }
    return undefined;
  }
  // The first watch within the days from which this holds for a whole day on: what an evening takes and the morning
  // gives back is not taken (a wood that may be gathered in by daylight alone).
  static lasting(source: ProcessSource, want: Predicate, days: number): number | undefined {
    const day = 24 * this.hour, by = source.world.number(ModuleWriter.call('watch', 'clock')) + days * day;
    let since: number | undefined;
    for (const { at, ahead } of this.hours(source, [want], days + 1)) {
      since = ahead.test(want) ? since ?? at : undefined;
      if (since === undefined ? at >= by : at - since >= day) { return since; }
    }
    return undefined;
  }
  // The world as time alone has it at each hour from now (step: or each so many watches), for so many days; none where
  // nothing asked is turned by time.
  private static *hours(source: ProcessSource, turned: readonly Predicate[], days: number, step = this.hour):
    Generator<{ at: number; ahead: World }> {
    const { module, world } = source, { rules, clocked } = this.turning(source, turned);
    if (!clocked) { return; }
    const now = world.number(ModuleWriter.call('watch', 'clock')), night = this.night(world, now);
    const last = now + days * 24 * this.hour;
    const idle: Idle = new Map();
    let ahead = world;
    for (let at = (Math.floor(now / step) + 1) * step; at <= last; at += step) {
      ahead = this.passed(ahead.apply(this.set(module, at, night)), rules, { watches: step, idle });
      yield { at, ahead };
    }
  }
  // Whether a condition waits on a count of days: something it asks beside the rest reads the count, or is brought
  // about by rules alone, every one of which waits on a count itself (the captain sups where she has come, and she
  // comes on the third day). Someone's hours are no count: the innkeeper is behind her bar every morning.
  static dated(module: Module, p: Predicate | undefined, back: readonly string[] = []): boolean {
    return ProcessNeeds.parts(module, p).some(part => part.kind !== 'not'
      && (this.asked(module, part).some(c => this.counts(module, c)) || (part.kind === 'call' && this.due(module, part, back))));
  }
  private static due(module: Module, want: Call, back: readonly string[]): boolean {
    const key = this.key(want);
    return !back.includes(key) && ProcessMemo.of(module, `dated|${key}`, () => {
      const by = this.moving(module, [want], 'up');
      // Nor by an act that names it: one of whoever does it is of someone else.
      const done = Writers.acts(module, [want.name])
        .some(a => a.success.some(c => c.kind === 'assert' && Bringing.meets(c.call, want)));
      return by.length > 0 && !done && by.every(n => this.dated(module, module.rules![n]!.when, [...back, key]));
    });
  }
  // Whether a reading is a count of days: the world's own, or one that a rule adds to by the clock.
  private static counts(module: Module, c: Call): boolean {
    return ['watch', 'day'].includes(c.name) || (!this.clock.includes(c.name) && module.measures.some(m => m.name === c.name)
      && this.moving(module, [c], 'up').some(n => {
        const { when, effects } = module.rules![n]!;
        return effects.some(e => e.kind === 'increase' && e.call.name === c.name)
          && this.asked(module, when).some(x => this.clock.includes(x.name));
      }));
  }
  // The rules that move any of these, by where they stand in their module. One that moves what it finds for itself (an
  // unknown of its own) is left out: it is of whoever is about. Either way, a thing that is one of several at a time (a
  // state) is moved by whatever makes it another: the calf boiled at dawn is wedged in the race no more, and a weary
  // company, the tide at its top, was sent to bed till seven (OR-12095).
  private static moving(module: Module, asked: readonly Call[], way?: Way): number[] {
    const one = way ? new Set<string>() : Bringing.single(module);
    return Bringing.rules(module, asked.map(c => ({ ...c, way,
      args: one.has(c.name) ? [...c.args.slice(0, -1), '?other'] : c.args }))).map(([n]) => n)
      .filter(n => !module.rules![n]!.effects.some(e => e.call.args.some(a => a.startsWith('?'))));
  }
  // Whether time turns anything a condition asks.
  static turns(at: ProcessSource, p: Predicate): boolean { return this.turning(at, [p]).clocked; }
  // An hour's rules, asked again while they write, as the hour's watches ask them; one that did not hold, only once
  // something it read is written.
  private static passed(world: World, rules: readonly WorldRule[], { watches, idle }: { watches: number; idle: Idle }):
    World {
    let next = world;
    for (let watch = 0, was; watch < watches && was !== next; watch++) {
      was = next;
      for (const r of rules) { if (this.fires(next, r, idle)) { next = next.apply(r.effects); } }
    }
    return next;
  }
  private static fires(world: World, rule: WorldRule, idle: Idle): boolean {
    const had = idle.get(rule);
    if (had && KeptReading.holds(world, had)) { return false; }
    const { value, kept } = KeptReading.read(world, () => world.test(rule.when));
    if (value || !kept) { idle.delete(rule); } else { idle.set(rule, kept); }
    return value;
  }
  // The rules that move what these ask, what those rules ask, and so on back; but not back through where the company
  // is or what is in its purse, which every road and every reward of every story moves. One evening of the Lull's had
  // been looked for by four hundred and twenty rules, a circus's fortnight of shows among them, for twenty-five
  // (OR-11799). Nor from what is asked first: a debt to be paid had been looked for by a thousand rules, ten seconds of
  // a first page, for a purse that no hour fills (OR-13420).
  static turning({ module, playerActor: party = 'party' }: Pick<ProcessSource, 'module' | 'playerActor'>,
    wants: readonly Predicate[]): Turning {
    return ProcessMemo.of(module, `turning|${party}|${JSON.stringify(wants)}`, () => {
      const seen = new Set<string>(), picked = new Set<number>();
      let asked = this.timely(party, wants.flatMap(p => this.asked(module, p)));
      while (asked.length) {
        const fresh = asked.filter(c => !seen.has(this.key(c)) && seen.add(this.key(c))
          && !this.clock.includes(c.name));
        const by = this.moving(module, fresh).filter(n => !picked.has(n));
        for (const n of by) { picked.add(n); }
        asked = this.timely(party, by.flatMap(n => [module.rules![n]!.when, ...module.rules![n]!.effects])
          .flatMap(p => this.asked(module, p)));
      }
      return { rules: [...picked].sort((a, b) => a - b).map(n => module.rules![n]!),
        clocked: seen.has('dark()') || this.clock.some(name => seen.has(`${name}(clock)`)) };
    });
  }
  // What time alone may turn: not where the company is, nor what is in its purse.
  private static timely(party: string, asked: readonly Call[]): Call[] {
    return asked.filter(c => !(c.args[0] === party && ['at', 'quantity'].includes(c.name)));
  }
  // What a condition asks, or a change reads, through the conditions its module names; either way.
  private static asked(module: Module, p: Predicate | Change): Call[] {
    const parts = 'call' in p ? [...'value' in p ? [p.value] : [], ...p.when ? [p.when] : []] : [p];
    return parts.flatMap(x => Bearing.asked(x, 'up', name => QueryIndex.of(module, name)))
      .map(({ kind, name, args }) => ({ kind, name, args }));
  }
  private static key(c: Call): string { return `${c.name}(${c.args.map(a => (a.startsWith('?') ? '?' : a)).join()})`; }
  private static set(module: Module, at: number, night: Night): Change[] {
    const read: Record<string, number> = { watch: at, hour: FictionalTime.hour(at), day: FictionalTime.day(at) };
    return [...module.measures.flatMap(m => m.name in read ? [{ kind: 'set' as const,
      call: ModuleWriter.call(m.name, 'clock'), value: ModuleWriter.number(read[m.name]!) }] : []),
    ...module.relations.some(r => r.name === 'dark') ? [{ call: ModuleWriter.call('dark'),
      kind: FictionalTime.dark(at, night) ? 'assert' as const : 'retract' as const }] : []];
  }
  // The night's hours as the world itself has them: how long until dark, by day, and until light, by night.
  private static night(world: World, now: number): Night {
    const [dark, light] = ['untilDark', 'untilLight']
      .map(n => world.measures(n) ? world.number(ModuleWriter.call(n, 'clock')) : 0), { night } = FictionalTime;
    return { falls: dark ? FictionalTime.hour(now + dark) : night.falls,
      lifts: light ? FictionalTime.hour(now + light) : night.lifts };
  }
}
