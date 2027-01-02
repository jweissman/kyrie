import type { Point } from 'kyr-cartographer';
import { HallClock } from '../../../src/survival/hall-clock';
import { HallFilmed } from './hall-filmed';
import { HallPlay } from './hall-play';
import { HallStrip } from './hall-strip';
import type { Film } from './hall-told';

// One moving picture of something that can be chosen (DR-725), in small: the hall's own play of a film in place of a
// run. Each picture of it is drawn once and kept (HallStrip), from its most telling moment on and round to it again,
// and it plays from those while the rest are still being drawn. One who asks for less motion has that moment alone.
export class HallReel {
  // The longest step of a play at once, in milliseconds. How many pictures there are to a second, at the most and at
  // the fewest: where there is no room for the fewest, they are smaller instead. And how many it has before it begins.
  private static readonly is = { step: 40, most: 15, least: 12, ahead: 4 } as const;
  // What all the films of a level may weigh together, in millions of bytes.
  private static readonly weighs = 40;
  readonly canvas = document.createElement('canvas');
  readonly play: HallPlay;
  private readonly filmed: HallFilmed;
  private readonly strip = new HallStrip();
  private film?: Film | undefined;
  private still = false;
  // How many pictures there are of it, how many to a second, and with which it begins; and how many have been drawn.
  private many = 0;
  private rate = 1;
  private from = 0;
  private made = 0;
  // How many have been shown since the first, and for how long the last of them.
  private gone = 0;
  private since = 0;
  constructor(hall: HallPlay) {
    this.filmed = new HallFilmed(hall.calling);
    this.play = new HallPlay(this.filmed, hall.room, hall);
  }
  shows(film: Film, still: boolean): void {
    [this.film, this.still, this.filmed.all] = [film, still, film.all];
    [this.many, this.made, this.gone, this.since] = [0, 0, 0, 0];
  }
  // How many pictures it can go on by until it has to wait; whether it goes; and whether there is no more to draw.
  get ahead(): number { return this.made - this.gone - 1; }
  get goes(): boolean { return this.made >= Math.min(HallReel.is.ahead, this.many || Infinity); }
  get done(): boolean { return !this.film || (this.many > 0 && this.made >= (this.still ? 1 : this.many)); }
  get begun(): boolean { return this.made > 0; }
  get every(): number { return 1 / this.rate; }
  get weighs(): number { return this.strip.weighs; }
  // The next picture to be drawn of it: its size, how many of its points there are to a square, and how many of the
  // canvas's to one of the page's. Nothing, where there is nothing to draw, or nowhere yet.
  next(points: number): { size: [number, number]; scale: number; points: number; dots: [number, number] } | undefined {
    const { canvas: { clientWidth: wide, clientHeight: tall }, film } = this;
    if (!film || this.done || !wide) { return undefined; }
    const fits = this.fits(film, wide * tall * points * points), less = points * fits;
    const dots: [number, number] = [Math.round(wide * less), Math.round(tall * less)];
    if (!this.many) { this.lays(film, dots); }
    this.comes();
    return { size: [wide, tall], scale: wide / film.across, points: less, dots };
  }
  // How many pictures to a second there is room for; and how much smaller each is, where that is too few.
  private fits({ all, share }: Film, dots: number): number {
    const { most, least } = HallReel.is, room = HallReel.weighs * 1e6 * share / (dots * 4);
    const rate = room * HallClock.ticks / all.length;
    this.rate = this.many ? this.rate : Math.max(least, Math.min(most, rate));
    return Math.min(1, Math.sqrt(rate / this.rate));
  }
  private lays({ all, tells }: Film, dots: [number, number]): void {
    this.many = Math.max(1, Math.floor(all.length * this.rate / HallClock.ticks));
    this.from = Math.min(this.many - 1, Math.round(tells * this.rate / HallClock.ticks));
    this.strip.lays(this.still ? 1 : this.many, dots);
  }
  // The play of it is brought to the moment of the next picture.
  private comes(): void {
    const { from, made, many, rate, film } = this, n = (from + made) % many;
    if (!made || !n) {
      this.play.opens('');
      this.play.walk.at = [...film!.all[0]!.at];
    }
    for (let left = (made ? n && 1 : n) * 1000 / rate; left > 0; left -= HallReel.is.step) {
      this.steps(Math.min(left, HallReel.is.step));
    }
  }
  private steps(ms: number): void {
    const { filmed, filmed: { heading }, play } = this, went = heading && Math.hypot(...heading) * HallClock.ticks;
    // No faster than they go in the film.
    if (filmed.you && went) { filmed.you = { ...filmed.you, pace: went }; }
    play.on(ms, { asked: [], ...heading && { heading } });
  }
  // It has been drawn.
  keeps(from: HTMLCanvasElement): void {
    this.strip.keeps(from, this.made++);
    if (this.made === 1) { this.strip.shows(0, this.canvas); }
  }
  // So many milliseconds go by of whatever there is of it.
  plays(ms: number): void {
    const { every, many, made, still } = this;
    if (still || !this.goes) { return; }
    this.since += ms / 1000;
    const due = Math.floor(this.since / every), goes = made === many ? due : Math.min(due, this.ahead);
    if (!due) { return; }
    // What it has had to wait for is not made up for.
    this.since = goes < due ? 0 : this.since - due * every;
    if (!goes) { return; }
    this.gone += goes;
    this.strip.shows(this.gone % many, this.canvas);
  }
  // What it was of has been taken.
  drops(): void {
    this.film = undefined;
    this.strip.drops();
  }
  get at(): Point { return this.play.walk.at; }
}
