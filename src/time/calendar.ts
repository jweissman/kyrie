import { SettingPort } from '../ports/setting-port';
import { FictionalTime } from './fictional-time';

// When a campaign begins: a day of a month (1 to 30) of a year of the Sun and Moon.
export interface CalendarStart { year: number; month: number; day: number }

// The reckoning of days in Imbar, Orsino's world, whose annals count the Years of the Sun and Moon. A year is twelve
// months of thirty days, three to a season, beginning with the thaw. A campaign begins on a date; each day after is
// counted from it, turning at midnight. Its names are the setting's, given it (SettingPort: Imbar's are
// data/imbar/calendar.json).
export class Calendar {
  // When a new world's year begins: its year by the world's own draw, and the day the setting begins a life's year on
  // (Imbar's: the last day of summer, so that the year turns into autumn on the first night; OR-447), else the drawn
  // day. The draws are taken in their order either way, so that nothing drawn after them moves.
  static begins(draw: { number(expression: string): number }): CalendarStart {
    const year = 1290 + draw.number('1d40'), month = draw.number('1d12'), day = draw.number('1d30');
    const set = SettingPort.reckoning.begins;
    return set ? { year, month: set.month, day: set.day } : { year, month, day };
  }
  static get months(): { name: string; season: string }[] { return SettingPort.reckoning.months; }
  static date(start: CalendarStart, tick: number): { year: number; month: number; day: number; name: string;
    season: string } {
    const days = Math.floor((8 * 60 + tick * FictionalTime.minutesPerTick) / 1440);
    const from = (start.month - 1) * 30 + (start.day - 1) + days;
    const year = start.year + Math.floor(from / 360), month = Math.floor((from % 360) / 30) + 1, day = (from % 30) + 1;
    return { year, month, day, ...this.months[month - 1]! };
  }
  // "20 Leaffall", for the line above the page.
  static short(start: CalendarStart, tick: number): string {
    const d = this.date(start, tick);
    return `${d.day} ${d.name}`;
  }
  // "Monday, the 20th of Leaffall, in the 1312th year of the Sun and Moon; autumn", for whoever looks closer.
  static long(start: CalendarStart, tick: number): string {
    const d = this.date(start, tick);
    return `${this.weekday(d)}, the ${this.ordinal(d.day)} of ${d.name}, in the ${this.ordinal(d.year)} ${SettingPort.reckoning.era}; `
      + d.season;
  }
  // Imbar keeps a week of seven days, the sennight, in the names the Common tongue gives them, running on across the
  // months (the Lull's friction 11, LUL-11: the Banns at Hessel named weekdays and the Lull kept a sennight, and the
  // calendar had none). The first day of the first year of the Sun and Moon was a Sunday.
  static get weekdays(): string[] { return SettingPort.reckoning.weekdays; }
  static weekday(d: { year: number; month: number; day: number }): string {
    const days = this.weekdays;
    return days[((d.year - 1) * 360 + (d.month - 1) * 30 + d.day - 1) % days.length]!;
  }
  static ordinal(n: number): string {
    const tens = n % 100, ones = n % 10;
    return `${n}${tens > 10 && tens < 14 ? 'th' : ones === 1 ? 'st' : ones === 2 ? 'nd' : ones === 3 ? 'rd' : 'th'}`;
  }
}
