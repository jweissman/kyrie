import { HallClock } from '../../src/survival/hall-clock';
import type { HallRun } from '../../src/survival/hall-run';
import { HallEyes } from './hall-eyes';
import { HallFlames } from '../../src/survival/hall-flames';
import { HallSpace } from '../../src/survival/hall-space';
import { HallThings } from '../../src/survival/hall-things';
import type { Ground, Hand, Offered, Place, SpellId } from '../../src/survival/hall-types';
import { HallWeb } from '../../src/survival/hall-web';
import { HallWeaver, type Likes } from './hall-weaver';

export type Plays = 'stands' | 'shuns' | 'circles' | 'keeps' | 'minds' | 'weaves' | 'plants' | 'mingles' | 'shies';
// A simple hand that plays a run with no page (OR-14055): one that stands where it began, one that runs in a circle
// whatever comes, one that weaves through them on that same round, and three like it that would rather stand, be among them, or take no
// harm, one that keeps its distance and goes for what has
// fallen when it safely can, and one that shuns them and goes for nothing. None is clever: it looks five times in a
// second, and lets its signature go when many are near.
export class HallHand {
  private static readonly looks = HallClock.ticks / 5;
  private static readonly ways = 16;
  // How many steps on it thinks of, and how long each is, in squares.
  private static readonly steps = 8;
  private static readonly step = 1.6;
  // Where it goes with nothing else to go for, if not the middle of the floor.
  home?: Place;
  // How far it goes from there of itself, as whoever plays stays in the one room.
  private static readonly about = 12;
  // The spells that it does not take, to learn what one is worth without them.
  leaves: readonly SpellId[] = [];
  private at: Place;
  private readonly weaver: HallWeaver;
  private aim: number | undefined = 0;
  private static readonly likes: Readonly<Partial<Record<Plays, Likes>>> = { plants: 'still', mingles: 'near', shies: 'whole' };
  private rests = 0;
  // How much wider than a rat each is of those who are near, which one keeps off by as much more.
  private wide: readonly number[] = [];
  constructor(private readonly plays: Plays, private readonly run: HallRun, private readonly ground: Ground,
    private readonly start: Place) { this.at = start; 
    this.weaver = new HallWeaver(ground, start, HallHand.likes[plays]); }
  // Where it has come to by the next tick, and what it does there. chooses: a number from 0 to 1, for a spell.
  next(chooses: () => number): { at: Place; hand: Hand } {
    const { run, run: { fight: { tick, player }, standing: { pace } } } = this;
    if (run.offers) { return { at: this.at, hand: { takes: this.takes(run.offers, chooses()) } }; }
    if (this.plays !== 'stands') {
      if (this.plays === 'circles') { this.round(tick, pace); }
      else if (this.plays === 'weaves' || HallHand.likes[this.plays]) { if (tick % 3 === 0) { this.aim = this.weaver.aims(run.fight, this.at, pace); } }
      else if (tick % HallHand.looks === 0) { this.aim = this.away(); }
      const by = pace / HallClock.ticks;
      const { aim, at: [x, y] } = this;
      if (aim !== undefined) { this.at = this.ground.stood([x + Math.cos(aim) * by, y + Math.sin(aim) * by], player.round); }
    }
    return { at: this.at, hand: this.signs(tick) };
  }
  // One of what is offered, and never a spell that it is told to leave, while there is another.
  private takes({ spells, slots = [], masteries = [], virtues = [], signatures = [] }: Offered, by: number): number {
    const all = spells.length ? spells : slots.length ? slots : virtues.length ? virtues
      : signatures.length ? signatures : masteries;
    const some = all.filter(c => !this.leaves.some(l => l === c));
    const of = some.length ? some : all;
    return (all as readonly unknown[]).indexOf(of[Math.floor(by * of.length)]);
  }
  // About the place it began, five squares off.
  private round(tick: number, pace: number): void {
    const turn = tick * pace / HallClock.ticks / 5, to: Place = [this.start[0] + 5 * Math.cos(turn),
      this.start[1] + 5 * Math.sin(turn)];
    this.aim = Math.atan2(to[1] - this.at[1], to[0] - this.at[0]);
  }
  private signs(tick: number): Hand {
    if (tick < this.rests) { return {}; }
    const near = this.run.fight.foes.filter(f => HallSpace.far(f.at, this.at) < 6);
    const { ready, great, hp, of } = this.run.standing;
    // Whoever has a great spell waits for it, while they are not hurt.
    if (near.length < 8 || ready < (great && hp > of / 2 ? 2 : 1)) { return {}; }
    this.rests = tick + 4 * HallClock.ticks;
    return { signs: this.nearest(near.map(f => f.at)), ...great && ready >= 2 && { great: true } };
  }
  private nearest(all: readonly Place[]): Place {
    return all.reduce((a, b) => HallSpace.far(a, this.at) < HallSpace.far(b, this.at) ? a : b);
  }
  // The best of so many ways on for the next two seconds, each with a turn in the middle of it or none: clear of all
  // who are near, and toward a spark that is safe or else the middle of the hall.
  private away(): number {
    const all = this.run.fight.foes.filter(f => HallSpace.far(f.at, this.at) < 14), near = all.map(f => f.at);
    this.wide = all.map(f => Math.max(0, f.round - 0.3) * 1.8);
    const [wide, tall] = this.ground.size!, goal = this.plays === 'shuns' ? undefined : this.spark(near);
    const home = this.home ?? [wide / 2, tall / 2];
    const draws = goal || HallSpace.far(home, this.at) > HallHand.about ? 1 : 0.2;
    let best = this.aim ?? 0, most = -Infinity;
    for (let i = 0; i < HallHand.ways; i++) {
      const aim = i * 2 * Math.PI / HallHand.ways;
      for (const turn of [0, 1, -1]) {
        const worth = this.worth([aim, aim + turn], near, goal ?? home, draws);
        if (worth > most) { [best, most] = [aim, worth]; }
      }
    }
    return best;
  }
  private spark(near: readonly Place[]): Place | undefined {
    let best: Place | undefined, least = 10;
    const { run: { sparks, things, standing: { hp, of: most } } } = this;
    // A thing is worth going six squares further for; and a potion, only to one who has been hurt.
    const found = things.lying.filter(({ of }) => of !== HallThings.potion || hp < most)
      .map(({ at }) => ({ at, less: 6 }));
    for (const { at, less } of [...found, ...sparks.lying.map(l => ({ at: l.at, less: 0 }))]) {
      const far = HallSpace.far(at, this.at) - less;
      if (far >= least || near.some(n => HallSpace.far(n, at) < 2) || !this.ground.clear(this.at, at)) { continue; }
      [best, least] = [at, far];
    }
    return best;
  }
  // What a way is worth: gone along by steps, with whatever stops it, and all who are near coming after.
  // What a place is worth to one who walks for the spells they have: near enough before a few, for flames that are
  // ready; as far off from as many as the ball rolls; and with a web between.
  private minds([x, y]: Place, aim: number, { foes, webs, i }: { foes: readonly Place[]; webs: readonly Place[];
    i: number }): number {
    const { standing, balls } = this.run.fight.slots;
    if (this.plays !== 'minds') { return 0; }
    let worth = 0;
    for (const [fx, fy] of foes) {
      const [dx, dy] = [fx - x, fy - y], far = Math.hypot(dx, dy) || 1;
      if (balls.length && far > 2.2 && far < 3.8) { worth += 0.12; }
      const ahead = (dx * Math.cos(aim) + dy * Math.sin(aim)) / far > 0.75;
      if (standing.has('burning_hands') && i <= 2 && far < 3 && far > 1.3 && ahead) {
        worth += this.flames() ? 0.9 : 0;
      }
      if (webs.some(w => HallSpace.past([x, y], [fx, fy], w) < HallWeb.far * 0.7)) { worth += 0.08; }
    }
    return worth;
  }
  private flames(): boolean {
    const hands = this.run.fight.slots.standing.get('burning_hands');
    return hands instanceof HallFlames && hands.rests(this.run.fight.tick) < 8;
  }
  private worth([first, then]: readonly [number, number], near: readonly Place[], goal: Place, draws: number): number {
    const { step, steps } = HallHand, foes = near.map(([x, y]): [number, number] => [x, y]);
    const { webs } = this.run.fight.slots;
    let worth = Math.cos(first - (this.aim ?? first)) * 0.2, at = this.at, least = HallSpace.far(goal, at);
    for (let i = 1; i <= steps; i++) {
      const aim = i <= steps / 2 ? first : then;
      const was = at;
      at = this.ground.stood([at[0] + Math.cos(aim) * step, at[1] + Math.sin(aim) * step], 0.42);
      // Not against a wall, where it would stand.
      if (HallSpace.far(was, at) < step / 2) { worth -= 1.5; }
      least = Math.min(least, HallSpace.far(goal, at));
      if (webs.some(w => HallSpace.far(w, at) < HallWeb.far)) { worth -= 1; }
      worth += this.minds(at, aim, { foes, webs, i });
      worth -= HallEyes.harm(this.run.fight, at, i * step / 6.75);
      if (this.plays === 'minds') { worth += HallEyes.gone(this.run.fight, at); }
      for (const [n, foe] of foes.entries()) {
        const wide = this.wide[n]!;
        const [dx, dy] = [at[0] - foe[0], at[1] - foe[1]], far = Math.max(0.1, Math.hypot(dx, dy) - wide);
        const by = Math.min(wide ? step * 0.45 : step * 0.8, Math.max(0, far - 0.8)) / far;
        foe[0] += dx * by;
        foe[1] += dy * by;
        const off = far * (1 - by);
        worth -= off < 1.1 ? 3 : 0.4 / off ** 2;
      }
    }
    // Not into a corner, whence there is no way on.
    const [wide, tall] = this.ground.size!, edges = [Math.min(at[0], wide - at[0]), Math.min(at[1], tall - at[1])];
    return worth - least * draws - edges.reduce((n, e) => n + Math.max(0, 8 - e) * 0.5, 0);
  }
}
