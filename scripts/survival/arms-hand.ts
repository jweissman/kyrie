import { HallClock } from '../../src/survival/hall-clock';
import type { HallRun } from '../../src/survival/hall-run';
import { HallSpace } from '../../src/survival/hall-space';
import { HallStrokes } from '../../src/survival/hall-strokes';
import type { ArmId, Ground, Hand, Offered, Place, Receipt } from '../../src/survival/hall-types';
import { HallEyes } from './hall-eyes';

export type Fights = 'wall' | 'scythe' | 'thrower';
// How each of them weighs what it sees: whom its next stroke would meet; who stands near and would not be met; how
// dear it is to stand still; and how far off it would have the nearest of them while nothing is ready; and how dear to
// go on as they go.
interface Minds { meets: number; beside: number; still: number; off: number; gold: number;
  on: number }
// A simple hand that plays a warrior with no page (OR-14369), one for each way to win with arms: one that stands and
// lets them come, one that never stops, and one that goes for whoever can be thrown. Each looks five times in a second
// at so many ways on, and at standing, and takes the best.
export class ArmsHand {
  private static readonly minds: Readonly<Record<Fights, Minds>> = {
    wall: { meets: 1, beside: 0.7, still: 7, off: 1.6, gold: 0.1, on: 0.2 },
    scythe: { meets: 1.3, beside: 0.5, still: -4, off: 1, gold: 0.15, on: 2 },
    thrower: { meets: 0.7, beside: 1.3, still: 2, off: 1.5, gold: 0.2, on: 0.3 } };
  // What each learns, the first of them that is offered.
  private static readonly learns: Readonly<Record<Fights, readonly ArmId[]>> = {
    wall: ['planted', 'parry', 'sweep'], scythe: ['headlong', 'sweep', 'parry'], thrower: ['seize', 'parry', 'sweep'] };
  private static readonly looks = HallClock.ticks / 5;
  private static readonly ways = 16;
  private at: Place;
  private readonly ground: Ground;
  private readonly start: Place;
  private aim?: number;
  private goes: Place[] = [];
  // learns: whose things it takes, if not its own.
  private readonly learns: readonly ArmId[];
  constructor(private readonly plays: Fights, private readonly run: HallRun,
    { ground, start, learns = plays }: { ground: Ground; start: Place; learns?: Fights }) {
    this.learns = ArmsHand.learns[learns];
    [this.ground, this.start, this.at] = [ground, start, start];
  }
  // A leap takes them with it.
  heard(all: readonly Receipt[]): void {
    const leaps = all.find(r => r.kind === 'leaps');
    if (leaps?.kind === 'leaps') {
      const many = Math.round(leaps.lasts * HallClock.ticks), [x, y] = leaps.at, [a, b] = leaps.to;
      this.goes = Array.from({ length: many }, (_, i): Place =>
        [x + (a - x) * (i + 1) / many, y + (b - y) * (i + 1) / many]);
    }
  }
  private takes({ spells }: Offered): number {
    return Math.max(0, spells.indexOf(this.learns.find(id => spells.includes(id))!));
  }
  next(): { at: Place; hand: Hand } {
    const { run, run: { offers, fight: { tick, player }, standing: { pace, ready } } } = this;
    if (offers) { return { at: this.at, hand: { takes: this.takes(offers) } }; }
    const aloft = this.goes.shift();
    if (aloft) { return { at: this.at = aloft, hand: {} }; }
    if (tick % ArmsHand.looks === 0) { this.aim = this.best(pace); }
    if (this.aim !== undefined) {
      const by = pace / HallClock.ticks;
      this.at = this.ground.stood([this.at[0] + Math.cos(this.aim) * by, this.at[1] + Math.sin(this.aim) * by],
        player.round);
    }
    const near = ready < 1 ? [] : run.fight.foes.filter(f => HallSpace.far(f.at, this.at) < 7);
    return { at: this.at, hand: near.length < 8 ? {} : { signs: this.thickest(near.map(f => f.at)) } };
  }
  // Where the most of them stand close together.
  private thickest(all: readonly Place[]): Place {
    const many = all.map(at => all.filter(p => HallSpace.far(p, at) < 2).length);
    return all[many.indexOf(many.reduce((a, b) => Math.max(a, b)))]!;
  }
  private best(pace: number): number | undefined {
    const ways = [undefined, ...Array.from({ length: ArmsHand.ways }, (_, i) => i * 2 * Math.PI / ArmsHand.ways)];
    const worth = ways.map(way => this.worth(way, pace));
    return ways[worth.indexOf(worth.reduce((a, b) => a > b ? a : b))];
  }
  private worth(aim: number | undefined, pace: number): number {
    const { run: { fight, standing: { hp, of } }, ground, plays } = this, mind = ArmsHand.minds[plays];
    const far = pace * 0.4;
    const to: Place = aim === undefined ? this.at
      : ground.stood([this.at[0] + Math.cos(aim) * far, this.at[1] + Math.sin(aim) * far], 0.42);
    const all = fight.foes.filter(f => HallSpace.far(f.at, this.at) < 12);
    const { reach, arc } = HallStrokes.wields(fight.player);
    // Each of them comes on as far as it can in that time, and no nearer than its bite.
    const foes = all.map(f => {
      const off = HallSpace.far(f.at, to), come = f.kind === 'ogre' ? 1 : 1.6;
      return { at: HallSpace.toward(f.at, to, Math.max(0, Math.min(come, off - 0.9))), off: Math.max(0.5, off - come),
        round: f.round };
    });
    const nearest = foes.reduce((a, f) => Math.min(a, f.off), 99), first = foes.find(f => f.off === nearest);
    const face = aim ?? (first ? Math.atan2(first.at[1] - to[1], first.at[0] - to[0]) : 0);
    let met = 0, beside = 0;
    for (const { at, round } of foes) {
      const off = HallSpace.far(at, to), turn = Math.atan2(at[1] - to[1], at[0] - to[0]) - face;
      const before = Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) < arc / 2;
      if (before && off < reach + round + 0.42) { met++; } else if (off < 1.6) { beside++; }
    }
    // One who is badly hurt is the more careful.
    const fear = hp < of * 0.35 ? 2.5 : 1, moved = HallSpace.far(this.at, to);
    return mind.meets * Math.min(6, met) - mind.beside * fear * beside - HallEyes.harm(fight, to,
      0.5) - this.crowded(foes, to) * fear
      + (aim === undefined ? mind.still : moved < far / 2 ? -2 : 0) - 0.25 * Math.max(0, nearest - mind.off)
      + (aim !== undefined && this.aim !== undefined ? mind.on * Math.cos(aim - this.aim)
        : 0) + this.gold(to) * mind.gold
      - 0.04 * HallSpace.far(to, this.start);
  }
  // More about a place than can be met by any stroke.
  private crowded(foes: readonly { at: Place }[], to: Place): number {
    return Math.max(0, foes.filter(f => HallSpace.far(f.at, to) < 1.7).length - 5) * 0.8;
  }
  private gold(to: Place): number {
    return this.run.sparks.lying.reduce((n, s) => Math.max(n, 6 - HallSpace.far(s.at, to)), 0);
  }
}
