import type { Point } from 'kyr-cartographer';
import type { Bird } from './arena-birds';
import { ArenaDress } from './arena-dress';
import { ArenaFigure } from './arena-figure';
import { ArenaFlames } from './arena-flames';
import type { ArenaLens } from './arena-lens';
import type { ArenaPainter, Stood, Thing } from './arena-painter';
import type { ArenaPlay } from './arena-play';
import { ArenaRatFigure } from './arena-rat-figure';
import { ArenaStrips } from './arena-strips';
import { ArenaThings } from './arena-things';
import type { Strip } from './arena-types';

type Both = readonly [number, number];

// All that stands on the floor of an arena just now, put where the lens sees it, for whoever draws it: who walks there
// and the rats, and whatever is loose.
export class ArenaStanding {
  private readonly strips: ArenaStrips;
  constructor(readonly play: ArenaPlay, private readonly lens: ArenaLens, painter: ArenaPainter, wake: () => void) {
    this.strips = new ArenaStrips(play, painter, wake);
  }
  drop(): void { this.strips.drop(); }
  // Whether a place is in view, with so many squares over.
  private sees(at: Point, [wide, tall]: Both, more = 2): boolean {
    const [x, y] = this.lens.view(at), by = more * this.lens.scale;
    return x > -by && y > -by && x < wide + by && y < tall + by;
  }
  private put(at: Point, points: number): [number, number] {
    const [x, y] = this.lens.view(at);
    return [this.lens.put(x) * points, this.lens.put(y) * points];
  }
  // points: the canvas's to one of the page's.
  who(points: number, size: Both): Stood[] {
    const { play, lens } = this, { bearing } = play, unit = lens.scale * points, { at } = bearing;
    const out: Stood[] = [{ id: 'walker', at, put: this.put(at, points), unit, tall: ArenaFigure.tall, wide: ArenaFigure.wide,
      draw: ArenaFigure.as.bind(ArenaFigure, bearing), body: { of: play.person.of, facing: bearing.facing,
        gone: bearing.gone, pace: bearing.pace, swing: bearing.swing, lies: bearing.lies, light: bearing.light } }];
    for (const f of play.folk.all) {
      const { person: { id, at: stands, wears } } = f;
      if (!this.sees(stands, size)) { continue; }
      const how = { facing: play.facingOf(f), gone: 0, pace: 0 };
      out.push({ id: `person-${id}`, at: stands, put: this.put(stands, points), unit, tall: ArenaFigure.tall,
        wide: ArenaFigure.wide, draw: ArenaFigure.as.bind(ArenaFigure, { ...how, look: ArenaDress.flat(wears) }),
        body: { of: wears, ...how } });
    }
    for (const r of play.rats.about) {
      const { at: now, gone } = play.ratAt(r), how = { facing: r.facing, gone, dead: r.doing === 'fallen' };
      if (!this.sees(now, size)) { continue; }
      out.push({ id: `rat-${r.id}`, at: now, put: this.put(now, points), unit, tall: ArenaRatFigure.tall,
        wide: ArenaRatFigure.wide, draw: ArenaRatFigure.as.bind(ArenaRatFigure, how),
        body: { of: 'rat', facing: r.facing, gone, pace: r.pace > 0 ? 1 : 0, lies: how.dead ? 1 : 0 } });
    }
    return out;
  }
  // What is loose and in view.
  loose(size: Both): Thing[] {
    const { play } = this, { kinds = {} } = play.arena, out: Thing[] = [];
    for (const t of play.loose.all) {
      const look = ArenaThings.look(t, kinds), picture = look && this.strips.of(look.file);
      const { at, turn } = play.thingAt(t);
      if (!picture || !this.sees(at, size, 4)) { continue; }
      const { size: [wide, tall], foot, unit, file } = look, left = ArenaStanding.turned(turn, look) * wide;
      out.push({ key: file, picture, cut: [left, 0, wide, tall], shade: [left, tall, wide, tall], foot, unit, at,
        up: t.up, wide: Math.max(t.foot[0], t.foot[1]) / 2 });
    }
    return out;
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
      const left = ArenaStanding.turned(b.facing, dove) * wide;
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
    return errands.filter(e => e.does === 'takes' && !e.within && !person.did(e) && this.sees(e.at, size, 4)).map(({ at }): Thing =>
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
      ...ArenaFlames.held(bearing), wide: 0.1 }];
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
  // Which of a strip's pictures a thing turned so is.
  private static turned(turn: number, { turns }: Strip): number {
    const at = Math.round(turn / (2 * Math.PI) * turns) % turns;
    return at < 0 ? at + turns : at;
  }
}
