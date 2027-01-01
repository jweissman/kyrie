import type { Point } from 'kyr-cartographer';
import { HallSparks as Rules } from '../../../src/survival/hall-sparks';
import type { Happening } from '../../../src/survival/hall-types';

// A spark as the page shows it: where it is, how long it has been there, and whether it is on its way.
interface Lit { at: Point; since: number; comes?: true; came?: number; to?: string }

// The sparks that the fallen leave, as they are seen: each grows where somebody fell, lies there, and flies to whoever
// plays when the rules say that it comes.
export class HallSparks {
  readonly all = new Map<number, Lit>();
  private static readonly slow = 5;
  // How long one takes to be as large as it is, in milliseconds.
  private static readonly grows = 180;
  clear(): void { this.all.clear(); }
  told(what: Happening): void {
    if (what.kind === 'leaves') { this.all.set(what.spark, { at: what.at, since: 0 }); }
    const lit = what.kind === 'comes' && this.all.get(what.spark);
    if (lit && what.kind === 'comes') { Object.assign(lit, { comes: true, came: 0, to: what.to }); }
  }
  // How high it is: it leaps out of whoever fell, and comes down again.
  static up({ since, comes }: Lit): number {
    const s = Math.min(1, since / 420);
    return 0.18 + (comes ? 0 : 0.75 * 4 * s * (1 - s));
  }
  static size({ since }: Lit): number { return Math.min(1, since / this.grows); }
  // So many milliseconds on, for whoever plays at a place. where: where a foe is that one goes to, while it is
  // up, as one lies again once its foe has fallen; had: it has it; yours: one has
  // come to whoever plays.
  on(ms: number, you: Point, { where, had, yours }: { where(id: string): Point | undefined;
    had(id: string): void; yours(): void }): void {
    for (const [id, lit] of this.all) {
      lit.since += ms;
      if (!lit.comes) { continue; }
      const to = lit.to === undefined ? you : where(lit.to);
      if (!to) { [lit.comes, lit.to] = [undefined, undefined]; continue; }
      lit.came = (lit.came ?? 0) + ms / 1000;
      const by = (lit.to === undefined ? Rules.goes(lit.came) : HallSparks.slow) * ms / 1000;
      const [dx, dy] = [to[0] - lit.at[0], to[1] - lit.at[1]], far = Math.hypot(dx, dy);
      if (far <= by + 0.2) {
        this.all.delete(id);
        if (lit.to === undefined) { yours(); } else { had(lit.to); }
        continue;
      }
      lit.at = [lit.at[0] + dx / far * by, lit.at[1] + dy / far * by];
    }
  }
}
