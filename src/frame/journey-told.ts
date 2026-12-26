import type { Frame } from '../creation/protocol';
import type { Screen } from '../presentation/screen-types';
import { Marks } from '../presentation/marks';
import { Words } from '../presentation/words';
import { FictionalTime } from '../time';

// What a journey would cost, told before it is set out on, once for every dress (OR-11912: the painted map's card had
// said when the company would come there and that they would go hungry, and the Spectrum's map only how long).
export class JourneyTold {
  // A ration at each mealtime the way passes, a day apart.
  private static readonly day = 144;
  static meals(screen: Pick<Screen, 'elapsed' | 'expedition'>, minutes: number): number {
    const e = screen.expedition, arrive = screen.elapsed + minutes / FictionalTime.minutesPerTick;
    return e.mealAt === undefined || arrive < e.mealAt ? 0 : 1 + Math.floor((arrive - e.mealAt) / this.day);
  }
  // When the company would come there, set out now: the hour, and the day if not today.
  static when(screen: Pick<Screen, 'elapsed'>, minutes: number): string {
    const [day, time] = FictionalTime.at(screen.elapsed, minutes).split(', ');
    const today = FictionalTime.at(screen.elapsed).split(', ')[0];
    return `${time}${day === today ? '' : `, ${day!.toLowerCase()}`}`;
  }
  // The rations it would eat of those carried.
  static food(screen: Pick<Screen, 'elapsed' | 'expedition'>, minutes: number): string | undefined {
    const meals = this.meals(screen, minutes);
    return meals ? `${Words.many(meals, 'ration')} of the ${screen.expedition.rations} you carry` : undefined;
  }
  // What would go wrong on the way: dark, hunger, weariness.
  static warnings(screen: Pick<Screen, 'elapsed' | 'expedition'>, minutes: number): string[] {
    const e = screen.expedition;
    return [...Marks.journey(screen.elapsed, minutes) ? ['You would come there after dark.'] : [],
      ...this.meals(screen, minutes) > e.rations ? ['You have not food enough for the way, and would go hungry.'] : [],
      ...e.weary ? ['You are weary, and would go on without sleep.'] : []];
  }
  // The same in sentences, for a dress that sets out no facts: when they would come there, and what the way would cost
  // of the company's food and rest (the owner's play of 10 November: travel said nothing of either).
  static line(screen: Pick<Screen, 'elapsed' | 'expedition'>, minutes: number): string {
    const dark = Marks.journey(screen.elapsed, minutes) ? ', after dark' : '';
    return [`You would come there about ${`${this.when(screen, minutes)}${dark}`.replace(/\.$/, '')}.`,
      this.provision(screen, minutes)].filter(Boolean).join(' ');
  }
  static provision(screen: Pick<Screen, 'elapsed' | 'expedition'>, minutes: number): string {
    const e = screen.expedition, meals = this.meals(screen, minutes), rations = meals === 1 ? 'a ration' : `${meals} rations`;
    const eat = !meals ? '' : e.rations >= meals ? `You would eat ${rations} on the way, of the ${e.rations} you carry.`
      : `You would need ${rations} on the way, and carry ${e.rations || 'none'}: you would go hungry.`;
    return [eat, e.weary ? 'You are weary, and would go on without sleep.' : ''].filter(Boolean).join(' ');
  }
  // A journey the company set out on and was stopped in the way of.
  static stopped(travel: Frame['travel']): string | undefined {
    return travel && !travel.arrived ? `On the way to ${travel.to}: ${travel.stopped ?? 'the journey stops here'}.`
      : undefined;
  }
}
