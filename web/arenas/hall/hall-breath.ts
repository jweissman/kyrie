import type { Point } from 'kyr-cartographer';
import type { Happening } from '../../../src/survival/hall-types';
import type { Face } from '../../../src/survival/hall-waves';
import { BlowMarks } from '../../effects/blow-marks';
import type { Effect } from '../../effects/effect-types';

// How a wave that is to come is told beforehand, by the hall (DR-745): what is heard of it, in words, with from where
// if it comes from one side; and what is seen there.
interface Sign { says: string; from?: true; seen: 'dust' | 'eyes' | 'light' | 'arcane' }

// The breath between two waves as it is heard and seen: the doors shut, who comes next is told from where they will,
// and how to have them come at once, until that has been done.
export class HallBreath {
  private static readonly signs: Readonly<Record<Face, Sign>> = {
    swarm: { says: 'There is scratching behind every wall', seen: 'dust' },
    pack: { says: 'Wolves are heard', from: true, seen: 'eyes' },
    file: { says: 'Many feet in step are heard', from: true, seen: 'dust' },
    slings: { says: 'A light goes along the gallery', seen: 'light' },
    dead: { says: 'Dust falls from the lintels, under a slow tread', seen: 'dust' },
    circle: { says: 'Low voices are heard, all together,', from: true, seen: 'arcane' },
    spear: { says: 'One pair of feet is heard, and no more,', from: true, seen: 'light' },
  };
  // For how long the sign of one is seen, and how often dust falls, in milliseconds; how far the light goes.
  private static readonly lasts = 4200;
  private static readonly falls = 700;
  private static readonly goes = 5;
  private next?: { faces: readonly Face[]; at: Point; since: number };
  // Whether whoever plays has called them by a knock, and whether they have been told of a level that waits.
  private called = false;
  private kept = false;
  // A word for the line over the hall, once.
  private line?: string;
  clear(): void { [this.next, this.line] = [undefined, undefined]; }
  on(ms: number): void { if (this.next && (this.next.since += ms) > HallBreath.lasts) { this.next = undefined; } }
  says(): string | undefined {
    const { line } = this;
    this.line = undefined;
    return line;
  }
  told(r: Happening, you: Point): void {
    if (r.kind === 'wave') { this.next = undefined; }
    if (r.kind === 'calls') { this.called = true; }
    if (r.kind === 'level' && !r.offers && !this.kept) {
      this.kept = true;
      this.line = 'What this level brings is chosen when they have gone.';
    }
    if (r.kind !== 'tells') { return; }
    this.next = { faces: r.faces, at: r.at, since: 0 };
    const heard = r.faces.map(f => `${HallBreath.heard(f, r.at, you)}.`).join(' ');
    this.line = this.called ? heard : `${heard} Knock at a door, and they come at once.`;
  }
  static heard(face: Face, at: Point, you: Point): string {
    const { says, from } = HallBreath.signs[face];
    return from ? `${says} to the ${HallBreath.side(at, you)}` : says;
  }
  private static side([x, y]: Point, [ax, ay]: Point): string {
    const sides = ['east', 'south', 'west', 'north'] as const;
    return sides[(Math.round(Math.atan2(y - ay, x - ax) / (Math.PI / 2)) + 4) % 4]!;
  }
  // It comes and goes once, softly.
  marks(still: boolean): Effect[] {
    const { next } = this;
    if (!next) { return []; }
    const s = next.since / HallBreath.lasts, part = Math.sin(Math.PI * Math.min(1, s));
    return next.faces.flatMap((face, n) => this.sign(HallBreath.signs[face].seen, n, { part, still, ...next }));
  }
  private sign(seen: Sign['seen'], n: number, { at: [x, y], part, since, still }: { at: Point; part: number;
    since: number; still: boolean }): Effect[] {
    const key = `breath/${n}`, { falls, goes, lasts } = HallBreath;
    if (seen === 'dust') {
      return [-1.6, -0.5, 0.6, 1.7].flatMap((aside, i) => {
        const age = still ? 200 : (since + i * 170) % falls;
        return BlowMarks.puff({ key: `${key}/${i}`, at: [x + aside, y], up: 1.5 - age / falls, way: [0, 1], wide: 0.8,
          since: age / 1000 }) ?? [];
      });
    }
    if (seen === 'eyes') {
      return [-0.9, 0, 1].flatMap((aside, i) => [-0.09, 0.09].map((eye): Effect => ({ key: `${key}/${i}/${eye}`,
        at: [x + aside + eye, y + i % 2 * 0.3], high: 0.5, substance: 'eyes', shape: 'ball', size: 0.05, strong: part,
        reach: 0.8, bright: 0.5 * part })));
    }
    const along = still || seen === 'arcane' ? 0 : (since / lasts - 0.5) * goes;
    return [{ key, at: [x + along, y], substance: seen === 'light' ? 'radiance' : 'arcane', shape: 'none', size: 1,
      reach: 5, bright: 1.6 * part }];
  }
}
