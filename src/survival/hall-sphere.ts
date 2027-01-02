import { Charms, type Cast, type Step } from '../rules/charms';
import { HallCasting } from './hall-casting';
import { HallClock } from './hall-clock';
import { HallCrowd } from './hall-crowd';
import { HallSpace } from './hall-space';
import type { Around } from './hall-standing';
import type { Body, Place, Rolling } from './hall-types';

// One of them on its way: which way it goes, a length of one; how wide it is, from its middle; until which tick it
// stays; what it does when it first comes to somebody, and with what force; at which tick each was last burned by it;
// whom it goes for, and when it looks again; where it last left fire; and whether it is on its way back.
interface Ball extends Rolling { way: Place; round: number; until: number; on: readonly Step[]; force: number;
  met: Map<string, number>; to?: Place; looks: number; left: Place; back?: true }
type Sent = Pick<Ball, 'at' | 'way' | 'round' | 'until' | 'on' | 'force'> & { met?: Map<string, number> };
// Fire that it has left on the stones, and until when.
interface Left { at: Place; until: number }

// A servant in a slot, as Flaming Sphere is (DR-749, OR-14411): a ball as high as one's waist, that stays for some
// seconds, goes for where they stand thickest, and turns as what is heavy does. It rolls over the small, who are down,
// and on along the floor; it shoves the large, and is slowed by them; whoever it touches may burn on. It leaves a line
// of fire where it has been, which lights whoever steps in it; and it bursts at its end.
export class HallSphere extends HallCasting {
  // How wide it is from its middle, and the lesser one that has parted from another, as part of that.
  static readonly round = 0.55;
  private static readonly lesser = 0.72;
  // How many seconds it stays, and how many more for each level, to the most; how far it goes in one; how much of a
  // turn, in that time; and how much of its pace it keeps where it has come against one of the large.
  private static readonly stays = { first: 4, level: 0.12, most: 7 } as const;
  private static readonly goes = { pace: 6.4, turns: 4.2, large: 0.35, most: 8 } as const;
  // How often it looks for where they are thickest, in seconds; how far off; and how near to each other they are to be.
  private static readonly looks = { every: 0.25, far: 9, near: 1.7 } as const;
  // How many seconds until whoever it has burned can be burned by it again; how far it throws the small and the large.
  private static readonly burns = { again: 1.4, rolls: 1.5, shoves: 4 } as const;
  // The fire that it leaves: how far apart, how far about, and for how many seconds.
  private static readonly leaves = { apart: 0.55, far: 0.42, lasts: 2.6 } as const;
  // How far about it bursts, and how far past that it throws whoever is in it.
  private static readonly bursts = { far: 2.3, past: 1.2 } as const;
  // Where it is to roll in and burst (DR-758): how many seconds it stays, and from one to the next.
  private static readonly soon = { stays: 1.5, every: 5 } as const;
  protected readonly every: number;
  constructor(ability: string, around: Around, cast: Cast, private readonly soon = false) {
    super(ability, around, cast);
    this.every = soon ? HallSphere.soon.every : 9;
  }
  all: Ball[] = [];
  private lines: Left[] = [];
  private many = 0;
  protected wants(): boolean { return !!this.thickest(this.around.player.at); }
  // Where they stand the thickest that it could see from a place, the nearer being the better.
  private thickest(from: Place, met?: ReadonlyMap<string, number>, tick = 0): Place | undefined {
    const { around: { ground, foes } } = this, { far, near } = HallSphere.looks;
    const all = foes(), seen = all.filter(f => HallSpace.far(f.at, from) < far && ground.clear(from, f.at));
    let best: Place | undefined, most = -Infinity;
    for (const { at, fighter: { id } } of seen) {
      const had = met && tick - (met.get(id) ?? -Infinity) < HallSphere.burns.again * HallClock.ticks;
      const about = all.filter(o => HallSpace.far(o.at, at) < near).length;
      const worth = about - HallSpace.far(from, at) * 0.4 - (had ? 4 : 0);
      if (worth > most) { [best, most] = [at, worth]; }
    }
    return best;
  }
  protected goes(from: Place, force: number, tick: number): void {
    const { cast, around } = this, to = this.thickest(from), { first, level, most } = HallSphere.stays;
    const way = to && HallSpace.far(from, to) > 0.1 ? HallSpace.way(from, to) : around.way();
    const until = tick + Math.round((this.soon ? HallSphere.soon.stays
      : Math.min(most, first + level * around.level())) * HallClock.ticks);
    // It parts at the first that it strikes, and springs on only as it bursts, whichever came to it first.
    const on = cast.on.toSorted((a, b) => Number(a.does === 'springs') - Number(b.does === 'springs'));
    for (const turn of Charms.turns(cast)) {
      this.sends({ at: from, way: HallCasting.turned(way, turn), round: HallSphere.round * Math.sqrt(cast.large), until,
        on, force }, tick);
    }
  }
  private sends(ball: Sent, tick: number): void {
    if (this.all.length >= HallSphere.goes.most) { return; }
    // It goes the way it was sent a little, before it looks about it.
    this.all.push({ met: new Map(), ...ball, id: ++this.many, looks: tick + 4, left: ball.at });
  }
  protected override moves(tick: number): void {
    for (const ball of [...this.all]) { this.rolls(ball, tick); }
    this.lines = this.lines.filter(l => l.until > tick);
    if (tick % 3 === 0) { this.lights(tick); }
  }
  private rolls(ball: Ball, tick: number): void {
    const { around, around: { ground, player } } = this;
    if (ball.back) { ball.to = player.at; } else if (tick >= ball.looks) {
      ball.to = this.thickest(ball.at, ball.met, tick) ?? player.at;
      ball.looks = tick + Math.round(HallSphere.looks.every * HallClock.ticks);
    }
    if (ball.to) { ball.way = HallSphere.turns(ball.way, HallSpace.way(ball.at, ball.to)); }
    const { pace, large } = HallSphere.goes, by = pace * (this.burned(ball, tick) ? large : 1) / HallClock.ticks;
    const to: Place = [ball.at[0] + ball.way[0] * by, ball.at[1] + ball.way[1] * by], at = ground.stood(to, ball.round);
    // It comes off a wall as it came to it.
    if (HallSpace.far(at, to) > by / 2) { ball.way = [-ball.way[0], -ball.way[1]]; }
    ball.at = at;
    around.fire(at, ball.round);
    this.leaves(ball, tick);
    if (tick >= ball.until || ball.back && HallSpace.far(at, player.at) < 1.2) { this.over(ball, tick); }
  }
  // So much of the way from one to another as what is heavy turns in a tick.
  private static turns([x, y]: Place, [u, v]: Place): Place {
    const off = Math.atan2(x * v - y * u, x * u + y * v), most = this.goes.turns / HallClock.ticks;
    return HallCasting.turned([x, y], Math.max(-most, Math.min(most, off)));
  }
  // Whoever it comes to; and whether one of them is so large that it is held up.
  private burned(ball: Ball, tick: number): boolean {
    const { around } = this, { again, rolls, shoves } = HallSphere.burns;
    let held = false;
    for (const foe of around.foes()) {
      const { fighter: { id } } = foe, last = ball.met.get(id) ?? -Infinity;
      if (HallSpace.far(foe.at, ball.at) > ball.round + foe.round) { continue; }
      const large = HallCrowd.large(foe);
      held ||= large;
      if (tick - last < again * HallClock.ticks) { continue; }
      ball.met.set(id, tick);
      around.falls(this.ability, foe, { when: `${ball.id}:${tick}`, force: ball.force, from: ball.at,
        ...large && { back: shoves } });
      if (!large) { around.slips(foe, HallSphere.aside(ball, foe), rolls); }
      this.parts(ball, tick);
    }
    return held;
  }
  // Out from under it, to the side of its way that they are on.
  private static aside({ at, way: [x, y] }: Ball, { at: [u, v] }: Body): Place {
    const side = x * (v - at[1]) - y * (u - at[0]) < 0 ? -0.8 : 0.8;
    return [x * 0.6 - y * side, y * 0.6 + x * side];
  }
  // It parts where it has first come to somebody, to either side of its way.
  private parts(ball: Ball, tick: number): void {
    const next = ball.on[0]?.does === 'parts' ? Charms.next(ball.on, ball.force) : undefined;
    if (!next) { return; }
    const { at, until } = ball, round = ball.round * HallSphere.lesser, { on, force, many } = next;
    this.all = this.all.filter(b => b !== ball);
    for (const turn of Charms.turns({ ...Charms.plain, many, spread: 1.8 })) {
      const way = HallCasting.turned(ball.way, turn);
      this.sends({ at, until, round, on, force, way, met: new Map(ball.met) }, tick);
    }
  }
  private leaves(ball: Ball, tick: number): void {
    const { apart, lasts } = HallSphere.leaves, { at, left } = ball;
    if (HallSpace.far(at, left) < apart) { return; }
    const stays = lasts + this.cast.stays;
    ball.left = at;
    this.lines.push({ at, until: tick + Math.round(stays * HallClock.ticks) });
    this.around.say({ kind: 'trails', ball: ball.id, from: left, at, lasts: stays });
  }
  // Whoever steps in the fire that it has left may burn.
  private lights(tick: number): void {
    const { around } = this, { far } = HallSphere.leaves;
    if (!this.lines.length) { return; }
    for (const foe of around.foes()) {
      if (around.alight(foe)) { continue; }
      const on = this.lines.find(({ at }) => HallSpace.far(at, foe.at) < far + foe.round * 0.5);
      // One save for each second that they stand in it.
      if (on) { around.lights(foe, `line:${Math.floor(tick / HallClock.ticks)}`); }
    }
    for (const { at } of this.lines) { around.fire(at, far); }
  }
  // It bursts upon whoever is near; or comes back first, to whoever sent it. What is to spring on goes on from there,
  // a lesser one, at the next of them.
  private over(ball: Ball, tick: number): void {
    const { around, cast: { path, large } } = this, { far: wide, past } = HallSphere.bursts;
    if (path === 'returns' && !ball.back) {
      Object.assign(ball, { back: true, until: tick + 4 * HallClock.ticks, force: ball.force / 2, met: new Map() });
      return;
    }
    this.all = this.all.filter(b => b !== ball);
    const { at, id, force } = ball, far = wide * Math.sqrt(large) * ball.round / HallSphere.round;
    around.say({ kind: 'bursts', ball: id, at, far, of: this.ability });
    for (const foe of around.foes()) {
      const off = HallSpace.far(foe.at, at);
      if (off - foe.round > far || !around.ground.clear(at, foe.at)) { continue; }
      around.falls(this.ability, foe, { when: `${id}:end`, force, from: at, back: Math.max(0, far - off) + past });
    }
    around.fire(at, far);
    const next = Charms.next(ball.on, force), to = next && this.thickest(at);
    if (next && to) {
      this.sends({ at, way: HallSpace.way(at, to), round: Math.max(0.3, ball.round * 0.85), force: next.force,
        on: next.on, until: tick + 2 * HallClock.ticks }, tick);
    }
  }
}
