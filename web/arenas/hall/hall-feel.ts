import type { Point } from 'kyr-cartographer';
import type { Happening } from '../../../src/survival/hall-types';
import type { Effect } from '../../effects/effect-types';
import { BlowFelt } from '../blow-felt';
import type { Ring } from '../arena-painter';
import type { Dealt } from './hall-blows-seen';

// What of their own doings whoever plays feels: the ring let go, a level, a thing found, gold come to them, and a
// blow that they have taken.
type Felt = 'signed' | 'level' | 'found' | 'gold' | 'hurt';
interface Moment { since: number; way: Point; hard: number }

// What whoever plays does and takes, felt as well as seen (OR-14332): the view is pushed the way that a blow goes, and
// back from the ring as it is let go; rings go out over the floor; the foes are held for a few frames before it; and
// their own ring swells as gold comes. Each is a function of how long since alone, and the rules know of none of it.
export class HallFeel {
  private readonly all = new Map<Felt, Moment>();
  // How long each lasts, in milliseconds.
  private static readonly lasts = { signed: 620, level: 700, found: 420, gold: 190,
    hurt: 240 } as const;
  // How far the view is pushed by the ring, and by a blow, the least and the most, in points of the page.
  private static readonly pushed = { signed: 13, hurt: [4, 12] } as const;
  // For how long the foes are held still as the ring is let go: three frames, and never whoever plays.
  private static readonly holds = 50;
  // How wide the rings that go out are, at first and at the last, in squares, and how thick at first. Of the signature
  // it is the sphere itself that goes out (HallNovas).
  private static readonly from = 0.66;
  private static readonly rings = { level: { far: 5, thick: 5 },
    found: { far: 1.9, thick: 3 } } as const;
  // How heavy the blows are that are struck there, by whomever.
  readonly blows = new BlowFelt();
  clear(): void { this.all.clear(); this.blows.clear(); }
  on(ms: number): void {
    this.blows.on(ms);
    for (const [what, one] of this.all) { if ((one.since += ms) > HallFeel.lasts[what]) { this.all.delete(what); } }
  }
  // The ring let go toward a place, seen as the key is pressed: the rules tell of it two or three frames after
  // (OR-14392), and it is felt once. Whether it was.
  signs(at: Point, [x, y]: Point): boolean {
    if (this.all.has('signed')) { return false; }
    const [dx, dy] = [x - at[0], y - at[1]], far = Math.hypot(dx, dy) || 1;
    this.feels('signed', [dx / far, dy / far]);
    return true;
  }
  told(r: Happening, [x, y]: Point): void {
    if (r.kind === 'signs') { this.signs(r.at, [x, y]); }
    if (r.kind === 'smites') { this.clubbed([r.at[0] - x, r.at[1] - y]); }
    if (r.kind === 'treads') { this.blows.feels(0.8, [0, 1]); }
    if (r.kind === 'parries') { this.blows.feels(0.2, [-r.way[0], -r.way[1]]); }
    if (r.kind === 'level') { this.feels('level'); }
    if (r.kind === 'finds') { this.feels('found'); }
  }
  // A club comes down: the nearer, the heavier.
  private clubbed([x, y]: Point): void { this.blows.feels(0.75 - Math.hypot(x, y) / 14, [0, 1]); }
  // A piece of gold has come to them. Many that come together hold the ring wide, and it never beats.
  gold(): void {
    const had = this.all.get('gold');
    if (had) { had.since = Math.min(had.since, HallFeel.lasts.gold * 0.3); } else { this.feels('gold'); }
  }
  hurt({ way, share }: Dealt): void { if (Math.hypot(...way)) { this.feels('hurt', way, share); } }
  private feels(what: Felt, way: Point = [0, 0], hard = 1): void { this.all.set(what, { since: 0, way, hard }); }
  get held(): boolean { return this.blows.held || (this.all.get('signed')?.since ?? Infinity) < HallFeel.holds; }
  // How much of one is still felt, from 0 to 1: up within two frames, and then away, quickly and then slowly.
  part(what: Felt): number {
    const one = this.all.get(what), s = one ? one.since / HallFeel.lasts[what] : 1;
    return one ? Math.min(1, (one.since + 16) / 32) * Math.max(0, 1 - s) ** 2 : 0;
  }
  // How far the view is pushed now, in points of the page.
  pushes(still: boolean): Point {
    const { signed, hurt: [least, most] } = HallFeel.pushed, out: [number, number] = [0, 0];
    for (const what of still ? [] : ['signed', 'hurt'] as const) {
      const one = this.all.get(what);
      if (!one) { continue; }
      const far = (what === 'signed' ? signed : least + (most - least) * one.hard) * this.part(what);
      out[0] += one.way[0] * far; out[1] += one.way[1] * far;
    }
    const [x, y] = still ? [0, 0] : this.blows.shaken();
    return [out[0] + x, out[1] + y];
  }
  // The light of it about them: how far it reaches, and how bright it is at the most. The signature's is as small
  // as the least that is let go there, and a great sphere has its own (HallNovas).
  private static readonly lights = { signed: { substance: 'arcane', reach: 3.2, bright: 0.9 },
    level: { substance: 'radiance', reach: 9, bright: 1.6 }, found: { substance: 'gold', reach: 4, bright: 2 },
    gold: { substance: 'gold', reach: 2.2, bright: 1 } } as const;
  marks(at: Point): Effect[] {
    return (['signed', 'level', 'found', 'gold'] as const).flatMap(what => {
      const part = this.part(what), { substance, reach, bright } = HallFeel.lights[what];
      return part > 0.01 ? [{ key: `felt/${what}`, at, substance, shape: 'none', size: 1, reach, bright: bright * part }] : [];
    });
  }
  // The rings that go out over the floor from a place, each thinner the further it is.
  rings(at: Point, still: boolean): Ring[] {
    return (['level', 'found'] as const).flatMap(what => {
      const one = this.all.get(what), { far, thick } = HallFeel.rings[what];
      if (!one || still) { return []; }
      const s = one.since / HallFeel.lasts[what], { from } = HallFeel;
      return [{ at, wide: from + (far - from) * (1 - (1 - s) ** 3), thick: thick * (1 - s) ** 1.5 + 0.05 }];
    });
  }
}
