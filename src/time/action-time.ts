import { type Operator, type World, ModuleWriter, Transitions } from 'kyr-lang';
import { FictionalTime } from './fictional-time';

// How long an action takes here and now: a fixed number of ticks, or a measure such as a passage's travel time. Read
// from its transition's time (Transitions.takes, lang5-1201: said in Kyr and carried by the transition), never from the
// fields of the Operator it was written in.
export class ActionTime {
  static of(action: Operator, world: World): number {
    const takes = Transitions.takes(action);
    if (takes.until) { return FictionalTime.untilHour(world.number(ModuleWriter.call('watch', 'clock')), takes.until); }
    return takes.duration ? Math.max(1, world.number(takes.duration)) : takes.watches;
  }
  // The same in minutes, for whoever spends minutes as well as watches (the one who plays): an action that says its
  // minutes (Time 2 minutes), a way walked in minutes (taking 3 minutes), or its watches, ten minutes each.
  // A company goes at its slowest member's speed, and at half that when it is laden (see Burden): a way takes it so
  // much longer.
  static minutes(action: Operator, world: World): number {
    const takes = Transitions.takes(action);
    if (takes.minutes !== undefined) { return takes.minutes; }
    const d = takes.duration, walked = d?.kind === 'call' && d.name === 'travelTime';
    const pace = walked ? (this.laden(action, world) ? 2 : 1) * this.slowest(action, world) : 1;
    if (walked && world.measures('travelMinutes')) {
      const minutes = world.number(ModuleWriter.call('travelMinutes', ...d.args));
      if (minutes > 0) { return Math.round(pace * minutes); }
    }
    return Math.round(pace * 10 * this.of(action, world));
  }
  // The same, were it begun at a watch still to come: one that lasts till an hour of the clock (a night's sleep, till
  // seven, or eight hours by day) is as long as it is from there; any other, as long as it is now.
  static begun(action: Operator, world: World, at: number): number {
    const { until } = Transitions.takes(action);
    const watches = this.morning(action) ? FictionalTime.untilMorning(at) : until && FictionalTime.untilHour(at, until);
    return watches ? FictionalTime.minutesPerTick * watches : this.minutes(action, world);
  }
  // A passage's own minutes, walked at a member's own pace, as going by it spends them: its minutes where it says them
  // (a step into a shop, one), else its watches, ten minutes each. The town's walks and the map had counted every step
  // as ten, and said twenty minutes to the place next door (round 7, the register's NM-09).
  static passage(world: World, passage: string): number {
    const minutes = world.measures('travelMinutes') ? world.number(ModuleWriter.call('travelMinutes', passage)) : 0;
    return minutes > 0 ? minutes : 10 * Math.max(1, world.number(ModuleWriter.call('travelTime', passage)));
  }
  // How many times as long its slowest member takes (speed, in hundredths of their own; unset is their own).
  private static slowest(action: Operator, world: World): number {
    if (!action.actor || !world.measures('speed')) { return 1; }
    const speeds = world.relatedTo('memberOf', action.actor)
      .map(f => world.number(ModuleWriter.call('speed', f.args[0]!))).filter(s => s > 0);
    return speeds.length ? 100 / Math.min(...speeds) : 1;
  }
  private static laden(action: Operator, world: World): boolean {
    return !!action.actor && world.module.queries.some(q => q.name === 'laden')
      && world.test(ModuleWriter.call('laden', action.actor));
  }
  // Whether it lasts until morning (a night's camp): the one act whose time its words say ("Make camp and sleep").
  static morning(action: Operator): boolean {
    return action.duration?.kind === 'call' && action.duration.name === 'untilMorning';
  }
  // A sleep that lasts until morning says when it will end: at seven, or eight hours on, by day.
  // The hour only, or with "tomorrow" if it ends on the next day ("3:00 p.m. on day 2" was said of a camp made in the
  // morning: play 11).
  static until(action: Operator, minutes: number, world?: World): { until?: string } {
    if (!this.morning(action) || !world) { return {}; }
    const now = world.number(ModuleWriter.call('watch', 'clock')), end = now + Math.round(minutes / 10);
    const [today, time] = [FictionalTime.at(now).split(', ')[0], FictionalTime.at(end).split(', ')];
    return { until: time[0] === today ? time[1]! : `${time[1]!} tomorrow` };
  }
}
