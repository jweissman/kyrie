import { type Objective, type Operator, type Predicate, type Wanted, Bearing, KyrObjectives,
  ModuleWriter, QueryIndex } from 'kyr-lang';
import { Bringing } from './bringing';
import { ClockAhead } from './clock-ahead';
import { Handing } from './handing';
import { ProcessMemo } from './process-memo';
import { ProcessNeeds } from './process-needs';
import type { ProcessSource } from './process-view';
import { Writers } from './writers';

// What would end a process, each part of its condition by itself; the acts that bring one of them about; and whether
// every one of those waits on a count of days too.
interface Ends { of: readonly Predicate[]; acts: readonly Operator[]; dated: boolean }

// When a process comes to its end, or to an act that would end it, by nothing but time (OR-11706), its days counted by
// whatever measure its story keeps. "The lord's captain comes at dusk on the third day" is ended by a rule that reads
// the city's own days, and the Working Day waits for an evening to lie down in: with nothing to do for either, the page
// had said that what it waits on is still to be found. Truth, as the rest of a process is; what is said of it is the
// player's. ProcessDays says the stricter thing, that nothing can end it sooner.
export class ProcessAhead {
  static of(at: ProcessSource, of: Objective): number | undefined {
    const ends = this.ending(at, of);
    const alone = this.alone(at, ends);
    return this.allowed(at, ends, alone) ?? alone;
  }
  private static ending(at: ProcessSource, of: Objective): Ends {
    return ProcessMemo.of(at.module, `ends|${of.id}|${at.playerActor}`, () => this.ends(at, KyrObjectives.ending(of)));
  }
  // Taken from the company by time alone within the day, and not given back with the next: what it is held by comes to
  // hold no longer, with nobody doing anything (OR-12210: what presses comes before a sale).
  static lost(at: ProcessSource, of: Objective): number | undefined {
    return ClockAhead.lasting(at, { kind: 'not', value: of.when }, 1);
  }
  // The first watch before another (by) at which its end, or an act that would end it, comes by nothing but time: what
  // a sleep that lasts till then goes through (OR-13924). Asked of the acts wherever they are done, for a bed is slept
  // in away from there; none where one can be done now, but for the walk there.
  static through(at: ProcessSource, of: Objective, by: number): number | undefined {
    const ends = this.ending(at, of), party = at.playerActor ?? 'party';
    const acts = this.done(at, ends).map(as => ProcessNeeds.parts(at.module, as)
      .filter(p => !(p.kind === 'call' && p.name === 'at' && p.args[0] === party)));
    if (acts.some(parts => parts.every(p => at.world.test(p)))) { return undefined; }
    const alone = ends.dated ? ends.of.filter(p => ClockAhead.turns(at, p)).map(p => [p]) : [];
    return ClockAhead.through(at,
      [...acts.filter(parts => this.timed(at, parts.filter(p => !at.world.test(p)))), ...alone], by);
  }
  // Ended by time alone; none where an act that waits for no day would end it too (a gate to be mended before the
  // spring tide: the tide is no day to wait for).
  private static alone(at: ProcessSource, ends: Ends): number | undefined {
    return ends.dated ? ClockAhead.first(at, ends.of.filter(p => ClockAhead.turns(at, p))) : undefined;
  }
  // An act that would end it, or bring its end nearer, done where the company stands but for the hour; never for
  // someone who is not there yet, whose hours the company may not know. by: none that comes no sooner than this.
  // Nor for anything where one of them can be done now: whoever is met by asking them any of forty things is met this
  // minute, and each of six things not to be asked yet had been looked for through a fortnight, twenty seconds of a
  // step into the inn (OR-14010).
  private static allowed(at: ProcessSource, ends: Ends, by: number | undefined): number | undefined {
    const acts = this.done(at, ends);
    if (acts.some(want => at.world.test(want))) { return undefined; }
    return ClockAhead.soonest(at, acts.flatMap(want => {
      const turned = ProcessNeeds.parts(at.module, want).filter(p => !at.world.test(p));
      return turned.length && this.timed(at, turned) ? [{ want, turned }] : [];
    }), by);
  }
  // What each act that would end it asks, done by the company, and where it stands.
  private static done(at: ProcessSource, ends: Ends): Predicate[] {
    const party = at.playerActor ?? 'party', here = at.world.one('at', party);
    return !here ? [] : ends.acts.flatMap(a => {
      const names = (a.parameters ?? []).map(p => p.name), [who, site] = names;
      if (!a.requires || !who || names.length > 2 || (site !== undefined && site !== 'site')) { return []; }
      return [ModuleWriter.conditionCalls(a.requires, c => ({ ...c,
        args: c.args.map(x => (x === who ? party : x === site ? here : x)) }))];
    });
  }
  // Whether these wait for the hour and no more.
  private static timed(at: ProcessSource, not: readonly Predicate[]): boolean {
    return not.every(p => ClockAhead.turns(at, p) && !ProcessNeeds.reads(p).some(c => c.name === 'at'));
  }
  private static ends({ module, playerActor }: ProcessSource, when: Predicate): Ends {
    const of = [...ProcessNeeds.ends(module, when), ...ProcessNeeds.parts(module, when)
      .flatMap((p): Predicate[] => p.kind === 'compare' ? [{ kind: 'not', value: p }] : [])];
    const wanted = of.flatMap((p): Wanted[] => Bearing.asked(p, 'up', name => QueryIndex.of(module, name)));
    const acts = Writers.acts(module, Handing.behind(wanted.map(w => w.name)))
      .filter(a => this.brings(a, wanted, playerActor ?? 'party'));
    return { of, acts, dated: of.length > 0 && acts.every(a => ClockAhead.dated(module, a.requires)
      || (!!a.speaker && ClockAhead.dated(module, ModuleWriter.call('at', a.speaker, '?where')))) };
  }
  // Whether an act, done by the one who plays, brings any of these about: one that names what it does so to.
  private static brings(act: Operator, wanted: readonly Wanted[], party: string): boolean {
    const [who, ...rest] = (act.parameters ?? []).map(p => p.name), others = new Set(rest);
    return Handing.with(Bearing.moved(act.success)).some(m => {
      const call = Bringing.free(others, { ...m.call, args: m.call.args.map(x => (x === who ? party : x)) });
      return Bringing.named(call) && wanted.some(w => Bringing.meets(call, w) && Bearing.with(w, m));
    });
  }
}
