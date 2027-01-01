import type { Body } from '../arena-painter';
import { Bones } from '../figure/bones';
import { Moves, type Move } from '../figure/moves';
import { PersonPlayed, type Played } from '../figure/played';
import type { Between, Poses } from '../figure/poses';
import type { Stance } from '../figure/stances';
import { Wains } from './wains';
import { Strides } from './strides';
import { Works, type Load, type Work } from './works';

// Somebody of a town as they are drawn: at their work, or going with whatever they carry, the head turned to whoever
// they look at. Each moment is made when it is first wanted, and kept (Poses).
export class FolkPlayed implements Played {
  // How many seconds they take to come from standing into their work, and out of it again.
  static readonly comes = 0.55;
  constructor(private readonly poses: Poses, private readonly stance: Stance) {}
  async ready(wait: () => Promise<unknown>): Promise<void> {
    for (const pace of [0, 0.4]) { await wait(); this.pose({ of: '', facing: 0, gone: 0, pace }, 0); }
  }
  pose({ gone, pace, work, bears, looks = 0, turns, takes }: Body, seconds: number): Between {
    const { paces: { walk, run } } = PersonPlayed, stand = seconds / Moves.lasts.stand, still = pace < 0.03;
    if (takes) { return this.takes(takes); }
    if (work?.what === 'treads') { return this.does('treads', [gone * 100 / Strides.gaits.treads.goes, 0]); }
    if (still && turns && Math.abs(turns.by) > 0.04) { return this.turns(turns, bears); }
    if (work && still) { return this.at(work, looks); }
    // One who carries something turns their head for nobody.
    const side = bears ? 0 : looks;
    if (still) { return this.seen(side, to => this.goes('stand', bears, [stand, to])); }
    if (pace > (run + walk) / 2) { return this.goes('run', bears, [gone / Moves.goes.run, 0]); }
    const goes = Strides.gaits[Works.gait(bears, this.stance)].goes / 100;
    const walks = (to: number): Between => this.goes('walk', bears, [gone / goes, to]);
    if (pace >= walk) { return this.seen(side, walks); }
    const from = this.goes('stand', bears, [stand, 0]), to = walks(0);
    return [from[from[2] < 0.5 ? 0 : 1], to[to[2] < 0.5 ? 0 : 1], pace / walk];
  }
  private takes({ what, part }: NonNullable<Body['takes']>): Between {
    return this.poses.through(`${this.stance} takes ${what}`, [Works.stoops.moments, part],
      p => Bones.of(Works.takes(what, this.stance, p)));
  }
  // Round where they stand, by steps.
  private turns({ spun, by }: NonNullable<Body['turns']>, bears?: Load): Between {
    const from = this.goes('stand', bears, [0, 0]), name = `${this.stance} turns ${bears ?? ''} ${by > 0}`;
    const to = this.poses.round(name, [Strides.turned, spun / Strides.turn], part => {
      const pose = Strides.turns(Works.laden(bears, this.stance, ['stand', 0]), part);
      return Bones.of(by > 0 ? pose : { ...Strides.mirrored(pose), ...bears && { arms: pose.arms } });
    });
    return [from[0], to[to[2] < 0.5 ? 0 : 1], Math.min(1, Math.abs(by))];
  }
  private goes(move: Move, load: Load | undefined, [part, side]: readonly [number, number]): Between {
    return this.poses.round(`${this.stance} ${move} ${load ?? ''} ${side}`, [move === 'walk' ? Strides.moments : Moves.moments[move], part], p => {
      const pose = Works.laden(load, this.stance, [move, p]);
      const late = [0.05, 0.09].map(ago => Works.laden(load, this.stance, [move, p - ago])) as [typeof pose,
        typeof pose];
      return Bones.of(FolkPlayed.turned(pose, side), late);
    });
  }
  private static turned<T extends { look?: number; twist?: number }>(pose: T, side: number): T {
    return side ? { ...pose, look: side * 0.95, twist: (pose.twist ?? 0) + side * 0.16 } : pose;
  }
  // Between how they go and how they would with the head turned all the way, by how far it is.
  private seen(looks: number, of: (side: number) => Between): Between {
    const now = of(0);
    if (Math.abs(looks) < 0.04) { return now; }
    const to = of(Math.sign(looks)), one = now[2] < 0.5 ? 0 : 1;
    return [now[one], to[one], Math.min(1, Math.abs(looks))];
  }
  private at({ what, since, left }: NonNullable<Body['work']>, looks: number): Between {
    if (what === 'sits') { return this.sits(since, left, looks); }
    const { comes } = FolkPlayed, into = Math.min(1, since / comes, left / comes);
    if (into >= 1) { return this.seen(looks, side => this.does(what, [since - comes, side])); }
    const u = Math.max(0, into), at = since < comes ? 0 : since - comes, stands = this.goes('stand', undefined, [0, 0]);
    return [stands[0], this.does(what, [at, 0])[0], u * u * (3 - 2 * u)];
  }
  // Down on to the seat, there, and up from it again.
  private sits(since: number, left: number, looks: number): Between {
    const { moments, lasts } = Works.settles, part = Math.min(since, left) / lasts;
    return part >= 1 ? this.seen(looks, side => this.does('sits', [since - lasts, side]))
      : this.poses.through(`${this.stance} settles`, [moments, part], p => Bones.of(Works.sitting(this.stance, p)));
  }
  private does(what: Work, [seconds, side]: readonly [number, number]): Between {
    const [many, lasts] = Works.rounds[what];
    return this.poses.round(`${this.stance} ${what} ${side}`, [many, seconds / lasts], p =>
      Bones.of(FolkPlayed.turned(Works.of(what, this.stance, p), side)));
  }
}
// A cart or a boat, which does nothing but go.
export class WainPlayed implements Played {
  private static readonly moments = 8;
  constructor(private readonly poses: Poses) {}
  async ready(wait: () => Promise<unknown>): Promise<void> { await wait(); this.pose({ gone: 0 }); }
  pose({ gone, of }: Pick<Body, 'gone'> & { of?: string }): Between {
    if (of === 'wheel') { return this.poses.round('great', [WainPlayed.moments, gone / Wains.boards], p => Wains.bones(p * Wains.boards)); }
    return this.poses.round('wain', [WainPlayed.moments, gone / Wains.round], p => Wains.bones(p * Wains.round));
  }
}
