import { HallClock } from './hall-clock';
import { HallRules } from './hall-rules';
import { HallSpace } from './hall-space';
import { HallStance, type Given } from './hall-stance';
import type { Armed, Stands } from './hall-standing';
import type { Body, Place } from './hall-types';

// How a weapon is struck with: how long from one stroke to the next, and how long it is drawn back before it lands, in
// seconds; how far off it lands past the width of both, in squares; how much of a turn it goes through; and how many
// squares it puts back whoever it meets.
interface Wields { every: number; up: number; reach: number; arc: number; back: number }
interface Stroke { lands: number; side: 1 | -1; beat: number; by: Wields; toward?: Place }

// The stroke of whoever fights with arms (DR-737, OR-14369), which goes off by itself as long as somebody is before
// them: drawn back, and then through all who are in its arc, toward where they face as it lands. So it is they who
// bring it to anybody, by where they stand and which way they go. Each is struck by the rules, with the weapon that
// they have.
export class HallStrokes implements Stands {
  readonly ability = 'melee';
  // By how heavy the weapon is; and by what kind it is, how much longer it is, and how much of the arc is left it.
  private static readonly by: Readonly<Record<string, Wields>> = {
    light: { every: 0.5, up: 0.13, reach: 1, arc: 2, back: 0.5 },
    medium: { every: 0.68, up: 0.2, reach: 1.3, arc: 2.6, back: 0.9 },
    heavy: { every: 1, up: 0.34, reach: 1.7, arc: 3.4, back: 1.8 } };
  private static readonly long: Readonly<Record<string, readonly [reach: number, arc: number]>> = {
    spear: [0.9, 0.35], polearm: [0.8, 0.8], staff: [0.5, 1] };
  // Each third stroke goes further round than the two before it, and puts them further back.
  private static readonly third = { arc: 1.35, back: 1.9, reach: 0.25 } as const;
  // Those that are so near are struck whichever way they stand, past the width of both.
  private static readonly close = 0.15;
  // How much nearer one may yet come while it is drawn back, in squares to a second.
  private static readonly comes = 5;
  // At which levels the books give a warrior more blows in a round, and how many times as many they are then, for one
  // who stands or goes as they have learned to (Given.whole).
  private static readonly more = [[13, 2], [7, 1.5]] as const;
  // How much sooner than the whole of it after the last, if a stroke follows it at once, the next is one of a row.
  private static readonly rests = 1;
  private now?: Stroke;
  private next = 0;
  private many = 0;
  // How much further a stroke goes for a level, in squares.
  private static readonly grows = 0.025;
  // With how much of its force: one who seizes them strikes with half a hand. wide: how many of each three go all
  // round, of one who is planted.
  force = 1;
  // Of one who seizes them: the sword is in one hand, and the other is for them, so that it goes less far round and
  // less often.
  private static readonly half = { arc: 0.5, quick: 0.65 } as const;
  wide = 0;
  constructor(private readonly around: Armed, private readonly stance: HallStance) {}
  // What they strike with, as the rules have it in their hand; and with nothing there, their fist.
  static wields({ fighter: { equipment } }: Body): Wields {
    const { weight = 'light', kind = '' } = equipment?.weapon ?? {}, by = this.by[weight] ?? this.by.medium!;
    const [reach, arc] = this.long[kind] ?? [0, 1];
    return { ...by, reach: by.reach + reach, arc: by.arc * arc };
  }
  private static quick(level: number): number { return this.more.find(([at]) => level >= at)?.[1] ?? 1; }
  on(tick: number): void {
    const { now, around } = this;
    if (now) { if (tick >= now.lands) { this.lands(now, tick); } return; }
    if (tick < this.next) { return; }
    const given = this.stance.given(), by = this.by(given), ahead = by.reach + by.up * HallStrokes.comes;
    if (!this.before(ahead, by.arc).length) { return; }
    const quick = (1 + (HallStrokes.quick(around.level()) - 1) * given.whole) * given.quick
      * (this.force < 1 ? HallStrokes.half.quick : 1), { ticks } = HallClock;
    // One that comes long after the last is the first of a row.
    if (tick > this.next + HallStrokes.rests * ticks) { this.many = 0; }
    const beat = this.many++ % 3, side = this.many % 2 ? 1 : -1, up = by.up / Math.sqrt(quick);
    this.now = { lands: tick + Math.max(2, Math.round(up * ticks)), side, beat, by: this.nth(by, beat) };
    this.next = tick + Math.round(by.every / quick * ticks);
    around.say({ kind: 'winds', way: around.way(), side, beat, up: (this.now.lands - tick) / ticks,
      lasts: by.every / quick, arc: this.now.by.arc });
  }
  private by({ reach, back }: Given): Wields {
    const { player, level } = this.around, by = HallStrokes.wields(player);
    return { ...by, arc: by.arc * (this.force < 1 ? HallStrokes.half.arc : 1),
      reach: by.reach + reach + HallStrokes.grows * level(), back: by.back + back };
  }
  // At once, toward somebody: an answer, back from their left where the blade has just turned the blow, and as wide as
  // the third of a row.
  answers(toward: Place, tick: number): void {
    const by = this.nth(this.by(this.stance.given()), 2), up = 0.17, side = -1;
    this.now = { lands: tick + Math.round(up * HallClock.ticks), side, beat: 2, by, toward };
    this.around.say({ kind: 'winds', way: toward, side, beat: 2, up, lasts: by.every, arc: by.arc });
    this.next = tick + Math.round(0.45 * HallClock.ticks);
  }
  private nth(by: Wields, beat: number): Wields {
    const { arc, back, reach } = HallStrokes.third;
    if (beat > 2 - this.wide && this.stance.planted) { return { ...by, arc: 2 * Math.PI, back: by.back * back }; }
    return beat < 2 ? by : { ...by, arc: Math.min(2 * Math.PI, by.arc * arc), back: by.back * back,
      reach: by.reach + reach };
  }
  // All who are so near, and no further round from the way they face than half of the arc.
  private before(reach: number, arc: number, [x, y] = this.around.way()): Body[] {
    const { player: { at, round }, ground, foes } = this.around, { close } = HallStrokes;
    return foes().filter(f => {
      const far = HallSpace.far(at, f.at) - round - f.round;
      if (far > reach || !HallRules.up(f.fighter)) { return false; }
      const [dx, dy] = HallSpace.way(at, f.at), off = Math.abs(Math.atan2(x * dy - y * dx, x * dx + y * dy));
      // One is met by its side too, and the nearer it is, the more of a turn that is.
      const wide = Math.atan2(f.round, HallSpace.far(at, f.at) || 1);
      return (far < close || off - wide <= arc / 2) && ground.clear(at, f.at);
    });
  }
  // It goes through them all; each goes off the way the blade went as much as away from whoever struck.
  private lands({ side, beat, by: { reach, arc, back }, toward }: Stroke, tick: number): void {
    const { around, around: { player: { at } }, force, stance: { hard } } = this, way = toward ?? around.way();
    const all = this.before(reach, arc, way);
    this.now = undefined;
    around.say({ kind: 'strokes', at, way, side, beat, reach, arc, met: all.length, hard });
    for (const foe of all) {
      const [x, y] = HallSpace.way(at, foe.at), to: Place = [x + y * side * 0.5, y - x * side * 0.5];
      const long = Math.hypot(...to);
      around.strikes(foe, { when: `${tick}:${foe.fighter.id}`, way: [to[0] / long, to[1] / long], back, force,
        ...hard >= HallStance.charge && { act: 'charge' } });
    }
  }
}
