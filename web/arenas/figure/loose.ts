import type { Body } from '../arena-painter';
import type { Jointed, Thrown } from './jointed';
import { LooseBody } from './loose-body';
import type { Played } from './played';
import type { Between, Poses } from './poses';

// Whoever can be thrown: how they are put together, how they hold themselves otherwise, at so many seconds, and how
// large they are.
interface Who { joints: Jointed; played: Pick<Played, 'pose'>; seconds: number; size: number }
interface Kept { body: LooseBody; row: number; seen: number }

// All who are thrown just now, each with a row of their own among the poses, which is written again for as long as they
// move. Where there is no row left, they are seen to fall as they would without this.
export class Loose {
  private readonly all = new Map<number, Kept>();
  private frame = 0;
  constructor(private readonly poses: Poses) {}
  // Whoever has not been seen in the last frame gives their row back.
  begins(): void {
    for (const [id, { seen }] of this.all) { if (seen < this.frame) { this.all.delete(id); } }
    this.frame++;
  }
  pose(body: Body, thrown: Thrown, who: Who): Between | undefined {
    const { poses } = this, { facing } = body, { size } = who, had = this.all.get(thrown.id);
    // One who is struck again flies again, from how they lay.
    const kept = had && !had.body.past(thrown) ? had : this.begun(body, thrown, { who, had });
    if (!kept) { return undefined; }
    kept.seen = this.frame;
    const to = thrown.rises === undefined ? undefined : Loose.up(body, who);
    if (!kept.body.rests || to) {
      kept.body.on(thrown, size, to && { rows: poses.row(to[0]), facing });
      kept.body.rows(poses.row(kept.row), thrown, { facing, size });
      poses.wrote(kept.row);
    }
    const risen = Math.min(1, (thrown.rises ?? 0) / LooseBody.rises);
    return to ? [kept.row, to[to[2] < 0.5 ? 0 : 1], risen ** 3] : [kept.row, kept.row, 0];
  }
  // As it holds itself when it is not thrown.
  private static up(body: Body, { played, seconds }: Who): Between {
    return played.pose({ ...body, lies: 0, hurt: 0 }, seconds);
  }
  private begun(body: Body, thrown: Thrown, { who, had }: { who: Who; had: Kept | undefined }): Kept | undefined {
    const { first, many } = this.poses.loose;
    // Late in a fight there are more of them than rows, and each without one asks in every frame.
    if (!had && this.all.size >= many) { return undefined; }
    const taken = new Set([...this.all.values()].map(k => k.row));
    const row = had?.row ?? Array.from({ length: many }, (_, i) => first + i).find(n => !taken.has(n));
    if (row === undefined) { return undefined; }
    const [a, b, t] = Loose.up(body, who), start = this.poses.row(had ? had.row : t < 0.5 ? a : b).slice();
    const made = new LooseBody(who.joints, start, { thrown, facing: body.facing, size: who.size });
    const one = { body: made, row, seen: this.frame };
    this.all.set(thrown.id, one);
    return one;
  }
}
