import { Pointing, type Point } from 'kyr-cartographer';
import type { Effect } from '../effects/effect-types';
import type { Bearing } from './arena-figure';
import type { ArenaPerson } from './arena-person';
import type { Arena, Fire, Standing } from './arena-types';
import { LightHeld } from './figure/light-held';

// A flame that is carried in the hand, which goes out as whoever has it comes into a room that it does not live in
// (Errand.within); and what it has lit.
export class ArenaFlames {
  // How far the flame is over the hand, in squares.
  private static readonly over = 0.16;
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
  // In the free hand of somebody who goes so: the floor under it, by which it is before them or behind; and how far up
  // the page from there it is seen.
  static held(bearing: Bearing & { at: Point }): { at: Point; up: number } {
    const { at: [x, y] } = bearing, { off: [across, down], up } = LightHeld.by(bearing);
    return { at: [x + across, y + down], up };
  }
  // All of it that burns, for a painter that draws fires. So near to a hand, a whole flame would paint whoever holds it
  // in its own colour: there is little of it, and it is the brighter for that on the floor about them.
  marks(bearing: Bearing & { at: Point }): Effect[] {
    const burns = { substance: 'fire', shape: 'ball' } as const;
    const lit = this.fires.filter(f => this.person.gave(f.key)).map(({ fire }): Effect =>
      ({ ...burns, key: fire.name, at: fire.at, size: fire.wide, high: fire.high, bright: fire.bright,
        reach: fire.reach * 1.6 }));
    if (!bearing.light) { return lit; }
    const { at, up } = ArenaFlames.held(bearing);
    return [...lit, { ...burns, key: 'flame', at, size: 0.05, high: up + ArenaFlames.over, bright: 0.7, strong: 0.3,
      reach: 4 }];
  }
}
