import type { Point } from 'kyr-cartographer';
import type { Happening } from '../../../src/survival/hall-types';
import { FireParts, type Shown } from '../../effects/spells/fire-parts';
import type { Body } from '../arena-painter';
import type { Held } from '../figure/arts-held';
import { Space, type V } from '../figure/space';
import { SpearHeld, type Speared } from '../figure/spear-held';
import { Stances } from '../figure/stances';
import { Wields, type Wielding } from '../figure/wielding';
import type { Rat } from './hall-rats';

type Of<K extends Happening['kind']> = Extract<Happening, { kind: K }>;
// What a captain is at with its spear, as the page carries it by the frame, in seconds: the thing itself, and how it
// held itself before that; which way; for how long it has given ground, if it does; where it springs from and to; and
// of a spear that it has thrown, where from and to, and since when.
export interface Captain { does?: Speared & { was?: Held }; aim?: number; guards?: number | undefined;
  leaps?: { from: Point; to: Point; wide: number };
  spear?: { from: Point; to: Point; since: number; lasts: number } | undefined }

type Piece = ReturnType<typeof FireParts.streak>;
interface Lifted { at: Point; up: number }

// The captain with the spear (OR-14394, DR-745): every thing it does is told by its body, and by a shadow on the floor
// where it will come down.
export class HallCaptain {
  // How large it is, to a man.
  static readonly size = 1.16;
  // All that is drawn in the round for it, by the names it goes by there.
  static readonly names: readonly string[] = ['captain', SpearHeld.unarmed, 'spear'];
  // How high it goes, in squares, for each of those that it crosses, and the least and the most; how much of a second
  // it turns in; and for how long its point shines before a thrust.
  private static readonly is = { high: [0.42, 1.8, 4.2], turns: 0.05, shines: 0.26 } as const;
  static hears(rat: Rat, r: Happening): void {
    const { captain = rat.captain = {} } = rat;
    switch (r.kind) {
      case 'springs': {
        captain.leaps = { from: r.at, to: r.to, wide: r.wide };
        HallCaptain.begins(captain, { art: 'springs', lasts: r.lasts }, [r.to[0] - r.at[0], r.to[1] - r.at[1]]);
        break;
      }
      case 'smites': {
        const { does } = captain;
        if (does?.art === 'springs') { does.since = Math.max(does.since, does.lasts); }
        break;
      }
      case 'thrusts': {
        HallCaptain.begins(captain, { art: 'thrusts', lasts: r.up, nth: Math.min(2, r.nth) }, r.way);
        break;
      }
      case 'spends': HallCaptain.begins(captain, { art: 'spent', lasts: r.lasts }); break;
      case 'fends': HallCaptain.begins(captain, { art: 'fends', lasts: SpearHeld.takes.shakes }); break;
      case 'aims': HallCaptain.begins(captain, { art: 'aims', lasts: r.up }, r.way); break;
      case 'flings': HallCaptain.throws(captain, r); break;
      case 'sticks': if (captain.spear) { Object.assign(captain.spear, { to: r.at, lasts: captain.spear.since }); } break;
      case 'arms': delete captain.spear; break;
      case 'guards': captain.guards = r.set ? captain.guards ?? 0 : undefined; break;
      default:
    }
  }
  private static begins(captain: Captain, does: Omit<Speared, 'since'>, way?: Point): void {
    const now = HallCaptain.wields(captain);
    captain.does = { ...does, since: 0, ...now && { was: Wields.held(now) } };
    captain.aim = way && Math.atan2(way[1], way[0]);
  }
  private static throws(captain: Captain, { at, to, lasts }: Of<'flings'>): void {
    HallCaptain.begins(captain, { art: 'flings', lasts }, [to[0] - at[0], to[1] - at[1]]);
    captain.spear = { from: at, to, since: 0, lasts };
  }
  // It is thrown, or falls: whatever it was at is over.
  static stops({ captain }: Rat): void {
    if (captain) { delete captain.does; captain.guards = undefined; }
  }
  static on({ captain }: Rat, ms: number): void {
    if (!captain) { return; }
    const s = ms / 1000, { does, spear } = captain;
    if (captain.guards !== undefined) { captain.guards += s; }
    if (spear) { spear.since += s; }
    if (!does) { return; }
    does.since += s;
    const most = does.art === 'fends' ? does.lasts : does.art === 'aims' ? does.lasts + 0.2 : SpearHeld.lasts(does);
    if (does.since > most) { delete captain.does; delete captain.leaps; }
  }
  static wields({ does, guards }: Captain): Wielding | undefined {
    const rests = guards === undefined ? undefined : SpearHeld.guard;
    if (does) { return { does: 'spears', ...does, rests }; }
    return guards === undefined ? undefined : { does: 'spears', art: 'guards', lasts: Infinity, since: guards };
  }
  // Which way it faces, where that is not the way that it goes; and whether it is whoever plays that it looks at.
  static faces({ captain, at }: Rat, you?: Point): Point | undefined {
    if (!captain?.does && captain?.guards === undefined) { return undefined; }
    const { aim } = captain;
    if (captain.does && aim !== undefined) { return [Math.cos(aim), Math.sin(aim)]; }
    return you && [you[0] - at[0], you[1] - at[1]];
  }
  // Whether it goes back, its feet under it as they are for one who does.
  static backs(rat: Rat, [dx, dy]: Point): boolean {
    return rat.captain?.guards !== undefined && dx * Math.cos(rat.facing) + dy * Math.sin(rat.facing) < 0;
  }
  static body(rat: Rat, how: Omit<Body, 'of'>): Body {
    const { captain = {} } = rat, wields = HallCaptain.wields(captain);
    const still = rat.dead !== undefined || !!rat.flies;
    return { of: captain.spear ? SpearHeld.unarmed : 'captain', ...how,
      ...HallCaptain.springs(captain) !== undefined && { pace: 0 },
      ...wields && !still && { wields, hurt: 0 } };
  }
  // How far through its leap it is, while it is off the floor.
  static springs({ does }: Captain): number | undefined {
    return does?.art === 'springs' && does.since < does.lasts ? does.since / does.lasts : undefined;
  }
  // How high it is off the floor.
  static up({ captain = {} }: Rat): number {
    const s = HallCaptain.springs(captain), { leaps } = captain;
    if (s === undefined || !leaps) { return 0; }
    const { high: [each, least, most] } = HallCaptain.is, { from: [a, b], to: [x, y] } = leaps;
    return Math.max(least, Math.min(most, Math.hypot(x - a, y - b) * each)) * 4 * s * (1 - s);
  }
  // The point of its spear, or so far along that: where on the floor it is over, and how high.
  private static point(rat: Rat, [x, y]: Point, long: number = SpearHeld.long): Lifted | undefined {
    const now = rat.captain && HallCaptain.wields(rat.captain), { size } = HallCaptain;
    if (!now || rat.captain?.spear) { return undefined; }
    const [, tip] = Wields.blade(HallCaptain.stood, now, long), [dx, dy] = HallCaptain.seen(tip, rat.facing);
    return { at: [x + dx * size, y], up: HallCaptain.up(rat) - dy * size };
  }
  // For a painter by hand, from its feet: where on the page the foot of its spear is, and its point, and its shield if
  // that is up; and nothing where the spear is out of its hand.
  static spear(rat: Rat): readonly [foot: Point, tip: Point, shield?: Point] | undefined {
    const captain = rat.captain ?? {}, does = HallCaptain.wields(captain) ?? HallCaptain.rests, { size } = HallCaptain;
    if (rat.kind !== 'captain' || captain.spear || rat.dead !== undefined || rat.flies) { return undefined; }
    const off = HallCaptain.up(rat) * Space.rise, [foot, tip] = [-SpearHeld.long / 2, SpearHeld.long].map(long => {
      const [x, y] = HallCaptain.seen(Wields.blade(HallCaptain.stood, does, long)[1], rat.facing);
      return [x * size, y * size - off] as const;
    }) as [Point, Point];
    const up = 'art' in does && captain.guards !== undefined ? SpearHeld.shields(does) : 0;
    return up > 0.3 ? [foot, tip, HallCaptain.seen([-2, 32, 62], rat.facing)] : [foot, tip];
  }
  private static readonly rests: Wielding = { does: 'spears', art: 'guards', lasts: Infinity, since: 1 };
  // How far across and down the page a place on somebody is from their feet, in squares, as they are drawn there
  // (crowd-words): told to the right of them, before them and up, in hundredths.
  static seen([right, before, up]: V, facing: number): Point {
    const c = Math.cos(facing), s = Math.sin(facing);
    return [(c * before - s * right) / 100,
      (s * before + c * right) / 100 * Space.flat(up) - up / 100 * Space.rise];
  }
  private static readonly stood = Stances.at('square free staff shield', 'stand', 0);
  // What is seen of its steel: the point catches the light as the elbow goes back, as all of them does before a throw,
  // and as they come down upon it; and a thrust goes out as a bright line from where the point was drawn back to.
  static shown(rats: ReadonlyMap<number, Rat>, still: boolean): Shown {
    const over = [...rats.values()].flatMap(rat => {
      const { captain: { does } = {}, dead, at } = rat;
      if (!does || dead !== undefined || !(does.art in HallCaptain.warns)) { return []; }
      const point = HallCaptain.point(rat, at), until = does.lasts - does.since, { shines } = HallCaptain.is;
      if (!point) { return []; }
      const s = (shines + SpearHeld.takes.out - until) / shines;
      return [...s > 0 && s < 1 ? HallCaptain.glints(point, still ? 0.6 : Math.sin(Math.PI * s ** 0.7)) : [],
        ...does.art === 'thrusts' && !still ? HallCaptain.goes(rat, point, -until) : []];
    });
    return { ...FireParts.nothing, over };
  }
  // Those that its point warns of.
  private static readonly warns = { thrusts: 1, aims: 1, springs: 1 } as const;
  private static glints(point: Lifted, much: number): Piece[] {
    return ([[0.34, 0.02], [0.02, 0.24]] as const).map(([a, b]) => FireParts.streak(point,
      [[-a * much, -b * much], [a * much, b * much]], { wide: 0.035, heat: 1, much: 1.7 * much }));
  }
  // The line that the point has gone by, gone in a tenth of a second after it lands: along the shaft, and as long as
  // the point has come from where it was drawn back to.
  private static goes(rat: Rat, { at: [x, y], up }: Lifted, after: number): Piece[] {
    const does = rat.captain!.does!, { out } = SpearHeld.takes, left = after < 0 ? 1 : 1 - after / 0.13;
    if (after < -out || left <= 0) { return []; }
    const from = HallCaptain.point({ ...rat, captain: { does: { ...does, since: does.lasts - out } } }, rat.at);
    const hand = HallCaptain.point(rat, rat.at, 0);
    if (!from || !hand) { return []; }
    const a = hand.at[0] - x, b = hand.up - up;
    const back = Math.hypot(from.at[0] - x, from.up - up) * left / Math.hypot(a, b);
    return [FireParts.streak({ at: [x, y], up }, [[a * back, b * back], [a * 0.1, b * 0.1]],
      { wide: 0.07, heat: 1, much: 1.9 * left })];
  }
}
