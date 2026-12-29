// The hours night falls and lifts, 0 to 23: from falls in the evening until lifts in the morning.
export interface Night { falls: number; lifts: number }
export class FictionalTime {
  static readonly minutesPerTick = 10;
  // The clock at a watch, and the minutes spent since it began (small things take minutes, not watches).
  static at(tick: number, past = 0): string {
    const minutes = 8 * 60 + tick * this.minutesPerTick + past;
    const day = Math.floor(minutes / 1440) + 1, hour = Math.floor(minutes / 60) % 24;
    return `Day ${day}, ${hour % 12 || 12}:${String(minutes % 60).padStart(2, '0')} ${hour < 12 ? 'a.m.' : 'p.m.'}`;
  }
  // The hour of the day, 0 to 23, and the day since the company came (1, 2…).
  static hour(tick: number): number { return Math.floor((8 * 60 + tick * this.minutesPerTick) / 60) % 24; }
  static day(tick: number): number { return Math.floor((8 * 60 + tick * this.minutesPerTick) / 1440) + 1; }
  // The night it is, or the one to come or just gone: the night that falls on day n is night n, from noon that day
  // until noon the next, so its small hours are its own and not the next day's (Liberty of the Ice's 6: "the second
  // night" was written as the third day's small hours, which are the second night's). The first morning is night 0.
  static nightOf(tick: number): number { return Math.floor((tick * this.minutesPerTick - 4 * 60) / 1440) + 1; }
  // Night, for the world: from nine in the evening until six in the morning, unless a campaign keeps its own (A Winter
  // in Carth's February in the north is dark from five until seven: its friction 1; the Liberty of the Ice's winter
  // fair is dusk at four).
  static readonly night: Night = { falls: 21, lifts: 6 };
  // No night at all, for a campaign that keeps none (a sealed station's: "night": "none", BX-01's L3).
  static readonly none: Night = { falls: 24, lifts: 0 };
  // Hours a night can keep: it falls in the afternoon or evening and lifts in the small hours or the morning; or none.
  static keeps(night: Night | 'none'): boolean {
    if (night === 'none') { return true; }
    return Number.isInteger(night.falls) && Number.isInteger(night.lifts) && night.falls >= 12 && night.falls <= 23
      && night.lifts >= 0 && night.lifts < 12;
  }
  static dark(tick: number, night: Night = this.night): boolean {
    const hour = Math.floor((8 * 60 + tick * this.minutesPerTick) / 60) % 24;
    return hour >= night.falls || hour < night.lifts;
  }
  // The first hours of the morning, while the dew is on the grass and shadows are long.
  static early(tick: number): boolean {
    const hour = Math.floor((8 * 60 + tick * this.minutesPerTick) / 60) % 24;
    return hour >= 5 && hour < 9;
  }
  // The part of the day, as people say it.
  static part(tick: number): string {
    const hour = Math.floor((8 * 60 + tick * this.minutesPerTick) / 60) % 24;
    return hour < 5 ? 'night' : hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : hour < 21 ? 'evening' : 'night';
  }
  // What a wait in which nothing came has to tell: the part of the day it has come to ("Time passes." had said
  // nothing, six times in a wanderer's hour).
  static waited(from: number, to: number): string {
    const was = this.part(from), now = this.part(to);
    return was === now ? `It is still ${now}.` : `It is ${now} now.`;
  }
  // Watches from this one until first light (six in the morning), while it is dark.
  static untilLight(tick: number, night: Night = this.night): number {
    if (!this.dark(tick, night)) { return 0; }
    const minutes = (8 * 60 + tick * this.minutesPerTick) % 1440;
    return Math.ceil(((night.lifts * 60 - minutes + 1440) % 1440) / this.minutesPerTick);
  }
  // Watches of a night's sleep from this one: until seven in the morning when that is six to eighteen hours off
  // (a bed taken in the afternoon or the small hours), otherwise eight hours.
  static untilMorning(tick: number): number {
    const minutes = (8 * 60 + tick * this.minutesPerTick) % 1440, wake = (7 * 60 - minutes + 1440) % 1440;
    return Math.ceil((wake >= 360 && wake <= 1080 ? wake : 480) / this.minutesPerTick);
  }
  // Watches from this one until dark (nine in the evening), while it is light.
  static untilDark(tick: number, night: Night = this.night): number {
    if (this.dark(tick, night) || night.falls >= 24) { return 0; }
    const minutes = (8 * 60 + tick * this.minutesPerTick) % 1440;
    return Math.ceil((night.falls * 60 - minutes) / this.minutesPerTick);
  }
  // Watches until an hour of the clock: the next time it comes round, or that hour of a day (day 1 the first), and at
  // least one (WPC-10's `Time until hour 19`).
  static untilHour(tick: number, at: { hour: number; day?: number }): number {
    const now = 8 * 60 + tick * this.minutesPerTick;
    let then = at.day ? (at.day - 1) * 1440 + at.hour * 60 : Math.floor(now / 1440) * 1440 + at.hour * 60;
    if (!at.day && then <= now) { then += 1440; }
    return Math.max(1, Math.ceil((then - now) / this.minutesPerTick));
  }
  // Watches until the day next turns: first light, midday, evening or dark (six, twelve, six and nine o'clock).
  static untilTurn(tick: number): number {
    const minutes = (8 * 60 + tick * this.minutesPerTick) % 1440;
    const next = [6, 12, 18, 21, 30].map(h => h * 60).find(m => m > minutes)!;
    return Math.ceil((next - minutes) / this.minutesPerTick);
  }
  static duration(ticks: number, past = 0): string {
    const minutes = ticks * this.minutesPerTick + past;
    return minutes >= 60 ? `${Math.floor(minutes / 60)}h${minutes % 60 ? ` ${minutes % 60}m` : ''}` : `${minutes} min`;
  }
  // A length of time as it is said: "an hour", "40 minutes", "an hour and 20 minutes", "3 hours".
  static spoken(ticks: number): string {
    const minutes = ticks * this.minutesPerTick, h = Math.floor(minutes / 60), m = minutes % 60;
    const hours = h === 1 ? 'an hour' : `${h} hours`;
    return !h ? `${m} minutes` : m ? `${hours} and ${m} minutes` : hours;
  }
  // So many minutes as anyone would judge them: to the nearest ten, and under ten "a few minutes".
  static about(minutes: number): string {
    return minutes < this.minutesPerTick ? 'a few minutes' : this.spoken(Math.round(minutes / this.minutesPerTick));
  }
  // Time of day for prose: "11:20 a.m.", or "11:20 a.m. on day 2" after the first day.
  static clock(tick: number): string {
    const [day, time] = this.at(tick).split(', ');
    return day === 'Day 1' ? time! : `${time!} on ${day!.toLowerCase()}`;
  }
  static prose(text: string): string {
    return text.replace(/\b(?:at )?about watch (\d+)/gi, (_, n: string) => `about ${this.clock(Number(n))}`)
      .replace(/\bwatch (\d+)/gi, (_, n: string) => this.at(Number(n)))
      .replace(/at the thirtieth watch/gi, `at ${this.at(30)}`).replace(/([ap]\.m\.)\./g, '$1');
  }
}
