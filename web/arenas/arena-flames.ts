import { Pointing, type Point } from 'kyr-cartographer';
import type { Effect } from '../effects/effect-types';
import type { ArenaPerson } from './arena-person';
import type { Arena, Fire, Standing } from './arena-types';

// A flame that is carried in the hand, which goes out as whoever has it comes into a room that it does not live in
// (Errand.within); and what it has lit.
export class ArenaFlames {
  // How high a hand holds it, and how far before them, in squares.
  static readonly high = 0.74;
  private static readonly before = 0.34;
  private readonly rooms: readonly Standing[];
  private readonly fires: readonly { key: string; fire: Fire }[];
  constructor(private readonly arena: Arena, private readonly person: ArenaPerson) {
    this.rooms = (arena.pointed ?? []).filter(p => p.what === 'room');
    this.fires = (arena.opened ?? []).flatMap(({ key, fire }) => fire ? [{ key, fire }] : []);
  }
  get lit(): boolean { return !!this.person.flame; }
  // Asked on every tick. A way between two rooms is neither of them, and it lives on there.
  at(at: Point): void {
    const { person, person: { flame }, arena: { errands = [] } } = this;
    if (!flame) { return; }
    const room = Pointing.at(this.rooms, at)?.name;
    if (!errands.includes(flame) || room !== undefined && !flame.within!.includes(room)) { person.out(); }
  }
  // In the right hand of somebody who faces so.
  static hand([x, y]: Point, facing: number): Point {
    const way = facing + 0.5;
    return [x + Math.cos(way) * this.before, y + Math.sin(way) * this.before];
  }
  // All of it that burns, for a painter that draws fires.
  marks({ at, facing }: { at: Point; facing: number }): Effect[] {
    const burns = { substance: 'fire', shape: 'ball' } as const;
    const lit = this.fires.filter(f => this.person.gave(f.key)).map(({ fire }): Effect =>
      ({ ...burns, key: fire.name, at: fire.at, size: fire.wide, high: fire.high, bright: fire.bright,
        reach: fire.reach * 1.6 }));
    return [...lit, ...this.lit ? [{ ...burns, key: 'flame', at: ArenaFlames.hand(at, facing), size: 0.05,
      high: ArenaFlames.high + 0.16, bright: 0.3, reach: 4 }] : []];
  }
}
