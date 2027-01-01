import type { Point } from 'kyr-cartographer';
import type { Thing, Tile } from '../arena-painter';
import { HallFlights, type Down } from './hall-flights';
import type { HallRats } from './hall-rats';
import { HallHung } from './hall-hung';
import { HallShafts } from './hall-shafts';

// What is shot at whoever plays (OR-14280, OR-14334), and the pictures of where a club is about to come down, which are
// laid over whatever hangs above the floor too, or nobody could step aside beneath a tree.
export class HallStones {
  private readonly grey = HallStones.pictured();
  private readonly shafts = new HallShafts();
  private readonly blow = HallStones.blows();
  // In the page's own memory, as the card's sheet is given a copy (HallGlows).
  private static canvas(size: Point, draw: (on: CanvasRenderingContext2D) => void): HTMLCanvasElement {
    const canvas = Object.assign(document.createElement('canvas'), { width: size[0], height: size[1] });
    draw(canvas.getContext('2d', { willReadFrequently: true })!);
    return canvas;
  }
  // A river stone in the round: no two sides of it alike, lit from above and to the left, and grained; and its shadow.
  private static pictured(): HTMLCanvasElement {
    return this.canvas([160, 80], on => {
      const light = on.createRadialGradient(33, 31, 1, 40, 40, 21);
      for (const [at, ink] of [[0, '#d3cfc4'], [0.3, '#a5a198'], [0.68, '#67645f'], [1, '#2f2d30']] as const) {
        light.addColorStop(at, ink);
      }
      on.save();
      on.beginPath();
      for (const [x, y, tx, ty] of this.round) { on.quadraticCurveTo(x, y, tx, ty); }
      on.closePath();
      on.fillStyle = light;
      on.fill();
      on.clip();
      for (const [x, y, wide, ink] of this.grain) {
        on.fillStyle = ink;
        on.beginPath();
        on.ellipse(x, y, wide, wide * 0.55, 0.5, 0, 7);
        on.fill();
      }
      on.restore();
      on.fillStyle = 'rgba(8, 8, 12, .5)';
      on.beginPath();
      on.ellipse(120, 40, 20, 11, 0, 0, 7);
      on.fill();
    });
  }
  // Its outline, each bend of it and where that ends; and the spots and the pale vein on it.
  private static readonly round = [[23, 42, 23, 37], [24, 25, 37, 23], [52, 21, 57, 33], [61, 46, 50, 54],
    [37, 60, 28, 51], [23, 46, 23, 37]] as const;
  private static readonly grain = [[46, 44, 7, 'rgba(38, 36, 40, .22)'], [34, 47, 5, 'rgba(38, 36, 40, .2)'],
    [44, 31, 4, 'rgba(226, 222, 210, .2)'], [32, 32, 3, 'rgba(250, 248, 240, .5)'],
    [38, 40, 1.5, 'rgba(40, 38, 42, .4)'], [50, 38, 1.5, 'rgba(40, 38, 42, .35)'],
    [41, 50, 1.3, 'rgba(210, 206, 196, .35)']] as const;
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
  private stone(at: Point, up: number): Thing {
    return { key: 'hall/stone', picture: this.grey, cut: [0, 0, 80, 80], shade: [80, 0, 80, 80], foot: [40, 40],
      unit: 168, at, up, wide: 0.2 };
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
  // Where the clubs that are up shall fall, the plainer the sooner.
  tiles(foes: HallRats): Tile[] {
    return [...foes.all.values()].flatMap(({ raised, smote }): Tile[] => {
      const blow = raised ?? smote;
      if (!blow) { return []; }
      const { at: [x, y], wide, since, up } = blow;
      const part = raised ? 0.35 + 0.65 * Math.min(1, since / up) : Math.max(0, 1 - since / 420);
      return [{ key: 'hall/blow', picture: this.blow, part, at: [x - wide, y - wide, wide * 2, wide * 2] }];
    });
  }
  // The clubs again over what hides the floor there.
  over(foes: HallRats, hides: (at: Point) => boolean): Tile[] {
    return this.tiles(foes).filter(({ at: [x, y, wide, tall] }) => hides([x + wide / 2, y + tall / 2]))
      .map(t => ({ ...t, part: t.part * 0.4 }));
  }
}
