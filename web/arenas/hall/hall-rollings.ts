import type { Happening } from '../../../src/survival/hall-types';
import { FireBurst, type Burst } from '../../effects/spells/fire-burst';
import { FireParts, type Shown } from '../../effects/spells/fire-parts';
import { Rolling, type Trail } from '../../effects/spells/rolling';
import type { HallSpells } from './hall-spells';

// The flaming spheres of a run (HallSphere), as they are seen by a painter of effects: each ball as the page carries it
// (HallSpells), the fire that they have left on the stones, and where one has burst.
export class HallRollings {
  // No more lengths of fire are seen at once than so many.
  private static readonly most = 70;
  private lines: Trail[] = [];
  private bursts: (Burst & { t: number })[] = [];
  private many = 0;
  clear(): void { [this.lines, this.bursts] = [[], []]; }
  told(r: Happening): void {
    if (r.kind === 'trails') {
      this.lines.push({ key: `trail/${++this.many}`, from: r.from, at: r.at, t: 0, lasts: r.lasts });
      if (this.lines.length > HallRollings.most) { this.lines.shift(); }
    }
    if (r.kind === 'bursts' && r.of) { this.bursts.push({ key: `rolled/${++this.many}`, to: r.at, far: r.far, t: 0 }); }
  }
  on(ms: number): void {
    for (const one of [...this.lines, ...this.bursts]) { one.t += ms / 1000; }
    this.lines = this.lines.filter(l => l.t < l.lasts + Rolling.soot);
    this.bursts = this.bursts.filter(b => b.t < FireBurst.times.scorch);
  }
  shown({ balls }: HallSpells, still: boolean): Shown {
    return FireParts.all([Rolling.line(this.lines, still), ...[...balls].map(([id, { at, round, spin, late, since }]) =>
      Rolling.ball({ key: `sphere/${id}`, at, round, spin, goes: late, t: since }, still)),
    ...this.bursts.map(b => Rolling.burst(b, b.t, still))]);
  }
}
