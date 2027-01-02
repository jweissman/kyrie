import type { Point } from 'kyr-cartographer';
import type { Ground, Happening } from '../../../src/survival/hall-types';
import { BurningHands, type Aimed, type Jets } from '../../effects/spells/burning-hands';
import { FireParts, type Held, type Shown } from '../../effects/spells/fire-parts';
import { ArenaFigure } from '../arena-figure';
import { Deeds } from '../figure/deeds';
import { HallFalls } from './hall-falls';
import type { Rat } from './hall-rats';
import { HallSpells } from './hall-spells';
import { HallTaken } from './hall-taken';

// One burning of both hands: since when, in seconds; how long it is held, and how far it goes; the moments of it, and
// where it has been on the floor. aim: which way it is held, by the compass, and to: which way the rules last said;
// turned: how far round that is from the way whoever plays holds theirs. from: where it goes out, if from another.
interface Burning { id: number; aim: number; to: number; turned: number; from?: Point; since: number; lasts: number;
  far: number; large: number; aimed: Aimed[]; burnt: { at: Point; t: number }[] }

// The flames out of the hands of whoever plays (HallFlames), as the page carries them by the frame: where the hands
// were, and which way they were held, at every frame of late, which all that is seen of them is a function of.
export class HallJets {
  all: Burning[] = [];
  private many = 0;
  // How long ago what is still in the air can have left a hand; and how often the floor is marked, both in seconds.
  private static readonly kept = BurningHands.times.runs + 0.1;
  private static readonly marks = 0.14;
  // within: the play, whose ground tells whether nothing stands between two places that stops a flame.
  constructor(private readonly within?: { readonly ground: Pick<Ground, 'clear' | 'goes'> }) {}
  clear(): void { this.all = []; }
  // level: of whoever plays; their flames are the greater for it.
  // you: where they are.
  told(r: Happening, level = 1, you?: Point): void {
    if (r.kind === 'sweeps') {
      for (const one of this.all) { one.to = Math.atan2(r.way[1], r.way[0]) + one.turned; }
    }
    if (r.kind === 'ebbs') { for (const one of this.all) { one.lasts = Math.min(one.lasts, one.since); } }
    if (r.kind === 'fans') {
      const aim = Math.atan2(r.way[1], r.way[0]), { turned = 0 } = r;
      this.all.push({ id: ++this.many, aim, to: aim, turned, ...HallSpells.others(r.at, you) && { from: r.at },
        since: 0, lasts: r.lasts ?? 0.4, far: r.far,
        large: HallTaken.grown(level), aimed: [], burnt: [] });
    }
  }
  // Which way the hands are held, by the compass.
  get aim(): number { return this.all.findLast(o => !o.turned && !o.from)?.aim ?? 0; }
  // facing: which way whoever plays faces, whose arms go only so far round from it, wherever the fire is sent.
  on(ms: number, you: Point, facing = this.aim): void {
    for (const one of this.all) {
      const at = one.from ?? you;
      one.since += ms / 1000;
      const { since, lasts, aimed, burnt, far } = one, { runs } = BurningHands.times, { kept, marks } = HallJets;
      if (since > lasts + runs) { continue; }
      // The rules say it thirty times a second, and it goes to that evenly.
      one.aim += HallJets.turn(one.to - one.aim) * (1 - Math.exp(-ms / 45));
      const { aim } = one, way: Point = [Math.cos(aim), Math.sin(aim)];
      const held = one.from || one.turned ? aim : facing + Deeds.across(aim - facing);
      const hands = [HallJets.hand(at, held, -1), HallJets.hand(at, held, 1)] as const;
      aimed.push({ t: since, hands, way, ...this.stopped(at, way, far) });
      while (aimed[1] && aimed[1].t < since - kept) { aimed.shift(); }
      if (since > 0.4 && since < lasts + 0.2 && since - (burnt.at(-1)?.t ?? 0) > marks) {
        const off = Math.min(far * (0.55 + 0.42 * (burnt.length * 0.618 % 1)), aimed.at(-1)?.open ?? Infinity);
        burnt.push({ at: [at[0] + way[0] * off, at[1] + way[1] * off], t: since });
      }
    }
    this.all = this.all.filter(one => one.since < BurningHands.over(one));
  }
  // How far from the hands the stone is that they are held toward, if it is near enough to stop what they send.
  private stopped([x, y]: Point, way: Point, far: number): { open?: number } {
    let [from, to] = [0, far * 1.4], off = to;
    for (let i = 0; i < 7; i++, off = (from + to) / 2) {
      const ground = this.within?.ground, end: Point = [x + way[0] * off, y + way[1] * off];
      const open = (ground?.goes ? ground.goes([x, y], end) : ground?.clear([x, y], end)) ?? true;
      if (open) { from = off; } else { to = off; }
      if (from === to) { return {}; }
    }
    return { open: Math.max(0.15, from - 0.45) };
  }
  private static turn(by: number): number { return Math.atan2(Math.sin(by), Math.cos(by)); }
  // Where a hand is that is held out, of somebody who stands at a place and faces one way. side: -1 for the left.
  private static hand([x, y]: Point, facing: number, side: number): Held {
    const [right, before, up] = Deeds.spread(side), { tall } = ArenaFigure;
    const [c, s] = [Math.cos(facing) * tall, Math.sin(facing) * tall];
    return { at: [x + c * before - s * right, y + s * before + c * right], up: up * tall };
  }
  // How far out both of their arms are, from 0 to 1.
  get held(): number {
    const last = this.all.at(-1), { soft } = FireParts;
    return last ? soft(last.since / 0.14) * (1 - soft((last.since - last.lasts - 0.05) / 0.3)) : 0;
  }
  // Who stands so near, and how wide each is. thrown: how far a blow may have moved one from where they stand.
  private static readonly thrown = 4;
  private static among(rats: ReadonlyMap<number, Rat>, [x, y]: Point, { far, still }: { far: number;
    still: boolean }): Jets['among'] {
    const out: { at: Point; round: number }[] = [], most = far + this.thrown;
    for (const rat of rats.values()) {
      if (rat.dead !== undefined || Math.abs(rat.at[0] - x) > most || Math.abs(rat.at[1] - y) > most) { continue; }
      const at = HallFalls.at(rat, still);
      if (Math.hypot(at[0] - x, at[1] - y) < far) { out.push({ at, round: HallTaken.of[rat.kind].round }); }
    }
    return out;
  }
  shown(rats: ReadonlyMap<number, Rat>, still: boolean): Shown {
    const out: Shown[] = [];
    for (const { id, since, ...how } of this.all) {
      const at = how.aimed.at(-1)?.hands[0].at ?? [0, 0], one: Jets = { key: `jets/${id}`, ...how,
        among: HallJets.among(rats, at, { far: how.far + 1, still }) };
      out.push(still ? BurningHands.still(one, since) : BurningHands.at(one, since));
    }
    return FireParts.all(out);
  }
}
