import type { Point } from 'kyr-cartographer';
import type { Receipt } from '../../../src/survival/hall-types';
import { Blade } from '../../effects/spells/blade';
import { FireParts as F, type Shown } from '../../effects/spells/fire-parts';
import { Orb } from '../../effects/spells/orb';
import { Shiver, type Shivers } from '../../effects/spells/shiver';
import { Ward, type Warding } from '../../effects/spells/ward';
import { WardPlain } from '../../effects/spells/ward-plain';
import type { Stood } from '../arena-painter';
import { HallBlade, type Where } from './hall-blade';
import { HallOrb } from './hall-orb';

// The things of force that go about the hall by themselves, or are set going: a sword, and a ball (DR-737).
export class HallForces {
  private readonly blade = new HallBlade();
  private readonly orb = new HallOrb();
  // Where an image of whoever plays was struck of late.
  private shivers: Shivers[] = [];
  // The glass that one has just stepped out of, between it and them; and how long since, in seconds.
  private glass?: { at: Point; off: Point; since: number };
  private static readonly is = { glass: 1.1 } as const;
  private many = 0;
  // where: of somebody, while they are up.
  constructor(private readonly where: Where) {}
  clear(): void {
    this.blade.clear();
    this.orb.clear();
    [this.shivers, this.glass] = [[], undefined];
  }
  told(r: Receipt, you: Point): void {
    this.blade.told(r, you);
    this.orb.told(r);
    if (r.kind === 'steps' && r.who === 'mirrored') { this.glass = { at: r.at, off: r.way, since: 0 }; }
    if (r.kind === 'shivers') {
      this.shivers.push({ key: `shiver/${++this.many}`, at: r.at, since: 0, last: !r.left });
    }
  }
  on(ms: number, you: Point): void {
    this.blade.on(ms, you, this.where);
    this.orb.on(ms, this.where);
    if (this.glass && (this.glass.since += ms / 1000) > HallForces.is.glass) { this.glass = undefined; }
    for (const one of this.shivers) { one.since += ms / 1000; }
    this.shivers = this.shivers.filter(s => s.since < Shiver.lasts);
  }
  private panes(): Warding[] {
    if (!this.glass) { return []; }
    const { at, off, since } = this.glass, strong = 1 - F.soft((since - 0.5) / (HallForces.is.glass - 0.5));
    return [{ key: 'glass', at, off, faces: Ward.faces(Math.atan2(off[1], off[0])), out: 0.5, large: 1.25, clear: 1,
      rises: Math.min(1, since * 7), worn: 0, rungs: [], strong }];
  }
  shown(still: boolean): Shown {
    return [...this.blade.shown(still).map(one => Blade.at(one)), ...this.orb.shown(still).map(one => Orb.at(one)),
      ...this.panes().map(one => Ward.at(one)), ...still ? [] : this.shivers.map(one => Shiver.at(one))]
      .reduce((all, one) => F.both(all, one), F.nothing);
  }
  // For a painter without effects, each among those who stand there; of the ball, the side behind whoever is in it and
  // the one before them.
  plain(still: boolean, unit: number, put: (at: Point) => [number, number]): Stood[] {
    return [...this.blade.shown(still).map((one): Stood => ({ id: one.key, at: [one.at[0], one.row], put: put(one.at),
      unit, tall: 3.2, wide: 3.6, draw: Blade.plain.bind(undefined, one) })),
    ...this.panes().map((one): Stood => ({ id: one.key, at: Ward.place(one), put: put(Ward.place(one)), unit, tall: 2,
      wide: 1.2, draw: WardPlain.draw.bind(undefined, one) })),
    ...this.orb.shown(still).flatMap(one => [-1, 1].map((side): Stood => ({ id: `${one.key}/${side}`,
      at: [one.at[0], one.at[1] + side * one.far * 0.6], put: put(one.at), unit,
      tall: one.far * 2.2, wide: one.far * 2.2, draw: Orb.plain.bind(undefined, [one, side]) })))];
  }
}
