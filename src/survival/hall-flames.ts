import { HallClock } from './hall-clock';
import { HallSpace } from './hall-space';
import type { Around, Stands } from './hall-standing';
import type { Body, Place } from './hall-types';

// Burning Hands in a slot: flames out of both hands, held for a while the way one goes, which whoever plays may turn
// over the foes. Everyone whom they come upon is burnt once in each burning. It waits for somebody, and so one has to
// go at them, or turn and stand.
export class HallFlames implements Stands {
  readonly ability = 'burning_hands';
  // The books' fifteen feet, in squares, and a quarter of a turn; and how many seconds to the next.
  static readonly far = 3;
  // They go further for whoever is greater: a square and a half further at the sixteenth level.
  private get far(): number { return HallFlames.far + Math.min(2, (this.around.level() - 1) * 0.1); }
  private static readonly half = Math.PI / 4;
  private static readonly every = 4.5;
  // For how many seconds they are held; how long it is before they are out; and how many ticks from one telling of what
  // burns on the floor to the next.
  static readonly lasts = 1.7;
  private static readonly gathers = 0.16;
  private static readonly tells = 6;
  private ready = 0;
  // turns: how far round they are swept in a second, however quickly whoever holds them turns about.
  private static readonly turns = 4;
  private held?: { since: number; met: Set<string>; aim: number };
  // fire: told of where the flames have gone.
  constructor(private readonly around: Around, private readonly fire: (at: Place, far: number) => void) {}
  // How many ticks until it can go off again.
  rests(tick: number): number { return Math.max(0, this.ready - tick); }
  on(tick: number): void {
    const { around, around: { player: { at } } } = this, way = around.way();
    if (this.held) { this.sweeps(tick, this.held); return; }
    if (tick < this.ready || !around.foes().some(f => this.in(f, way))) { return; }
    this.ready = tick + HallFlames.every * HallClock.ticks;
    this.held = { since: tick, met: new Set(), aim: Math.atan2(way[1], way[0]) };
    around.say({ kind: 'fans', at, way, far: this.far, lasts: HallFlames.lasts });
  }
  // The way that they are held now, which comes round to the way one goes.
  private round(held: NonNullable<HallFlames['held']>): Place {
    const { around } = this, [x, y] = around.way(), most = HallFlames.turns / HallClock.ticks;
    const off = Math.atan2(y, x) - held.aim, turn = Math.atan2(Math.sin(off), Math.cos(off));
    held.aim += Math.max(-most, Math.min(most, turn));
    const way: Place = [Math.cos(held.aim), Math.sin(held.aim)];
    if (Math.abs(turn) > 1e-3) { around.say({ kind: 'sweeps', way }); }
    return way;
  }
  private sweeps(tick: number, held: NonNullable<HallFlames['held']>): void {
    const { around, around: { player: { at } } } = this, { gathers, lasts, tells } = HallFlames, { far } = this;
    const { since, met } = held, way = this.round(held);
    const gone = (tick - since) / HallClock.ticks - gathers;
    if (gone < 0) { return; }
    if (gone > lasts - gathers) { this.held = undefined; return; }
    for (const foe of around.foes()) {
      const { id } = foe.fighter;
      // They go out as fast as they are seen to.
      if (met.has(id) || HallSpace.far(at, foe.at) - foe.round > gone * HallFlames.pace || !this.in(foe, way)) {
        continue; }
      met.add(id);
      around.falls(this.ability, foe, String(since));
    }
    if ((tick - since) % tells === 0) { this.fire([at[0] + way[0] * far / 2, at[1] + way[1] * far / 2], far / 2); }
  }
  // How many squares of it they go in a second.
  private static readonly pace = 12;
  private in({ at, round }: Body, [x, y]: Place): boolean {
    const { player: { at: from }, ground } = this.around, [dx, dy] = [at[0] - from[0], at[1] - from[1]];
    const far = HallSpace.far(from, at), aside = Math.atan2(round, far || 1);
    return far - round <= this.far && ground.clear(from, at)
      && Math.acos(Math.max(-1, Math.min(1, (dx * x + dy * y) / (far || 1)))) <= HallFlames.half + aside;
  }
}
