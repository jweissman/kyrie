import type { Point } from 'kyr-cartographer';
import type { Thing, Tile } from '../arena-painter';
import type { Flying, HallFlights } from './hall-flights';
import { HallFoes } from './hall-foes';
import type { HallRats } from './hall-rats';

// The pictures of the stones of the slings (OR-14280), and of where a club is about to come down. Both are laid over
// whatever hangs above the floor too, or nobody could step aside beneath a tree.
export class HallStones {
  // How high one goes, and how high it is where it comes down.
  private static readonly high = { from: 0.95, to: 0.45 } as const;
  private readonly stone = HallStones.pictured();
  private readonly blow = HallStones.blows();
  // In the page's own memory, as the card's sheet is given a copy (HallGlows).
  private static canvas(size: Point, draw: (on: CanvasRenderingContext2D) => void): HTMLCanvasElement {
    const canvas = Object.assign(document.createElement('canvas'), { width: size[0], height: size[1] });
    draw(canvas.getContext('2d', { willReadFrequently: true })!);
    return canvas;
  }
  // Pale, with a dark edge, and so seen on any floor; and its shadow.
  private static pictured(): HTMLCanvasElement {
    return this.canvas([80, 40], on => {
      HallFoes.stone(on, [20, 20], 10);
      on.fillStyle = 'rgba(8, 8, 12, .5)';
      on.beginPath();
      on.ellipse(60, 20, 11, 7, 0, 0, 7);
      on.fill();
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
  static up({ gone }: Flying): number {
    const { from, to } = HallStones.high;
    return from + (to - from) * Math.min(1, gone / 8);
  }
  things(stones: HallFlights): Thing[] {
    return [...stones.all.values()].map(stone => ({ key: 'hall/stone', picture: this.stone, cut: [0, 0, 40, 40],
      shade: [40, 0, 40, 40], foot: [20, 20], unit: 80, at: stone.at, up: HallStones.up(stone), wide: 0.2 }));
  }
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
  // The same again over what hides the floor there.
  over(flights: HallFlights, foes: HallRats, hides: (at: Point) => boolean): Tile[] {
    const stones = [...flights.all.values()].filter(s => hides(s.at)).map((stone): Tile => ({ key: 'hall/stone/over',
      picture: this.alone, part: 1, at: [stone.at[0] - 0.25, stone.at[1] - 0.25 - HallStones.up(stone), 0.5, 0.5] }));
    return [...this.tiles(foes).filter(({ at: [x, y, wide, tall] }) => hides([x + wide / 2, y + tall / 2]))
      .map(t => ({ ...t, part: t.part * 0.4 })), ...stones];
  }
  private readonly alone = HallStones.canvas([40, 40], on => { HallFoes.stone(on, [20, 20], 10); });
}
