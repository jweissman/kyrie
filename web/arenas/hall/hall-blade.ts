import type { Point } from 'kyr-cartographer';
import { HallClock } from '../../../src/survival/hall-clock';
import type { Receipt } from '../../../src/survival/hall-types';
import { Blade, type Bladed } from '../../effects/spells/blade';
import { FireParts as F } from '../../effects/spells/fire-parts';

// Where somebody is that it goes for, while they are up.
export type Where = (who: string) => Point | undefined;

// A sword of force (HallSword), as the page carries it by the frame between what the rules say of it: it hovers at the
// shoulder of whoever plays, flies at somebody, is drawn back, and comes down as the rules have it strike.
export class HallBlade {
  // How long it takes to rise and to go; how quickly it comes to where it would be; for how long before a blow it is
  // drawn back, and how long the blow takes, and for how long it stays at the end of that, and its light; in
  // milliseconds. off: how far its hilt is from whom it strikes, in squares, and up: how high.
  private static readonly is = { rises: 360, goes: 300, comes: 85, back: 300, cuts: 105, stays: 170, light: 260,
    off: 1.05, up: 0.95 } as const;
  // To which turns it is drawn back, comes down and is held up, of one that strikes to the right.
  private static readonly turns = { back: 2.45, down: -0.75, held: 1.45 } as const;
  private at: Point = [0, 0];
  private up = 0;
  private turn: number = HallBlade.turns.held;
  private since = 0;
  // How long it has yet to be there, and since when it has been going.
  private left = 0;
  private gone?: number;
  private foe?: { who: string; left: number };
  private hit?: { at: Point; way: Point; since: number; right: boolean };
  clear(): void { [this.left, this.gone, this.foe, this.hit] = [0, undefined, undefined, undefined]; }
  private get is(): boolean { return this.left > 0 || this.gone !== undefined; }
  told(r: Receipt, you: Point): void {
    if (r.kind === 'hovers' && r.until <= r.tick) { this.left = 0; if (this.is || this.since) { this.gone ??= 0; } }
    if (r.kind === 'hovers' && r.until > r.tick) {
      this.clear();
      this.left = (r.until - r.tick) / HallClock.ticks * 1000;
      [this.at, this.up, this.since, this.turn] = [[you[0] + 0.7, you[1] - 0.1], 1, 0, HallBlade.turns.held];
    }
    if (r.kind === 'aims') { this.foe = { who: r.who, left: r.lasts * 1000 }; }
    if (r.kind === 'hews') { this.hit = { at: r.at, way: r.way, since: 0, right: r.way[0] >= 0 }; }
  }
  on(ms: number, you: Point, where: Where): void {
    if (!this.is) { return; }
    this.since += ms;
    if (this.gone !== undefined) { this.gone += ms; } else if ((this.left -= ms) <= 0) { this.gone = 0; }
    if (this.hit) { this.hit.since += ms; }
    if (this.foe) { this.foe.left -= ms; }
    if ((this.gone ?? 0) > HallBlade.is.goes) { this.clear(); return; }
    this.moves(ms, you, where);
  }
  private moves(ms: number, you: Point, where: Where): void {
    const { foe, hit } = this, { comes, back, stays, cuts, off, up } = HallBlade.is, { turns } = HallBlade;
    const on = foe && where(foe.who), struck = hit && hit.since < cuts + stays ? hit : undefined;
    let to: Point = [you[0] + 0.72, you[1] - 0.1], high = 1.05 + 0.07 * Math.sin(this.since / 380), right = true;
    let turn: number = turns.held;
    if (struck) {
      right = struck.right;
      const part = Math.min(1, struck.since / cuts);
      turn = turns.back + (turns.down - turns.back) * (1 - (1 - part) ** 2);
      [to, high] = [this.at, this.up];
    } else if (foe && on) {
      const [dx, dy] = [on[0] - you[0], on[1] - you[1]], far = Math.hypot(dx, dy) || 1;
      right = dx >= 0;
      // At their side, toward whoever plays; and a little lower than it was raised as it comes down.
      [to, high] = [[on[0] - (right ? off : -off), on[1] - 0.25 * dy / far + 0.05], up];
      turn = turns.held + (turns.back - turns.held) * F.soft(1 - (foe.left - 40) / back);
    }
    const near = 1 - Math.exp(-ms / comes), want = right ? turn : Math.PI - turn;
    this.at = [this.at[0] + (to[0] - this.at[0]) * near, this.at[1] + (to[1] - this.at[1]) * near];
    this.up += (high - this.up) * near;
    this.turn = struck ? want : this.turn + (want - this.turn) * (1 - Math.exp(-ms / 70));
  }
  // For whoever would have nothing move it is held upright where it is, and only its light says that it strikes.
  shown(still: boolean): Bladed[] {
    if (!this.is) { return []; }
    const { at, up, turn, since, gone = 0, hit } = this, { rises, goes, cuts, light } = HallBlade.is;
    const back = hit && (hit.right ? HallBlade.turns.back : Math.PI - HallBlade.turns.back);
    const swept = hit && !still && hit.since < cuts + light
      ? [back!, 1 - F.soft((hit.since - cuts) / light)] as const : undefined;
    // It is before whoever it strikes, however near the eye they are.
    const row = Math.max(at[1], hit && hit.since < 400 ? hit.at[1] : at[1]) + 0.07;
    return [{ key: 'blade', at, up, turn: still ? HallBlade.turns.held : turn, row, much: 1 - gone / goes,
      rises: still ? 1 : Math.min(1, since / rises), since: still ? 0 : since / 1000,
      ...swept && { swept }, ...hit && hit.since / 1000 < Blade.lasts.flecks
        && { hit: { at: hit.at, way: hit.way, since: hit.since / 1000 } } }];
  }
}
