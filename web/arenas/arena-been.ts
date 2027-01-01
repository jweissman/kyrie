import { Pointing, type Point } from 'kyr-cartographer';
import type { Arena, Standing } from './arena-types';

// Which rooms of an arena somebody has stood in, by name, and which ways between them: kept by them as they go from one
// to another (ArenaPerson).
export class ArenaBeen {
  private left: readonly Standing[];
  private square = '';
  constructor({ pointed = [] }: Arena, private readonly been: Set<string>) {
    this.left = pointed.filter(p => (p.what === 'room' || p.what === 'way') && !been.has(p.name));
  }
  // Asked on every tick, and looked for only as they come onto another square.
  at([x, y]: Point): void {
    const square = `${Math.floor(x)} ${Math.floor(y)}`;
    if (square === this.square) { return; }
    this.square = square;
    const on = Pointing.at(this.left, [x, y]);
    if (on) { this.been.add(on.name); this.left = this.left.filter(p => p !== on); }
  }
}
