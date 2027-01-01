import { HallClock } from './hall-clock';
import { HallRules } from './hall-rules';
import { HallSpace } from './hall-space';
import type { HallStance } from './hall-stance';
import type { Armed, Stands } from './hall-standing';
import type { Body, Place } from './hall-types';

// Whoever is near enough, and is not too heavy, is taken hold of, lifted, and thrown at the rest (DR-737, OR-14369):
// into the most of them that stand in one line. The dead are thrown as the living are, for a while. How they fly, and
// whom they strike, is HallThrown's.
export class HallSeizing implements Stands {
  readonly ability = 'seize';
  // How long from one throw to the next, and how much less for a level, and for how long one is held, in seconds; how
  // much of their pace is left whoever holds one, and so nobody does it at a run; how near they must be, past the
  // width of both, and how wide at the most; for how long the dead can be thrown; and how many squares one is thrown,
  // with one more for so many levels, to how many at the most.
  private static readonly is = { every: 0.75, less: 0.015, held: 0.42, laden: 0.45, near: 1.1, round: 0.5, dead: 1.6,
    far: 7, more: 6,
    most: 10 } as const;
  // How wide a line is that a body goes along; and how many stand in it before it is worth while.
  private static readonly line = { wide: 0.65, least: 1 } as const;
  // How much nearer a dead one must be than a living one.
  private static readonly living = 0.6;
  // Learned again, a second is thrown after the first.
  twice = false;
  private second = false;
  private ready = 0;
  private until = 0;
  held?: Body;
  private dead: { body: Body; tick: number }[] = [];
  // Nobody has hold of anybody at a run.
  constructor(private readonly around: Armed, private readonly stance: HallStance) {}
  // Somebody has fallen.
  fallen(body: Body, tick: number): void { this.dead.push({ body, tick }); }
  on(tick: number): void {
    const { is } = HallSeizing, { ticks } = HallClock, { player: { at }, way, say } = this.around;
    this.dead = this.dead.filter(d => tick - d.tick < is.dead * ticks);
    if (this.held) {
      const [x, y] = way();
      this.held.at = [at[0] + x * 0.15, at[1] + y * 0.15];
      if (tick >= this.until) { this.hurls(this.held, tick); }
      return;
    }
    const one = tick >= this.ready && !this.stance.runs && this.near(), to = one && this.toward(one);
    if (!one || !to) { return; }
    this.held = one;
    this.around.player.slow = is.laden;
    this.dead = this.dead.filter(d => d.body !== one);
    this.until = tick + Math.round(is.held * ticks);
    say({ kind: 'seizes', who: one.fighter.id, lasts: is.held });
  }
  // Whoever is held is between whoever has hold of them and a blow of the hand from before them, and is struck by it.
  takes({ at: from, round }: Body): boolean {
    const { held, around: { player, player: { at }, way } } = this, [x, y] = way(), [dx, dy] = HallSpace.way(at, from);
    return !!held && x * dx + y * dy > 0 && HallSpace.far(at, from) - round - player.round < HallSeizing.is.near;
  }
  private near(): Body | undefined {
    const { foes, player: { at, round }, ground, flies } = this.around, { is, living } = HallSeizing;
    let best: Body | undefined, least = Infinity;
    for (const one of [...foes(), ...this.dead.map(d => d.body)]) {
      const far = HallSpace.far(at, one.at) - round - one.round + (HallRules.up(one.fighter) ? 0 : living);
      if (one.round > is.round || far >= Math.min(least, is.near) || flies(one) || !ground.clear(at, one.at)) {
        continue;
      }
      [best, least] = [one, far];
    }
    return best;
  }
  private far(): number {
    const { far, more, most } = HallSeizing.is;
    return Math.min(most, far + Math.floor(this.around.level() / more));
  }
  // The way in which the most of them stand, and of two that are alike the nearer to where whoever throws faces.
  private toward(one: Body): Place | undefined {
    const { foes, player: { at }, way, ground } = this.around, { wide, least } = HallSeizing.line, far = this.far();
    const all = foes().filter(f => f !== one && HallSpace.far(at, f.at) < far && ground.clear(at, f.at)),
      [x, y] = way();
    let best: Place | undefined, most = 0;
    for (const { at: on } of all) {
      const to = HallSpace.way(at, on), end: Place = [at[0] + to[0] * far, at[1] + to[1] * far];
      const many = all.filter(f => HallSpace.past(at, end, f.at) < wide + f.round
        && HallSpace.far(at, f.at) > 1).length;
      const worth = many + 0.4 * (to[0] * x + to[1] * y);
      if (many >= least && worth > most) { [best, most] = [to, worth]; }
    }
    return best;
  }
  private hurls(one: Body, tick: number): void {
    const { around, around: { player, player: { at }, way } } = this, { is } = HallSeizing,
      to = this.toward(one) ?? way();
    this.held = undefined;
    player.slow = 1;
    this.stance.throws();
    this.second = this.twice && !this.second;
    this.ready = tick + Math.round((this.second ? 0.1 : is.every - is.less * around.level()) * HallClock.ticks);
    one.at = [at[0] + to[0] * 0.3, at[1] + to[1] * 0.3];
    around.say({ kind: 'heaves', who: one.fighter.id, at, way: to });
    around.heaves(one, to, { squares: this.far(), far: this.far(), many: 5 + Math.floor(around.level() / 3) });
  }
}
