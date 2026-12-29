import { FictionalTime } from '../time';
import type { Act, Screen } from '../presentation/screen-types';

// What the company's light will not last through, said beside it (CO-12: a search burned out a torch and then a
// candle with no word before, though a search the light gives out on is not made). An act as long as the minutes
// the flame has left, or longer, says so, and is asked before; it is not barred, for another light may be lit. Said as
// the light giving out, never as a trap: "Search here" in the rats' nest had been marked danger and trap, "It could go
// wrong", and what came was the torch guttering (cold play 3, CL-16). What is done in a minute or two is not asked
// twice in a light's last minutes: the page has told of them already (LightWaning).
export class LightLeft {
  static warned(acts: Act[], flame: Screen['expedition']['flame']): Act[] {
    if (flame?.left === undefined) { return acts; }
    const left = flame.left, name = LightLeft.names[flame.kind], long = Math.max(left, FictionalTime.minutesPerTick);
    return acts.map(a => a.minutes !== undefined && a.minutes >= long && !a.disabled
      ? { ...a, gutters: LightLeft.said(name, left), about: `${a.about ? `${a.about} ` : ''}${LightLeft.said(name, left)}` }
      : { ...a, ...a.children ? { children: LightLeft.warned(a.children, flame) } : {} });
  }
  private static said(name: string, left: number): string { return `${name} has ${FictionalTime.about(left)} left: it will give out first.`; }
  private static readonly names: Record<NonNullable<Screen['expedition']['flame']>['kind'], string> = {
    lantern: 'The lantern', torch: 'The torch', candle: 'The candle', conjured: 'The conjured light' };
}
