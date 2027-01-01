import { HallBow } from './hall-bow';
import { HallClock } from './hall-clock';
import { HallRules } from './hall-rules';
import { HallSpace } from './hall-space';
import type { Armed, Arms } from './hall-standing';
import type { ArmId, Body, Place } from './hall-types';

// A draw of the bow: when it is let go; at whom; or else toward which place, and how many go up at once.
interface Draw { looses: number; at?: Body; way: Place; to?: Place; many: number }

// Whoever fights with a bow (DR-739, OR-14375). It goes off by itself at the nearest who can be seen: while they stand,
// whoever that is, and while they run, before them and to either side; nobody shoots straight behind them, and so
// whoever is come after has to turn. One thing is done at a time: an arrow is laid on the string, drawn, held, and let
// go. A volley goes up in its place now and then, once it is learned; and it is what the hand lets go too.
export class HallArcher implements Arms {
  // In seconds: how long one draw is from the next, and how long it is until it is let go; of a volley too, and how
  // long a volley rests. How far off they shoot, in squares, and how far round from the way they run.
  private static readonly is = { every: 0.72, up: 0.46, high: 0.62, rests: 6, reach: 10, round: 1.35 } as const;
  // By how much oftener it comes, for each level, and at the most.
  private static readonly quick = { each: 0.07, most: 2.1 } as const;
  // How many go up: at first, and each time that it is learned again; and at which levels as many go up by the hand.
  static readonly volleys: readonly number[] = [3, 5, 9, 15];
  private static readonly by: readonly number[] = [1, 5, 9, 13];
  // Of a volley: how many foes it is for, how near together, and how far off; how long it is in the air, and how long
  // after each other they come down, in seconds; and how far apart.
  private static readonly high = { least: 3, about: 1.9, from: 2.5, to: 10, air: 1.1, each: 0.035,
    apart: 0.5 } as const;
  // Past whoever it is for, an arrow is in the floor: soon, where that was a rat, unless it goes through them.
  private static readonly past = { low: 1.4, high: 5 } as const;
  readonly harm = 1;
  readonly held = undefined;
  private readonly arrows: HallBow;
  private now?: Draw | undefined;
  private next = 0;
  private rested = 0;
  private asked?: Place | undefined;
  private was: Place;
  private goes = false;
  private volley = 0;
  private through = 0;
  constructor(private readonly around: Armed) {
    this.arrows = new HallBow(around);
    this.was = around.player.at;
  }
  holds(arms: readonly ArmId[]): void {
    this.arrows.tips.holds(arms);
    this.volley = arms.filter(a => a === 'volley').length;
    this.through = arms.filter(a => a === 'bodkin').length;
  }
  fallen(): void { /* an arrow on its way goes on */ }
  turns(): boolean { return false; }
  signed(toward: Place): void { this.asked = toward; }
  private get quick(): number {
    const { each, most } = HallArcher.quick;
    return Math.min(most, 1 + each * (this.around.level() - 1));
  }
  on(tick: number): void {
    const { at } = this.around.player;
    this.goes = HallSpace.far(at, this.was) > 0.01;
    this.was = at;
    this.arrows.on(tick);
    if (this.now) { if (tick >= this.now.looses) { this.lets(this.now, tick); } return; }
    if (this.asked) { this.raises(this.asked, this.most, tick); this.asked = undefined; return; }
    if (tick < this.next) { return; }
    const crowd = this.volley && tick >= this.rested ? this.thickest() : undefined;
    if (crowd) { this.raises(crowd, HallArcher.volleys[this.volley - 1]!, tick); return; }
    const foe = this.aims();
    if (foe) { this.draws({ at: foe, way: HallSpace.way(at, foe.at), many: 1 }, HallArcher.is.up, tick); }
  }
  // As many as their hand sends up at their level.
  private get most(): number {
    const level = this.around.level(), { by, volleys } = HallArcher;
    return Math.max(volleys[by.filter(l => level >= l).length - 1]!, volleys[this.volley - 1] ?? 0);
  }
  private raises(to: Place, many: number, tick: number): void {
    this.rested = tick + HallArcher.is.rests * HallClock.ticks;
    this.draws({ to, way: HallSpace.way(this.around.player.at, to), many }, HallArcher.is.high, tick);
  }
  private draws(draw: Omit<Draw, 'looses'>, up: number, tick: number): void {
    const { quick, around: { say } } = this, { ticks } = HallClock, looses = tick + Math.round(up / quick * ticks);
    this.now = { ...draw, looses };
    this.next = Math.max(looses + 2, tick + Math.round(HallArcher.is.every / quick * ticks));
    say({ kind: 'nocks', way: draw.way, up: (looses - tick) / ticks, many: draw.many, ...draw.to && { high: true },
      ...draw.at && { who: draw.at.fighter.id } });
  }
  // At where they are as it is let go, and a little before that, who run; if they are down by then, at the next.
  private lets({ at: whom, way, to, many }: Draw, tick: number): void {
    this.now = undefined;
    if (to) { this.sends(to, many, tick); return; }
    const on = whom && this.sees(whom) ? whom : this.aims(), { low, high } = HallArcher.past;
    const { at } = this.around.player, off = on && HallSpace.far(at, on.at);
    const past = on?.kind || this.through ? high : low, { reach } = HallArcher.is;
    const far = off ? Math.min(reach + 2, off + past) : reach;
    // With nobody left before them who runs, it goes the way that they do.
    this.arrows.shoots(on ? HallSpace.way(at, on.at) : this.goes ? this.around.way() : way,
      { far, more: this.through, ...on && { on } });
  }
  // They come down about the place, the golden turn apart, one after another.
  private sends(to: Place, many: number, tick: number): void {
    const { air, each, apart } = HallArcher.high, { ground } = this.around;
    this.arrows.arcs(Array.from({ length: many }, (_, i) => {
      const turn = i * 2.39996, far = apart * Math.sqrt(i + 0.2);
      return { to: ground.stood([to[0] + Math.cos(turn) * far, to[1] + Math.sin(turn) * far], 0.05),
        lasts: air + i * 2 % many * each };
    }), tick);
  }
  // Whether an arrow can go to them.
  private sees(foe: Body): boolean {
    const { player: { at }, ground } = this.around;
    return HallRules.up(foe.fighter) && HallSpace.far(at, foe.at) <= HallArcher.is.reach && ground.clear(at, foe.at)
      && (!this.goes || this.before(foe));
  }
  private before({ at: to }: Body): boolean {
    const { around: { player: { at }, way } } = this, [x, y] = way(), [dx, dy] = HallSpace.way(at, to);
    return Math.abs(Math.atan2(x * dy - y * dx, x * dx + y * dy)) < HallArcher.is.round;
  }
  // The nearest of those, and whoever it was last at no longer than they stand.
  private aims(): Body | undefined {
    const { player: { at }, foes, sees } = this.around, [wide, tall] = sees();
    return foes().filter(f => Math.abs(f.at[0] - at[0]) < wide && Math.abs(f.at[1] - at[1]) < tall && this.sees(f))
      .reduce<Body | undefined>((a, b) => a && HallSpace.far(at, a.at) <= HallSpace.far(at, b.at) ? a : b, undefined);
  }
  // Where the most of them will be together by the time that it comes down: they come on meanwhile.
  private thickest(): Place | undefined {
    const { player: { at }, foes } = this.around, { least, about, from, to, air } = HallArcher.high;
    const all = foes().map((f): Place => {
      const off = HallSpace.far(at, f.at);
      return HallSpace.toward(f.at, at, Math.min(f.pace * (f.slow ?? 1) * (air + 0.3), Math.max(0, off - 1)));
    }).filter((place, i) => HallSpace.far(at, foes()[i]!.at) < to && HallSpace.far(at, place) >= Math.min(from, 1));
    const many = all.map(place => all.filter(p => HallSpace.far(p, place) < about).length);
    const most = many.reduce((a, b) => Math.max(a, b), 0);
    return most >= least ? all[many.indexOf(most)] : undefined;
  }
}
