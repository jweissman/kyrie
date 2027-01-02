import type { Modifiers } from './modifiers';

// How fast a creature goes on foot where it is walked by the hand, as a share of its ordinary pace, which is 1 at the
// first level (OR-14301; the owner, 1 January). A hundredth more for each level after, and what it wears and is under
// besides, each added and none multiplied; then half of it all for one who carries more than they can (Burden, and
// belongings.kyr's laden). A fight by turns reads none of it, nor does a journey, which goes by the world's own measure
// (ActionTime).
export class Pace {
  // How many squares that is in a second, for whoever is walked by the hand, in the hall and on every other floor: a
  // rat that is after them is left behind (the owner, 2 January).
  static readonly foot = 8;
  // In hundredths: for each level after the first.
  static readonly level = 1;
  static of({ level, modifiers, laden = false }: { level: number; modifiers: Pick<Modifiers, 'pace'>; laden?: boolean }):
    number {
    const all = Math.max(0, 100 + Pace.level * (level - 1) + (modifiers.pace ?? 0)) / 100;
    return laden ? all / 2 : all;
  }
}
