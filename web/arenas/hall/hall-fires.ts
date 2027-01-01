import type { Point } from 'kyr-cartographer';
import type { Effect } from '../../effects/effect-types';
import type { Held } from '../../effects/spells/fire-parts';
import { WebHung } from '../../effects/spells/web-hung';
import type { Thing, Tile } from '../arena-painter';
import { HallFlare } from './hall-flare';
import { HallSpells, type Fan } from './hall-spells';

// The spells that stand in the slots as a painter is told of them (OR-14069): flames and a ball of fire, each as a
// picture, and as an effect for a painter that can have that; and webs.
export class HallFires {
  // The ball in so many steps, and how many points there are to a square; and how far it lights the floor.
  private static readonly ball = { steps: 8, unit: 64, across: 1.4, lights: 2.6 } as const;
  private static readonly web = { unit: 40, far: 4 } as const;
  // How wide the ball is, from its middle, and how high that is off the floor.
  private static readonly round = 0.42;
  private readonly lit = HallFires.lights();
  private readonly sphere = HallFires.balls();
  private readonly spun = HallFires.webs('rgba(226, 230, 240, .8)');
  private readonly burnt = HallFires.webs('rgba(255, 150, 50, .95)');
  private static canvas(wide: number, tall: number, draw: (on: CanvasRenderingContext2D) => void): HTMLCanvasElement {
    const canvas = Object.assign(document.createElement('canvas'), { width: wide, height: tall });
    draw(canvas.getContext('2d')!);
    return canvas;
  }
  // A ball with darker bands across it that turn as it rolls, and a glow upon the floor for its shadow.
  private static balls(): HTMLCanvasElement {
    const { steps, unit, across } = this.ball, one = across * unit;
    return this.canvas(steps * one, one * 2, on => {
      for (let i = 0; i < steps; i++) {
        on.save();
        on.translate((i + 0.5) * one, one / 2);
        on.scale(unit, unit);
        this.globe(on, i / steps * 2 * Math.PI);
        on.translate(0, across);
        this.glows(on, [0, 0], 0.68, [[0, 'rgba(255, 150, 50, .5)'], [1, 'rgba(255, 110, 30, 0)']]);
        on.restore();
      }
    });
  }
  // What the ball throws on the floor about it.
  private static lights(): HTMLCanvasElement {
    return this.canvas(128, 128, on => {
      this.glows(on, [64, 64], 64, [[0, 'rgba(255, 170, 70, .55)'], [0.35, 'rgba(255, 140, 50, .3)'],
        [1, 'rgba(255, 120, 30, 0)']]);
    });
  }
  private static globe(on: CanvasRenderingContext2D, turn: number): void {
    const { round } = this;
    this.glows(on, [0, 0], 0.68, [[0, 'rgba(255, 150, 50, .8)'], [0.6, 'rgba(240, 110, 30, .5)'],
      [1, 'rgba(200, 60, 10, 0)']]);
    on.beginPath();
    on.arc(0, 0, round, 0, 7);
    on.clip();
    this.glows(on, [-0.1, -0.14], 0.62, [[0, '#ffe9ac'], [0.45, '#f89a38'], [1, '#a83410']]);
    for (let i = 0; i < 5; i++) {
      const along = turn + i * 2.5, up = ((i * 0.618) % 1 - 0.5) * 0.7;
      if (Math.cos(along) < 0) { continue; }
      this.glows(on, [Math.sin(along) * round, up], 0.17, [[0, 'rgba(130, 34, 8, .75)'], [1, 'rgba(130, 34, 8, 0)']]);
    }
  }
  private static glows(on: CanvasRenderingContext2D, [x, y]: Point, far: number,
    inks: readonly (readonly [number, string])[]): void {
    const light = on.createRadialGradient(x, y, 0, x, y, far);
    for (const [at, ink] of inks) { light.addColorStop(at, ink); }
    on.fillStyle = light;
    on.fillRect(x - far, y - far, far * 2, far * 2);
  }
  // The ropes of a web as they hang, each with its shade on the floor (WebSpell), in one picture.
  private static webs(ink: string): HTMLCanvasElement {
    const { unit, far } = this.web, one = far * 2 * unit, { ropes } = WebHung.hung('plain', [0, 0], far * 0.94, () => undefined);
    return this.canvas(one, one, on => {
      on.translate(one / 2, one / 2);
      on.scale(unit, unit);
      on.lineCap = 'round';
      for (const [colour, more, up] of [['rgba(8, 10, 20, .35)', 1.6, 0], ['rgba(40, 44, 58, .9)', 1.5, 1], [ink, 0.9, 1]] as const) {
        on.strokeStyle = colour;
        for (const { from, to, wide, sag } of ropes) { this.thread(on, [from, to], [up, sag, wide * more]); }
      }
    });
  }
  // up: whether it is the rope itself, or its shade.
  private static thread(on: CanvasRenderingContext2D, [a, b]: readonly [Held, Held],
    [up, sag, wide]: readonly [number, number, number]): void {
    on.lineWidth = wide;
    on.beginPath();
    on.moveTo(a.at[0], a.at[1] - a.up * up);
    on.quadraticCurveTo((a.at[0] + b.at[0]) / 2, (a.at[1] + b.at[1] - (a.up + b.up) * up) / 2 + sag * 2 * up, b.at[0],
      b.at[1] - b.up * up);
    on.stroke();
  }
  // What lies on the floor of them.
  // drawn: for a painter of effects, which hangs webs in the air (HallWebs).
  tiles(spells: HallSpells, drawn: boolean): Tile[] {
    const { lights } = HallFires.ball;
    const lit = [...spells.balls.values()].map(({ at }): Tile => ({ key: 'hall/lit', picture: this.lit, part: 1,
      at: [at[0] - lights, at[1] - lights, lights * 2, lights * 2] }));
    if (drawn) { return lit; }
    return [...lit, ...spells.webs.values().map((web): Tile => ({ key: web.burnt ? 'hall/web/burnt' : 'hall/web',
      picture: web.burnt ? this.burnt : this.spun, part: HallSpells.part(web),
      at: [web.at[0] - web.far, web.at[1] - web.far, web.far * 2, web.far * 2] }))];
  }
  // What stands on it, about whoever plays.
  // lit: for a painter of effects, which has the flames of their hands otherwise (HallJets).
  things(spells: HallSpells, you: Point, lit: boolean): Thing[] {
    return [...lit ? [] : spells.fans.map(f => this.flaming(HallSpells.from(f, you), f)),
      ...[...spells.balls.values()].map(b => this.rolling(b.at, b.gone))];
  }
  // They go with whoever they go out from, and rats that they come upon stand before them, dark on the light.
  private flaming([x, y]: Point, fan: Fan): Thing {
    const { way, far } = fan, { one, is: { steps, unit, wide } } = HallFlare;
    const { key, picture, turn } = HallFlare.of(way, far);
    const n = Math.min(steps - 1, Math.floor(HallSpells.fanned(fan) * steps));
    // How far up the floor they come at the most.
    const up = Math.cos(turn + Math.PI / 2) > Math.cos(wide / 2) ? 1
      : Math.max(Math.sin(wide / 2 - turn), Math.sin(-wide / 2 - turn));
    const back = up > 0 ? far * up : -0.03;
    return { key, picture, cut: [n * one, 0, one, one], shade: [n * one, one, one, one],
      foot: [one / 2, one / 2 - back * unit], unit, at: [x, y - back], up: 0, wide: 0 };
  }
  private rolling(at: Point, gone: number): Thing {
    const { steps, unit, across } = HallFires.ball, one = across * unit, { round } = HallFires;
    const n = Math.floor(gone / round / (2 * Math.PI) * steps) % steps;
    return { key: 'hall/sphere', picture: this.sphere, cut: [n * one, 0, one, one], shade: [n * one, one, one, one],
      foot: [one / 2, one / 2], unit, at, up: round, wide: round };
  }
  // What there is besides for a painter of effects: flames upon each ball.
  static marks(spells: HallSpells): Effect[] {
    return [...spells.balls].map(([id, { at }]) => ({ key: `sphere/${id}`, at: [at[0], at[1] - 0.02], high: 0.3,
      substance: 'fire', shape: 'ball', size: 0.4 }));
  }
}
