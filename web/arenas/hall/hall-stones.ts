import type { Point } from 'kyr-cartographer';
import type { Thing, Tile } from '../arena-painter';
import { HallFlights, type Down } from './hall-flights';
import type { Blow, HallRats } from './hall-rats';
import { HallHung } from './hall-hung';
import { HallShafts } from './hall-shafts';

// What is shot at whoever plays (OR-14280, OR-14334), and the pictures of where a club is about to come down, which are
// laid over whatever hangs above the floor too, or nobody could step aside beneath a tree.
export class HallStones {
  private readonly grey = HallStones.pictured();
  private readonly shafts = new HallShafts();
  private readonly blow = HallStones.blows();
  private readonly closes = HallStones.ring();
  // In the page's own memory, as the card's sheet is given a copy (HallGlows).
  private static canvas(size: Point, draw: (on: CanvasRenderingContext2D) => void): HTMLCanvasElement {
    const canvas = Object.assign(document.createElement('canvas'), { width: size[0], height: size[1] });
    draw(canvas.getContext('2d', { willReadFrequently: true })!);
    return canvas;
  }
  // A stone as it is found in a field, no two corners of it alike, in so many turns of it, lit from the upper left;
  // and its shadow.
  private static readonly corners: readonly Point[] = [[-9, -1], [-6, -6.5], [0.5, -7.5], [6.5, -5], [9, 0.5], [6, 6],
    [-1, 7], [-7, 5]];
  private static readonly turns = 8;
  private static pictured(): HTMLCanvasElement {
    const { turns } = this;
    return this.canvas([40 * (turns + 1), 40], on => {
      for (let i = 0; i < turns; i++) { this.hewn(on, [20 + 40 * i, 20], i / turns * 2 * Math.PI); }
      on.fillStyle = 'rgba(8, 8, 12, .5)';
      on.beginPath();
      on.ellipse(20 + 40 * turns, 20, 9, 5, 0, 0, 7);
      on.fill();
    });
  }
  // Three faces of it: the upper, the one toward us, and the one that is in the dark.
  private static hewn(on: CanvasRenderingContext2D, [x, y]: Point, turn: number): void {
    const c = Math.cos(turn), s = Math.sin(turn), all = this.corners.map(([a, b]): Point =>
      [x + a * c - b * s, y + (a * s + b * c) * 0.86]);
    const ridge: Point = [x + 1.6 * c, y - 1.2 + 1.2 * s];
    for (const [i, [a, b]] of all.entries()) {
      const [p, q] = all[(i + 1) % all.length]!, lit = (x - (a + p) / 2 + (y - (b + q) / 2) * 1.5) / 14;
      const grey = Math.round(104 + 74 * Math.max(-1, Math.min(1, lit)));
      on.beginPath();
      on.moveTo(...ridge); on.lineTo(a, b); on.lineTo(p, q);
      on.closePath();
      Object.assign(on, { fillStyle: `rgb(${grey}, ${grey - 5}, ${grey - 14})`, lineWidth: 0.7 });
      on.strokeStyle = on.fillStyle;
      on.fill();
      on.stroke();
    }
  }
  // What closes upon that round until the club falls: as wide as the blow when it does, and so it says where and when.
  private static ring(): HTMLCanvasElement {
    return this.canvas([256, 256], on => {
      for (const [wide, ink] of [[16, 'rgba(150, 20, 12, .25)'], [8, 'rgba(214, 40, 24, .55)'],
        [3.5, '#ff6a48']] as const) {
        Object.assign(on, { strokeStyle: ink, lineWidth: wide });
        on.beginPath();
        on.arc(128, 128, 118, 0, 7);
        on.stroke();
      }
    });
  }
  // Where a club shall fall: a dark round on the floor, its edge the clearest.
  private static blows(): HTMLCanvasElement {
    return this.canvas([192, 192], on => {
      const dark = on.createRadialGradient(96, 96, 0, 96, 96, 92);
      for (const [at, ink] of [[0, 'rgba(20, 10, 8, .3)'], [0.8, 'rgba(20, 10, 8, .5)'],
        [1, 'rgba(20, 10, 8, .62)']] as const) {
        dark.addColorStop(at, ink);
      }
      on.beginPath();
      on.arc(96, 96, 91, 0, 7);
      Object.assign(on, { fillStyle: dark, strokeStyle: '#f0d9b0', lineWidth: 4 });
      on.fill();
      on.stroke();
    });
  }
  // It turns over as it goes, and lies as it came to lie.
  private stone(at: Point, up: number): Thing {
    const { turns } = HallStones, turned = Math.floor((at[0] * 1.9 + at[1] * 2.3) * turns / 2), n = turned % turns;
    return { key: 'hall/stone', picture: this.grey, cut: [(n < 0 ? n + turns : n) * 40, 0, 40, 40],
      shade: [40 * turns, 0, 40, 40], foot: [20, 20], unit: 120, at, up, wide: 0.15 };
  }
  // All that is in the air, and all that has come down. lit: for a painter with lights, by which what flies is seen as
  // it is, however dark the floor is.
  things({ all, down, hung }: HallFlights, you: { at: Point; facing: number }, lit: boolean): Thing[] {
    const flies = [...all.values()].map(shot => shot.what === 'arrow' ? this.shafts.flies(shot)
      : this.stone(shot.at, HallFlights.arc(shot).up));
    for (const one of hung.all) {
      flies.push(one.what === 'arrow' ? this.shafts.hangs(one) : this.stone(one.at, HallHung.now(one).up));
    }
    return [...lit ? flies.map(t => ({ ...t, glows: true as const })) : flies,
      ...down.filter(d => d.since >= 0).map(d => d.what === 'arrow' ? this.shafts.left(d, you) : this.stone(...HallStones.rolls(d)))];
  }
  // A stone hops once from where it fell, and rolls to rest; one that met somebody drops at their feet, and
  // one that hung in the air lies where it dropped.
  private static rolls({ at: [x, y], way, up, in: where, since, lies }: Down): [Point, number] {
    if (lies !== undefined) { return [[x, y], up]; }
    const part = Math.min(1, since / 420), far = where === 'floor' ? 0.7 * (1 - (1 - part) ** 2) : -0.35 * part;
    const hop = where === 'floor' ? 0.22 * 4 * part * (1 - part) : up * (1 - part * part);
    return [[x + way[0] * far, y + way[1] * far], hop];
  }
  aims(foes: HallRats, you: Point): Thing[] { return this.shafts.aims(foes.all, you); }
  // How far out the ring is that closes on where a club falls: as wide as the blow as it comes.
  static closes({ wide, since, up }: Pick<Blow, 'wide' | 'since' | 'up'>): number {
    return wide * (1 + 0.9 * (1 - Math.min(1, since / up)));
  }
  // Where the clubs that are up shall fall, the plainer the sooner.
  tiles(foes: HallRats): Tile[] {
    return [...foes.all.values()].flatMap(({ raised, smote, dead }): Tile[] => {
      const blow = raised ?? smote;
      // One who has fallen strikes nobody.
      if (!blow || dead !== undefined) { return []; }
      const { at: [x, y], wide, since, up } = blow;
      const part = raised ? 0.35 + 0.65 * Math.min(1, since / up) : Math.max(0, 1 - since / 420);
      const far = HallStones.closes(blow) * 128 / 118;
      return [{ key: 'hall/blow', picture: this.blow, part, at: [x - wide, y - wide, wide * 2, wide * 2] },
        ...raised ? [{ key: 'hall/closes', picture: this.closes, part,
          at: [x - far, y - far, far * 2, far * 2] as const }]
          : []];
    });
  }
  // The clubs again over what hides the floor there.
  over(foes: HallRats, hides: (at: Point) => boolean): Tile[] {
    return this.tiles(foes).filter(({ at: [x, y, wide, tall] }) => hides([x + wide / 2, y + tall / 2]))
      .map(t => ({ ...t, part: t.part * 0.4 }));
  }
}
