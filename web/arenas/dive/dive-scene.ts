import type { Point } from 'kyr-cartographer';
import { ArenaFigure, type Look } from '../arena-figure';
import type { ArenaLens } from '../arena-lens';
import type { Body, Frame, Stood, Thing } from '../arena-painter';
import type { Arena } from '../arena-types';
import { HallFoes } from '../hall/hall-foes';
import type { HallFloor } from '../hall/hall-floor';
import { HallGlows } from '../hall/hall-glows';
import { HallMarks } from '../hall/hall-marks';
import { HallPictures } from '../hall/hall-pictures';
import type { Rat } from '../hall/hall-rats';
import type { Page } from '../hall/hall-scene';
import { DiveMover } from './dive-mover';
import type { DivePlay } from './dive-play';

type Marked = Parameters<typeof HallMarks.all>[0];
// The dive as it is told to a painter of arenas: the same values as the hall's, by the same pictures of kobolds and
// ogres, so that whoever draws the one draws the other.
export class DiveScene {
  floor?: HallFloor;
  private static readonly dusk = 0.72;
  // The four by the plain hand; a painter that has figures in the round has each in the clothes of their calling.
  private static readonly four: Readonly<Record<string, Look>> = {
    warrior: { cloth: '#7b8088', shade: '#575c64', dim: '#3d4148', belt: '#5a2620', hose: '#3f3a38', holds: 'sword' },
    cleric: { cloth: '#cfc6ae', shade: '#9d9580', dim: '#6d6758', belt: '#702f28', hose: '#8a8270', far: '#5c5749',
      holds: 'cudgel' },
    thief: { cloth: '#4a5a45', shade: '#354132', dim: '#252e24', belt: '#2a211a', hose: '#2f2b28', far: '#1f1c1a',
      hair: '#1f1712', holds: 'sword' },
    mage: { cloth: '#3f4f86', shade: '#2c3862', dim: '#1f2847', belt: '#b08a3e', hose: '#2c3862', far: '#1f2847',
      holds: 'staff' } };
  // Everybody there is a body for, whoever is drawn first told first (FigurePlayed).
  static readonly who: readonly string[] = [...Object.keys(DiveScene.four), 'kobold', 'ogre', 'wolf', 'dire wolf'];
  private readonly digits = HallPictures.digits();
  private readonly glows = new HallGlows();
  private readonly pictures = new Map<string, { unit: number; picture: HTMLCanvasElement }>();
  // How much larger than a rat each is by the plain hand, and how tall it is, in squares.
  private static readonly beasts: Readonly<Record<string, { large: number; tall: number }>> = {
    wolf: { large: 2.2, tall: 0.75 }, 'dire wolf': { large: 3.1, tall: 1.1 } };
  private last = 0;
  constructor(private readonly play: DivePlay, private readonly lens: ArenaLens, private readonly arena: Arena) {}
  frame({ size, canvas, points, seconds, still, spared, lit }: Page): Frame {
    const { play, lens, arena } = this, ms = (seconds - this.last) * 1000, people = [...play.people.values()];
    this.last = seconds;
    const ours = people.filter(p => p.ours), by = people.filter(p => p.fell === undefined).map(p => p.at);
    const floor = this.floor?.laid({ size, points, by, ms }) ?? { tiles: [], over: [], things: [] };
    const who = ours.map(p => this.person(p, points));
    const things = [...who, ...people.filter(p => !p.ours).map(p => this.foe(p, points, still)),
      ...this.glows.things(play.bolts, still, lit), ...floor.things].sort((a, b) => a.at[1] - b.at[1]);
    // The hall's own marks are asked for with its bolts and none of its rats.
    const none = { bolts: play.bolts, rats: { all: new Map() } } as unknown as Marked;
    return { view: lens, points, seconds, still, spared, size, who, canvas, arena, tiles: [...floor.tiles],
      over: [...floor.over], things: [...things, ...this.lost()], rings: [], holes: [],
      ...lit && { dusk: DiveScene.dusk, marks: [...ours.filter(p => p.of === 'mage' || p.of === 'cleric')
        .map(p => ({ ...HallMarks.staff(p.at), key: `staff/${p.id}` })), ...HallMarks.all(none, still)] } };
  }
  private put(at: Point, points: number): [number, number] {
    const [x, y] = this.lens.view(at);
    return [this.lens.put(x) * points, this.lens.put(y) * points];
  }
  private person(p: DiveMover, points: number): Stood {
    const { at, facing, gone, pace, swing, down, casts } = p, look = DiveScene.four[p.of]!;
    const how = { facing, gone, pace, ...swing && { swing }, ...down && { lies: down } };
    const up = casts && Math.sin(Math.min(1, casts.since / DiveMover.lasts.cast) * Math.PI);
    return { id: p.id, at, put: this.put(at, points), unit: this.lens.scale * points, tall: ArenaFigure.tall,
      wide: down ? 1.3 : ArenaFigure.wide, body: { of: p.of, ...how, ...up && { swing: Math.max(0.01, up / 2) } },
      draw: ArenaFigure.as.bind(ArenaFigure, { ...how, look, ...up && { casts: { aim: casts.aim, up } } }) };
  }
  private foe(p: DiveMover, points: number, still: boolean): Stood | Thing {
    if (p.of in DiveScene.beasts) { return this.beast(p, points, still); }
    const ogre = p.of.endsWith('ogre'), { at, facing, gone, pace, swings, fell } = p, lands = DiveMover.lasts.swing / 2;
    const ahead: Point = [at[0] + Math.cos(facing) * 1.4, at[1] + Math.sin(facing) * 1.4];
    const rat: Rat = { kind: ogre ? 'ogre' : 'slinger', was: at, at, since: 0, facing, gone: gone * 2,
      stood: pace ? 0 : 1e6,
      ...fell !== undefined && { dead: fell },
      ...ogre && pace && !swings ? { raised: { at: ahead, wide: 1, since: 320 } } : {},
      ...ogre && swings !== undefined ? swings < lands ? { raised: { at: ahead, wide: 1, since: 320 } }
        : { smote: { at: ahead, wide: 1, since: swings - lands } } : {} };
    return { ...HallFoes.stood(rat, { id: p.id, at, put: this.put(at, points), unit: this.lens.scale * points }),
      body: this.body(p, ogre ? 'ogre' : 'kobold', still) };
  }
  private body(p: DiveMover, of: string, still: boolean): Body {
    return { of, facing: p.facing, gone: p.gone * 2, pace: p.pace, lies: p.down,
      ...p.swings !== undefined && { swing: p.swing },
      ...!still && p.struck && { hurt: Math.min(1, p.struck.since / 300) } };
  }
  // Those on four feet. By the plain hand a wolf is a large grey beast, drawn as a rat is.
  private beast(p: DiveMover, points: number, still: boolean): Thing {
    const unit = Math.round(this.lens.scale * points), { ways, steps, whole } = HallPictures.rat;
    const { large, tall } = DiveScene.beasts[p.of]!;
    let had = this.pictures.get(p.of);
    if (!had || (had.unit !== unit && this.lens.resting)) {
      had = { unit, picture: DiveScene.grey(HallPictures.rats(Math.round(unit * large))) };
      this.pictures.set(p.of, had);
    }
    const { picture } = had, one = picture.width / ways, x = HallPictures.way(p.facing), gone = p.gone * 2;
    const y = p.fell === undefined ? Math.floor(gone / whole * steps) % steps : steps;
    return { key: `dive/${p.of}/${had.unit}`, picture, cut: [x * one, y * one, one, one], shade: [0, 0, 1, 1],
      foot: [one / 2, one / 2], unit: had.unit, at: p.at, up: 0, wide: 0.5 * large,
      body: { ...this.body(p, p.of, still), tall } };
  }
  private static grey(picture: HTMLCanvasElement): HTMLCanvasElement {
    const on = picture.getContext('2d')!;
    on.globalCompositeOperation = 'source-atop';
    on.fillStyle = 'rgb(112 114 118 / 0.72)';
    on.fillRect(0, 0, picture.width, picture.height);
    return picture;
  }
  private lost(): Thing[] {
    const { size: [w, h], unit, foot: [middle, line], none } = HallPictures.digit;
    return this.play.losses.flatMap(({ at: [x, y], digits, since }) => digits.map((n, i): Thing => ({ key: 'hall/digits',
      picture: this.digits, cut: [n * w, 0, w, h], shade: [...none],
      foot: [middle - (i - (digits.length - 1) / 2) * 0.3 * unit, line], unit, at: [x, y + 0.02],
      up: 1.55 + 0.8 * (1 - (1 - since / 900) ** 2), wide: 0.2 })));
  }
}
