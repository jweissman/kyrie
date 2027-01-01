import type { Point } from 'kyr-cartographer';
import type { ArenaDraws } from './arena-draws';

// What the rules say of somebody that can strike and be struck, as plain values: their hit points and armour class,
// what is added to their blow's die of twenty, and the die of its harm with what is added to that. They are written by
// scripts/arenas/kept.ts from the rules' own tables.
export interface Figures { hp: number; ac: number; hit: number; die: number; plus: number }

// Blows by the rules, and who is before whoever strikes.
export class ArenaBlows {
  // How far one reaches, in squares from the middle of whoever strikes, and how far to either side of their facing.
  static readonly reach = 1.45;
  static readonly wide = 1.1;
  // How many ticks a swing lasts, and at which of them it lands.
  static readonly long = 8;
  static readonly lands = 3;
  // The harm of one blow, or nothing where it does not land: twenty on the die always does, one never, and no blow that
  // lands does less than one.
  static harm(draws: ArenaDraws, by: Figures, on: Pick<Figures, 'ac'>, ...names: readonly (string | number)[]): number {
    const die = draws.die(20, 'hit', ...names);
    if (die === 1 || (die < 20 && die + by.hit < on.ac)) { return 0; }
    return Math.max(1, draws.die(by.die, 'harm', ...names) + by.plus);
  }
  static before([x, y]: Point, facing: number, at: Point, more = 0): boolean {
    const [dx, dy] = [at[0] - x, at[1] - y], far = Math.hypot(dx, dy), turn = Math.atan2(dy, dx) - facing;
    return far < this.reach + more && (far < 0.5 || Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) < this.wide);
  }
}
