import type { V } from '../figure/space';
import type { Snake } from './kinds';
import { Wings, type Pair } from './wings';

// The bones of a serpent, or of whatever else is one long body: its lengths from its neck to its tail, and its head
// and its jaw.
export const SnakeBone = { body: 0, many: 18, head: 18, jaw: 19 } as const;

// Where the joints of one are, lying straight, its head foremost.
export class SnakeFrame {
  // The ends of its lengths, from the neck back.
  readonly line: readonly V[];
  readonly step: number;
  readonly face: V;
  readonly wing: Pair;
  constructor(readonly m: Snake) {
    const { long, girth, head, wing = 0 } = m, high = girth / 2, { many } = SnakeBone;
    this.step = long / many;
    this.line = Array.from({ length: many + 1 }, (_, i): V => [long * 0.4 - i * this.step, 0, high]);
    this.face = [this.line[0]![0] + head, 0, high];
    const [x] = this.line[this.winged]!;
    this.wing = { root: [x + (wing && this.step * 0.5), girth * 0.3, high * 1.5], first: Wings.bone };
  }
  // The length of it that wings grow from.
  get winged(): number { return 4; }
  // How thick it is at the end of a length, in parts of its girth: its neck is thinner than its middle, and its tail
  // comes to a point.
  thick(i: number): number {
    const t = i / SnakeBone.many, { blunt } = this.m;
    return blunt ? 0.5 * Math.min(1, 0.86 + t, (1.04 - t) * 6)
      : 0.5 * Math.min(1, 0.56 + t * 1.9, 0.06 + (1 - t) * 2.1);
  }
}
