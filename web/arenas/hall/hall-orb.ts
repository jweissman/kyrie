import type { Point } from 'kyr-cartographer';
import { HallClock } from '../../../src/survival/hall-clock';
import type { Receipt } from '../../../src/survival/hall-types';
import type { Four } from '../../effects/spells/piece';
import { Orb, type Orbed } from '../../effects/spells/orb';
import type { Where } from './hall-blade';

interface Ball { key: string; who: string; at: Point; far: number; lies: Four; clear: number; since: number;
  left: number; pushed?: Point; hit: number; broke?: number }

// The ball of force that somebody is shut in (HallShut), as the page carries it: it goes where whoever is in it is, and
// turns by as much as it has gone.
export class HallOrb {
  // How long it takes to close, in milliseconds; and how long it is clear after it was pushed, in seconds.
  private static readonly is = { closes: 340, clears: 0.9, least: 0.25 } as const;
  private all: Ball[] = [];
  private many = 0;
  clear(): void { this.all = []; }
  told(r: Receipt): void {
    if (r.kind === 'shuts') {
      this.all.push({ key: `orb/${++this.many}`, who: r.who, at: r.at, far: r.far, lies: [0.33, 0.2, 0.1, 0.917],
        clear: 1, since: 0, left: (r.until - r.tick) / HallClock.ticks * 1000, hit: 9 });
    }
    const one = r.kind === 'rolls' || r.kind === 'opens' ? this.all.find(b => b.who === r.who) : undefined;
    if (one && r.kind === 'rolls') { Object.assign(one, { pushed: r.way, hit: 0, clear: 1 }); }
    if (one && r.kind === 'opens') { one.broke ??= 0; }
  }
  on(ms: number, where: Where): void {
    const { clears, least } = HallOrb.is, s = ms / 1000;
    for (const one of this.all) {
      const at = where(one.who) ?? one.at, went: Point = [at[0] - one.at[0], at[1] - one.at[1]];
      const fast = Math.hypot(...went) / (s || 1);
      [one.at, one.lies] = [at, Orb.rolled(one.lies, went, one.far)];
      one.since += ms;
      one.hit += s;
      one.left -= ms;
      // It is clear while it rolls, and again just before it goes.
      const wants = Math.max(least, Math.min(1, fast / 6), one.left < 900 ? 1 : 0);
      one.clear = Math.max(wants, one.clear * Math.exp(-s / clears));
      if (one.broke !== undefined) { one.broke += s; }
    }
    this.all = this.all.filter(b => (b.broke ?? 0) <= Orb.lasts.breaks);
  }
  shown(still: boolean): Orbed[] {
    return this.all.map(({ key, at, far, lies, clear, since, pushed, hit, broke }) => ({ key, at, far, lies, clear,
      rises: still ? 1 : Math.min(1, since / HallOrb.is.closes), since: still ? 9 : hit,
      ...pushed && { pushed }, ...broke !== undefined && { broke } }));
  }
}
