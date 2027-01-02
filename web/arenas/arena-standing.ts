import type { Point } from 'kyr-cartographer';
import type { Bird } from './arena-birds';
import { ArenaFigure } from './arena-figure';
import { ArenaFlames } from './arena-flames';
import type { ArenaLevel } from './arena-level';
import type { ArenaPainter, Lying, Stood, Thing } from './arena-painter';
import type { ArenaPlay } from './arena-play';
import { ArenaRatFigure } from './arena-rat-figure';
import { ArenaStrips } from './arena-strips';
import { ArenaThings } from './arena-things';
import { OwnEyes } from './own-eyes';

type Both = readonly [number, number];

// All that stands on the floor of an arena just now, put where the lens sees it, for whoever draws it: who walks there
// and the rats, and whatever is loose.
export class ArenaStanding {
  private readonly strips: ArenaStrips;
  constructor(readonly play: ArenaPlay, private readonly lens: ArenaLevel, painter: ArenaPainter, wake: () => void) {
    this.strips = new ArenaStrips(play.arena, painter, wake);
  }
  drop(): void { this.strips.drop(); }
  // How far off anything is drawn for the eyes of whoever is played, in squares, whichever way they look.
  private static readonly far = 40;
  // Whether a place is in view, with so many squares over.
  private sees(at: Point, [wide, tall]: Both, more = 2): boolean {
    if (OwnEyes.on) {
      const { bearing: { at: [a, b] } } = this.play;
      return Math.hypot(at[0] - a, at[1] - b) < ArenaStanding.far;
    }
    const [x, y] = this.lens.view(at), by = more * this.lens.scale;
    return x > -by && y > -by && x < wide + by && y < tall + by;
  }
  private put(at: Point, points: number): [number, number] {
    const [x, y] = this.lens.view(at);
    return [this.lens.put(x) * points, this.lens.put(y) * points];
  }
  // How far before somebody on a stair the steps go under their feet.
  private static readonly step = 0.6;
  private static readonly steep = 0.7;
  // Whoever plays is as high as they stand, and all the rest on the floor. points: the canvas's to one of the page's.
  who(points: number, size: Both): Stood[] {
    const { company: { played }, person } = this.play, [of, who] = played?.looks ?? [person.of];
    const { play, lens, lens: { lens: eye } } = this, { bearing } = play;
    const unit = lens.scale * points, { at } = bearing;
    const [x, y] = eye.view(play.treads.seen(at)), row = play.stairs.on(at)
      && { row: at[1] + ArenaStanding.step, short: 1 - ArenaStanding.steep * play.stairs.off(at) };
    const stair = play.treads.of(at, r => eye.put(eye.view([at[0], r])[1]) * points);
    const put = [eye.put(x) * points, eye.put(y) * points] as [number, number];
    const out: Stood[] = [{ id: 'walker', at, ...row, ...stair && { stair }, put,
      unit: eye.scale * points, tall: ArenaFigure.tall, wide: ArenaFigure.wide,
      draw: ArenaFigure.as.bind(ArenaFigure, bearing), body: { of, ...who !== undefined && { who },
        facing: bearing.facing, gone: bearing.gone, pace: bearing.pace, swing: bearing.swing,
        lies: bearing.lies, light: bearing.light,
        borne: bearing.borne } }];
    for (const r of play.rats.about) {
      const { at: now, gone } = play.ratAt(r), how = { facing: r.facing, gone, dead: r.doing === 'fallen' };
      if (!this.sees(now, size)) { continue; }
      out.push({ id: `rat-${r.id}`, at: now, put: this.put(now, points), unit, tall: ArenaRatFigure.tall,
        wide: ArenaRatFigure.wide, draw: ArenaRatFigure.as.bind(ArenaRatFigure, how),
        body: { of: 'rat', facing: r.facing, gone, pace: r.pace > 0 ? 1 : 0, lies: how.dead ? 1 : 0 } });
    }
    return [...out, ...[...play.people.stood(at => this.put(at, points), unit),
      ...play.company.stood(at => this.put(at, points), unit, play.part)].filter(p => this.sees(p.at, size))];
  }
  // What is loose and in view.
  loose(size: Both): Thing[] {
    const { play } = this, { kinds = {} } = play.arena, out: Thing[] = [];
    this.strips.asks();
    for (const t of play.loose.all) {
      const look = ArenaThings.look(t, kinds), picture = look && this.strips.of(look.file);
      const { at, turn } = play.thingAt(t);
      if (!picture || !this.sees(at, size, 4)) { continue; }
      const { size: [wide, tall], foot, unit, file } = look, left = ArenaThings.turned(turn, look) * wide;
      out.push({ key: file, picture, cut: [left, 0, wide, tall], shade: [left, tall, wide, tall], foot, unit, at,
        up: t.up, wide: Math.max(t.foot[0], t.foot[1]) / 2, kind: t.kind });
    }
    return out;
  }
  // All of it, whole or in pieces, wherever it lies.
  lying(): Lying[] {
    const { play } = this;
    return play.loose.all.map(t => ({ kind: t.kind, up: t.up, ...play.thingAt(t),
      ...t.piece !== undefined && { broken: { piece: t.piece, foot: t.foot, high: t.high } } }));
  }
  // Past this many squares up, a bird is over every arch there is.
  static readonly high = 3.4;
  // The birds in view, each larger the nearer it comes to the eye. still: of one who asks for less motion, those that
  // are in the air are gone until they are down.
  birds(size: Both, still: boolean): Thing[] {
    const { play, play: { arena: { kinds: { dove } = {} } } } = this, picture = dove && this.strips.of(dove.file);
    if (!picture) { return []; }
    const { size: [wide, tall], foot, unit, file } = dove;
    return play.birds.all.flatMap((b): Thing[] => {
      const { at, up } = play.birdAt(b), pose = ArenaStanding.pose(b) * 2 * tall;
      if (still && b.doing === 'flies' || !this.sees([at[0], at[1] - up], size)) { return []; }
      const left = ArenaThings.turned(b.facing, dove) * wide;
      return [{ key: file, picture, cut: [left, pose, wide, tall], shade: [left, pose + tall, wide, tall], foot,
        unit: unit / (1 + up * 0.045), at, up, wide: 0.25 }];
    });
  }
  // Which row of its pictures: asleep, awake, and its wings wide, half in, and down.
  private static pose({ doing, beats }: Bird): number {
    return doing === 'sleeps' ? 0 : doing === 'flies' ? [2, 3, 4, 3][Math.floor(beats) % 4]! : 1;
  }
  // The letters in view that are not taken yet.
  letters(size: Both): Thing[] {
    const { arena: { kinds: { letter } = {}, errands = [] }, person } = this.play;
    const picture = letter && this.strips.of(letter.file);
    if (!picture) { return []; }
    const { size: [wide, tall], foot, unit, file } = letter;
    return errands.filter(e => e.does === 'takes' && !e.within && !person.did(e) && this.sees(e.at, size,
      4)).map(({ at }): Thing =>
      ({ key: file, picture, cut: [0, 0, wide, tall], shade: [0, tall, wide, tall], foot, unit, at, up: 0,
        wide: 0.3 }));
  }
  // The flame that whoever walks there has in their hand.
  flame(): Thing[] {
    const { bearing, arena: { kinds: { flame } = {} } } = this.play;
    const picture = bearing.light && flame && this.strips.of(flame.file);
    if (!picture) { return []; }
    const { size: [wide, tall], foot, unit, file } = flame;
    return [{ key: file, picture, cut: [0, 0, wide, tall], shade: [0, tall, wide, tall], foot, unit,
      ...ArenaFlames.held({ ...bearing, at: this.lens.on(this.play.treads.seen(bearing.at)) }), wide: 0.1 }];
  }
  // The crystals in view, each on its stand with its shadow; and over it its light alone, where it is awake and whoever
  // walks there has not taken it.
  crystals(size: Both): Thing[] {
    const { arena: { kinds = {}, crystals = [] }, person } = this.play;
    return crystals.filter(c => this.sees(c.at, size, 4)).flatMap(({ of, cut, at, reach }) => {
      const kind = kinds[`gem-${cut}`], lit = (person.can(of) || person.woken.has(of)) && person.of !== of;
      return [kind, lit ? kind?.lit : undefined].flatMap((look): Thing[] => {
        const picture = look && this.strips.of(look.file);
        if (!picture) { return []; }
        const { size: [wide, tall], foot, unit, file } = look;
        return [{ key: file, picture, cut: [0, 0, wide, tall], shade: [0, tall, wide, tall], foot, unit, at, up: 0,
          wide: reach }];
      });
    });
  }
}
