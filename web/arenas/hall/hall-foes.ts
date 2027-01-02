import type { Point } from 'kyr-cartographer';
import { HallShooters } from '../../../src/survival/hall-shooters';
import { ArenaFigure, type Look } from '../arena-figure';
import type { Stood } from '../arena-painter';
import { ArenaRatFigure } from '../arena-rat-figure';
import { HallBeasts } from './hall-beasts';
import { HallBow } from './hall-bow';
import { HallKept } from './hall-kept';
import { HallPosed } from './hall-posed';
import { HallPoses } from './hall-poses';
import { HallRats, type Rat } from './hall-rats';

type Spot = readonly [number, number];

// The foes of a run that go on two legs, drawn as whoever plays is and by the same hand (OR-14280): a kobold, small and
// red, its sling going round over its head while it is about to throw; and a dead ogre, twice as tall as a man and
// whole, with its club, which is up for as long as the rules have it so. What it shall do is seen by that alone.
export class HallFoes {
  // How much larger than a man each is, and how much broader than that.
  static readonly size = { slinger: 0.74, trapper: 0.74, archer: 0.72, ogre: 1.95, goblin: 0.72, zombie: 1,
    gnoll: 1.15, adept: 0.76, captain: 1.16 } as const;
  private static readonly broad = 1.28;
  // How tall and how wide each is, in squares, and how wide with its club up or down, or as it lies: no more than it
  // needs, as a painter with a sheet for them all is sent the whole of that in every frame.
  private static readonly room = { slinger: { tall: 1.14, wide: 0.6, up: 0.6, down: 0.6, lies: 1.2 },
    trapper: { tall: 1.14, wide: 0.8, up: 0.8, down: 0.8, lies: 1.2 },
    archer: { tall: 1.14, wide: 0.8, up: 0.8, down: 0.8, lies: 1.2 },
    ogre: { tall: 2.75, wide: 0.85, up: 3.5, down: 2.2, lies: 3.2 },
    goblin: { tall: 1.14, wide: 0.6, up: 0.6, down: 0.6, lies: 1.2 },
    adept: { tall: 1.3, wide: 0.8, up: 0.8, down: 0.8, lies: 1.2 },
    zombie: { tall: 1.5, wide: 0.8, up: 0.8, down: 0.8, lies: 1.6 },
    gnoll: { tall: 1.7, wide: 0.9, up: 0.9, down: 0.9, lies: 1.8 },
    captain: { tall: 1.78, wide: 1.5, up: 1.5, down: 1.5, lies: 1.8 },
    boar: { tall: 1.5, wide: 1.8, up: 1.8, down: 1.8, lies: 1.9 },
    wolf: { tall: 0.9, wide: 1.1, up: 1.1, down: 1.1, lies: 1.1 } } as const;
  private static readonly kobold: Look = { cloth: '#7a5c35', shade: '#584125', dim: '#3f2e1a', belt: '#2c2013',
    hose: '#93402c', far: '#63291c', shoe: '#7a3324', skin: '#b5523a', hair: '#98432e' };
  private static readonly dead: Look = { cloth: '#5b5a52', shade: '#43433d', dim: '#32322e', belt: '#26241f',
    hose: '#77826f', far: '#4d5549', shoe: '#5d675a', skin: '#8f9a86', hair: '#6b7566' };
  // The rest of them with the lights off, as people of their colours.
  private static readonly looks: Partial<Record<Rat['kind'], Look>> = { zombie: this.dead,
    goblin: { ...this.kobold, skin: '#70703f', hose: '#68683c', far: '#4e4e2e', shoe: '#4a4a2c', hair: '#3a3a22' },
    archer: { ...this.kobold, skin: '#70703f', hose: '#68683c', far: '#4e4e2e', shoe: '#4a4a2c', hair: '#3a3a22' },
    adept: { ...this.kobold, cloth: '#4b3a63', shade: '#37294b', dim: '#281d38', skin: '#70703f', hair: '#3a3a22' },
    captain: { ...this.kobold, cloth: '#90543f', shade: '#6d3f30', dim: '#4c2c22', skin: '#9a5238', hose: '#40383a',
      far: '#2c2729', shoe: '#3c2e28', hair: '#a67a44' },
    gnoll: { ...this.kobold, skin: '#8f744c', hose: '#7e684c', far: '#5c4b36', shoe: '#3c2e28', hair: '#5c4a30' } };
  // All of those colours, for whoever asks that nobody else is taken for one of them.
  static readonly worn: Readonly<Record<string, Look>> = { kobold: this.kobold, dead: this.dead, ...this.looks };
  private static readonly kept = new HallKept();
  // How many times a sling goes round in a second.
  private static readonly round = 2.6;
  static stood(rat: Rat, { id, at, put, unit, pale, seen, burnt }: Pick<Stood,
    'id' | 'at' | 'put' | 'unit' | 'pale' | 'seen' | 'burnt'>, still = false): Stood {
    const { tall, wide, up, down, lies } = HallFoes.room[rat.kind === 'rat' ? 'wolf' : rat.kind];
    const now = rat.dead !== undefined ? lies : rat.raised ? up : rat.smote ? down : wide;
    // By hand it is drawn only where no body of it is, and nothing is made for that before it is asked for.
    return { id, at, put, unit, tall, wide: now, pale, seen, burnt, body: HallBeasts.body(rat, still),
      draw: HallFoes.laid.bind(HallFoes, rat, { who: id, tall: tall * 1.6, wide: Math.max(now, 1.2) }),
      pose: new HallPosed(rat, HallFoes.by(rat.kind)) };
  }
  private static laid(rat: Rat, how: { who: string; tall: number; wide: number },
    ...[on, put, unit]: Parameters<Stood['draw']>): void {
    const pose = new HallPosed(rat, HallFoes.by(rat.kind));
    HallFoes.kept.lays({ ...how, key: pose.key, draws: pose.draw.bind(pose) })(on, put, unit);
  }
  private static by(kind: Rat['kind']): typeof HallFoes.person {
    const { ogre, kobolds, wolf, person } = HallFoes;
    return kind === 'ogre' ? ogre : kind === 'slinger' || kind === 'trapper' ? kobolds : kind === 'wolf' || kind === 'boar' ? wolf
      : person;
  }
  private static person(this: void, rat: Rat, on: CanvasRenderingContext2D, put: Spot, unit: number): void {
    const size = unit * HallFoes.size[rat.kind as 'goblin'], swing = HallBeasts.swing(rat);
    HallFoes.shadow(on, put, [size * 0.36, size * 0.13]);
    ArenaFigure.draw(on, put, size, { ...HallFoes.bearing(rat, HallFoes.looks[rat.kind]!), ...swing && { swing },
      ...HallBeasts.draws(rat) !== undefined && { casts: { aim: rat.facing, up: 1 } } });
    HallFoes.bow(rat, on, put, size);
  }
  // The bow of whoever has one: in the hand that is held out, or at their side.
  private static bow(rat: Rat, on: CanvasRenderingContext2D, put: Spot, size: number): void {
    if (HallShooters.shoots(rat.kind)?.what !== 'arrow' || rat.dead !== undefined) { return; }
    const { facing } = rat, draws = HallBeasts.draws(rat), [x, y] = ArenaFigure.hand(facing, facing);
    HallFoes.within(on, put, [size, size], () => {
      HallBow.draw(on, draws === undefined ? [Math.sin(facing) * 0.3, -Math.cos(facing) * 0.1, 0.55] : [x, y, 0],
        { facing, draws });
    });
  }
  private static wolf(this: void, { facing, gone, dead, kind }: Rat, on: CanvasRenderingContext2D, put: Spot,
    unit: number): void {
    const size = kind === 'boar' ? 3.9 : 2.1;
    ArenaRatFigure.draw(on, put, unit * size, { facing, gone: gone / size, dead: dead !== undefined });
  }
  private static bearing(rat: Rat, look: Look): { facing: number; gone: number; pace: number; lies: number;
    look: Look } {
    return { facing: rat.facing, gone: rat.gone / HallPoses.strides[rat.kind], pace: HallRats.runs(rat) ? 0.45 : 0,
      lies: HallRats.down(rat), look };
  }
  // So much of its own size to a square from here on, about its feet.
  private static within(on: CanvasRenderingContext2D, [x, y]: Spot, [wide, tall]: Spot, draw: () => void): void {
    on.save();
    on.translate(x, y);
    on.scale(wide, tall);
    draw();
    on.restore();
  }
  private static kobolds(this: void, rat: Rat, on: CanvasRenderingContext2D, put: Spot, unit: number): void {
    const size = unit * HallFoes.size.slinger, { whirls } = rat, up = whirls === undefined ? 0 : 1;
    const aims = HallBeasts.draws(rat) !== undefined;
    HallFoes.shadow(on, put, [size * 0.36, size * 0.13]);
    ArenaFigure.draw(on, put, size, { ...HallFoes.bearing(rat, HallFoes.kobold),
      ...up && { casts: { aim: -Math.PI / 2, up } }, ...aims && { casts: { aim: rat.facing, up: 1 } } });
    HallFoes.bow(rat, on, put, size);
    if (rat.dead !== undefined) { return; }
    HallFoes.within(on, put, [size, size], () => {
      // Its horns, and its snout where it can be seen.
      const side = Math.cos(rat.facing), front = Math.sin(rat.facing);
      Object.assign(on, { fillStyle: '#e5d3ae' });
      for (const way of [-1, 1]) {
        on.beginPath();
        on.moveTo(way * 0.06 - side * 0.05, -1.33);
        on.lineTo(way * 0.13 - side * 0.12, -1.47);
        on.lineTo(way * 0.13 - side * 0.05, -1.3);
        on.fill();
      }
      if (front > -0.5) {
        on.fillStyle = '#c8644a';
        on.beginPath();
        on.ellipse(side * 0.15, -1.12 + front * 0.03, 0.08, 0.055, 0, 0, 7);
        on.fill();
      }
      if (whirls !== undefined) { HallFoes.sling(on, whirls); }
    });
  }
  // The sling over its head: its whole round, more and more to be seen, and the stone in it.
  private static sling(on: CanvasRenderingContext2D, since: number): void {
    const part = Math.min(1, since / (HallShooters.of.slinger!.ready * 1000)), 
      turn = since / 1000 * HallFoes.round * 2 * Math.PI;
    const at: Spot = [Math.cos(turn) * 0.62, -1.62 + Math.sin(turn) * 0.27];
    on.beginPath();
    on.ellipse(0, -1.62, 0.62, 0.27, 0, 0, 7);
    Object.assign(on, { strokeStyle: `rgba(250, 244, 226, ${0.25 + 0.6 * part})`, lineWidth: 0.05 + 0.05 * part });
    on.stroke();
    on.beginPath();
    on.moveTo(0.02, -1.36);
    on.lineTo(...at);
    Object.assign(on, { strokeStyle: '#33261a', lineWidth: 0.035 });
    on.stroke();
    HallFoes.stone(on, at, 0.11);
  }
  static stone(on: CanvasRenderingContext2D, [x, y]: Spot, round: number): void {
    on.beginPath();
    on.arc(x, y, round, 0, 7);
    Object.assign(on, { fillStyle: '#9a968c', strokeStyle: '#1b1712', lineWidth: round * 0.5 });
    on.stroke();
    on.fill();
  }
  private static shadow(on: CanvasRenderingContext2D, [x, y]: Spot, [wide, tall]: Spot): void {
    on.beginPath();
    on.ellipse(x + wide * 0.3, y + tall * 0.2, wide, tall, 0, 0, 7);
    on.fillStyle = 'rgba(8, 8, 12, .42)';
    on.fill();
  }
  private static ogre(this: void, rat: Rat, on: CanvasRenderingContext2D, put: Spot, unit: number): void {
    const size = unit * HallFoes.size.ogre, { raised, smote } = rat;
    HallFoes.shadow(on, put, [size * 0.5, size * 0.17]);
    const to = raised?.at ?? smote?.at, here = HallRats.seen(rat);
    const way: Point = to ? [to[0] - here[0], to[1] - here[1]] : [Math.cos(rat.facing), Math.sin(rat.facing)];
    const behind = way[1] < -0.3 && !raised;
    HallFoes.within(on, put, [size * HallFoes.broad, size], () => {
      if (behind) { HallFoes.club(on, rat, way); }
      ArenaFigure.draw(on, [0, 0], 1, HallFoes.bearing(rat, HallFoes.dead));
      if (!behind) { HallFoes.club(on, rat, way); }
      if (rat.dead === undefined) { HallFoes.gathered(on, rat.has ?? 0); }
    });
  }
  // The club: at its side, up over its head, or on the floor before it.
  private static club(on: CanvasRenderingContext2D, { raised, smote, facing, dead }: Rat, [x, y]: Point): void {
    if (dead !== undefined) { return; }
    const side = Math.cos(facing) < 0 ? -1 : 1, hand: Spot = [side * 0.24, -0.62], far = Math.hypot(x, y) || 1;
    const down: Spot = [x / far * 0.78, -0.12 + y / far * 0.6], rest: Spot = [side * 0.44, -0.02];
    const part = raised ? Math.min(1, raised.since / 320) : 0, high: Spot = [-side * 0.34, -2.05];
    const from: Spot = raised ? [side * 0.24 * (1 - part), -0.62 - 0.72 * part] : smote ? [down[0] * 0.3, -0.72] : hand;
    const end: Spot = raised ? [rest[0] + (high[0] - rest[0]) * part, rest[1] + (high[1] - rest[1]) * part]
      : smote ? down : rest;
    for (const [ink, wide, start] of [['#1c140d', 0.24, 0.3], ['#6d4c2d', 0.17, 0.3], ['#1c140d', 0.11, 0],
      ['#5a3e24', 0.07, 0], ['#85603a', 0.07, 0.45]] as const) {
      on.beginPath();
      on.moveTo(from[0] + (end[0] - from[0]) * start, from[1] + (end[1] - from[1]) * start);
      on.lineTo(...end);
      Object.assign(on, { strokeStyle: ink, lineWidth: wide, lineCap: 'round' });
      on.stroke();
    }
    on.beginPath();
    on.arc(...from, 0.07, 0, 7);
    on.fillStyle = '#8f9a86';
    on.fill();
  }
  // The sparks that it has gathered, as lights about its breast: whoever wants them must have it down.
  private static gathered(on: CanvasRenderingContext2D, many: number): void {
    for (let i = 0; i < Math.min(many, 14); i++) {
      const turn = i * 2.39996, out = 0.045 * Math.sqrt(i + 0.5);
      const [x, y] = [Math.cos(turn) * out, -0.78 + Math.sin(turn) * out * 1.3];
      const light = on.createRadialGradient(x, y, 0, x, y, 0.07);
      for (const [at, ink] of [[0, '#fff6dc'], [0.35, 'rgba(244, 202, 106, .9)'],
        [1, 'rgba(224, 160, 60, 0)']] as const) {
        light.addColorStop(at, ink);
      }
      on.fillStyle = light;
      on.fillRect(x - 0.07, y - 0.07, 0.14, 0.14);
    }
  }
}
