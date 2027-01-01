import type { Point } from 'kyr-cartographer';
import type { Effect } from '../../effects/effect-types';
import type { Thing, Tile } from '../arena-painter';
import { HallFlare } from './hall-flare';
import { HallSpells, type Fan, type Spun } from './hall-spells';

// The spells that stand in the slots as a painter is told of them (OR-14069): flames and a ball of fire, each as a
// picture, and as an effect for a painter that can have that; and webs, which lie upon the floor.
export class HallFires {
  // The ball in so many steps, and how many points there are to a square; and how far it lights the floor.
  private static readonly ball = { steps: 8, unit: 64, across: 1.4, lights: 2.6 } as const;
  private static readonly web = { unit: 40, far: 4 } as const;
  // How wide the ball is, from its middle, and how high that is off the floor.
  private static readonly round = 0.42;
  private readonly lit = HallFires.lights();
  // The picture of each fan that is seen now, by its number.
  private readonly fans = new Map<number, HTMLCanvasElement>();
  // How far the light goes of a flame that throws none of its own, beside one that does: not quite 0, by which the
  // light that falls on somebody is divided.
  private static readonly dark = 0.01;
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
  // Threads from the middle out, of no two lengths, and threads from each to the next that hang a little inward.
  private static webs(ink: string): HTMLCanvasElement {
    const { unit, far } = this.web, one = far * 2 * unit, many = 19;
    return this.canvas(one, one, on => {
      on.translate(one / 2, one / 2);
      on.scale(unit, unit);
      Object.assign(on, { strokeStyle: ink, fillStyle: ink, lineCap: 'round' });
      this.glows(on, [0, 0], far, [[0, ink.replace(/[\d.]+\)$/, '.2)')], [0.9, ink.replace(/[\d.]+\)$/, '.1)')],
        [1, ink.replace(/[\d.]+\)$/, '0)')]]);
      for (let i = 0; i < many; i++) { this.thread(on, [0, 0], this.knot(i, many, 1), { wide: 0.045, bends: 1 }); }
      for (let ring = 1; ring < 9; ring++) {
        for (let i = 0; i < many; i++) {
          const [from, to] = [this.knot(i, many, ring / 8.4), this.knot((i + 1) % many, many, ring / 8.4)];
          this.thread(on, from, to, { wide: 0.028, bends: 0.93 });
        }
      }
    });
  }
  // A place on one of the threads that go out from the middle, so much of the way along it.
  private static knot(i: number, many: number, out: number): Point {
    const turn = (i + 0.3 * Math.sin(i * 2.4)) / many * 2 * Math.PI;
    const long = this.web.far * (0.9 + 0.1 * Math.sin(i * 3.7)) * out;
    return [Math.cos(turn) * long, Math.sin(turn) * long];
  }
  // bends: how near the middle of it is to the middle of the web, as a part.
  private static thread(on: CanvasRenderingContext2D, [x, y]: Point, [a, b]: Point,
    { wide, bends }: { wide: number; bends: number }): void {
    on.lineWidth = wide;
    on.beginPath();
    on.moveTo(x, y);
    on.quadraticCurveTo((x + a) / 2 * bends, (y + b) / 2 * bends, a, b);
    on.stroke();
  }
  // What lies on the floor of them.
  tiles(spells: HallSpells, you: Point): Tile[] {
    const at = spells.seen(you), { lights } = HallFires.ball;
    const lit: Tile[] = at ? [{ key: 'hall/lit', picture: this.lit, part: 1,
      at: [at[0] - lights, at[1] - lights, lights * 2, lights * 2] }] : [];
    return [...lit, ...spells.webs.values().map((web): Tile => ({ key: web.burnt ? 'hall/web/burnt' : 'hall/web',
      picture: web.burnt ? this.burnt : this.spun, part: HallSpells.part(web),
      at: [web.at[0] - web.far, web.at[1] - web.far, web.far * 2, web.far * 2] }))];
  }
  // What stands on it, about whoever plays.
  things(spells: HallSpells, you: Point): Thing[] {
    const at = spells.seen(you), { ball } = spells;
    for (const id of this.fans.keys()) { if (!spells.fans.some(f => f.id === id)) { this.fans.delete(id); } }
    return [...spells.fans.map(this.flaming.bind(this, you)), ...at && ball ? [this.rolling(at, ball.gone)] : []];
  }
  // They go with whoever they go out from, and rats that they come upon stand before them, dark on the light.
  private flaming([x, y]: Point, fan: Fan): Thing {
    const { id, way, far, since } = fan;
    const { one, is: { steps, unit, wide } } = HallFlare, turn = Math.atan2(way[1], way[0]);
    const n = Math.min(steps - 1, Math.floor(since / HallSpells.lasts.fan * steps));
    // How far up the floor they come at the most.
    const up = Math.cos(turn + Math.PI / 2) > Math.cos(wide / 2) ? 1
      : Math.max(Math.sin(wide / 2 - turn), Math.sin(-wide / 2 - turn));
    const back = up > 0 ? far * up : -0.03;
    let picture = this.fans.get(id);
    if (!picture) { this.fans.set(id, picture = HallFlare.drawn(turn, far)); }
    return { key: `hall/fan/${id}`, picture, cut: [n * one, 0, one, one], shade: [n * one, one, one, one],
      foot: [one / 2, one / 2 - back * unit], unit, at: [x, y - back], up: 0, wide: 0,
      mark: HallFires.cone([x, y], fan, 0) };
  }
  // One of the three tongues that a fan is for a painter of effects, so much to a side of its middle.
  private static cone([x, y]: Point, { id, way, far, since }: Fan, aside: number): Effect {
    const part = since / HallSpells.lasts.fan, strong = Math.min(1, 0.3 + part * 5, (1 - part) * 2.5), up = 0.5;
    return { key: `fan/${id}/${aside}`, at: [x + way[0] * 0.3, y + way[1] * 0.3], high: up, substance: 'fire',
      shape: 'cone', toward: -Math.atan2(way[1], way[0]) + aside, strong,
      size: far / 7 * (0.4 + 0.6 * Math.min(1, part * 3)), ...aside && { reach: HallFires.dark } };
  }
  private rolling(at: Point, gone: number): Thing {
    const { steps, unit, across } = HallFires.ball, one = across * unit, { round } = HallFires;
    const n = Math.floor(gone / round / (2 * Math.PI) * steps) % steps;
    return { key: 'hall/sphere', picture: this.sphere, cut: [n * one, 0, one, one], shade: [n * one, one, one, one],
      foot: [one / 2, one / 2], unit, at, up: round, wide: round };
  }
  // What there is besides for a painter of effects: a wider fan, flames upon the ball, and a web as it burns.
  static marks(spells: HallSpells, you: Point): Effect[] {
    const at = spells.seen(you);
    const out = spells.fans.flatMap(fan => [0.45, -0.45].map(by => HallFires.cone(you, fan, by)));
    if (at) {
      out.push({ key: 'sphere', at: [at[0], at[1] - 0.02], high: 0.3, substance: 'fire', shape: 'ball', size: 0.4 });
    }
    return [...out, ...[...spells.webs].flatMap(([id, web]) => web.burnt ? HallFires.burning(id, web) : [])];
  }
  private static burning(id: number, { at: [x, y], far, gone = 0 }: Spun): Effect[] {
    const part = gone / HallSpells.lasts.goes, strong = Math.min(1, part * 5) * Math.min(1, (1 - part) * 2);
    return Array.from({ length: 12 }, (_, i): Effect => {
      const out = Math.sqrt((i + 0.5) / 12) * far * 0.9, turn = i * 2.39996;
      return { key: `web/${id}/${i}`, at: [x + Math.cos(turn) * out, y + Math.sin(turn) * out], substance: 'fire',
        shape: 'ball', size: 0.45, strong, ...i % 4 && { reach: HallFires.dark } };
    });
  }
}
