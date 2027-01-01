import type { Body } from '../arena-painter';
import { Bones } from '../figure/bones';
import { Moves, type Move } from '../figure/moves';
import { PersonPlayed, type Played } from '../figure/played';
import type { Between, Poses } from '../figure/poses';
import type { Stance } from '../figure/stances';
import { Wains } from './wains';
import { Works, type Load, type Work } from './works';

// Somebody of a town as they are drawn: at their work, or going with whatever they carry, the head turned to whoever
// they look at. Each moment is made when it is first wanted, and kept (Poses).
export class FolkPlayed implements Played {
  // How many seconds they take to come from standing into their work, and out of it again.
  static readonly comes = 0.55;
  constructor(private readonly poses: Poses, private readonly stance: Stance) {}
  async ready(wait: () => Promise<unknown>): Promise<void> {
    for (const pace of [0, 1]) { await wait(); this.pose({ of: '', facing: 0, gone: 0, pace }, 0); }
  }
  pose({ gone, pace, work, bears, looks = 0 }: Body, seconds: number): Between {
    const { paces: { walk, run } } = PersonPlayed, stand = seconds / Moves.lasts.stand;
    if (work && pace < 0.06 && !bears) { return this.at(work, looks); }
    // One who carries something turns their head for nobody.
    const side = bears ? 0 : looks;
    if (pace < 0.06) { return this.seen(side, to => this.goes('stand', bears, [stand, to])); }
    if (pace > (run + walk) / 2) { return this.goes('run', bears, [gone / Moves.goes.run, 0]); }
    const walks = (to: number): Between => this.goes('walk', bears, [gone / Moves.goes.walk, to]);
    if (pace >= walk) { return this.seen(side, walks); }
    const from = this.goes('stand', bears, [stand, 0]), to = walks(0);
    return [from[from[2] < 0.5 ? 0 : 1], to[to[2] < 0.5 ? 0 : 1], pace / walk];
  }
  private goes(move: Move, load: Load | undefined, [part, side]: readonly [number, number]): Between {
    return this.poses.round(`${this.stance} ${move} ${load ?? ''} ${side}`, [Moves.moments[move], part], p => {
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
    const { comes } = FolkPlayed, into = Math.min(1, since / comes, left / comes);
    if (into >= 1) { return this.seen(looks, side => this.does(what, [since - comes, side])); }
    const u = Math.max(0, into), at = since < comes ? 0 : since - comes, stands = this.goes('stand', undefined, [0, 0]);
    return [stands[0], this.does(what, [at, 0])[0], u * u * (3 - 2 * u)];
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
  pose({ gone }: Pick<Body, 'gone'>): Between {
    return this.poses.round('wain', [WainPlayed.moments, gone / Wains.round], p => Wains.bones(p * Wains.round));
  }
}
