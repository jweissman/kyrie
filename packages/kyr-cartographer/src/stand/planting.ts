import type { Chance } from '../chance';
import { landscapes } from '../landscapes';
import type { Point } from '../plan-types';
import type { Stage } from '../stage';
import type { StructureLand, StructureMark, StructureThing } from '../structure-types';
import { StoodLines } from './stood-lines';
import type { RoomForm } from './stood-asked';

// A break in a ridge, a stand with an open centre, or the margin of a pond. Work from the head
// of the room like an aisle. A ledge has a sunny foot, a tree has shade and a pond has two banks.
export class Planting {
  static lay(stage: Stage, forms: readonly RoomForm[], land: StructureLand, chance: Chance): void {
    const { wide, long } = stage, { rock, low, tall } = landscapes[land];
    if (forms.includes('bank') && wide >= 5 && long >= 6) {
      for (const side of [0, wide - 1]) {
        const y = Math.floor(long / 2) + (side ? 1 : -1);
        stage.plant('bulrush', side, y);
        stage.plant('iris', side, y + (side ? -1 : 1));
      }
    }
    if (wide < 7 || long < 8) { return; }
    if (forms.includes('pass')) {
      for (const side of [1, wide - 3]) {
        const y = side === 1 ? 1 : long - 3;
        const off = long >= 12 ? chance.whole(`bank ${side}`, 1, 3) : 0;
        this.group(stage, [side, y === 1 ? y + off : y - off], rock, low);
      }
    }
    if (forms.includes('grove')) {
      for (const x of [1, wide - 3]) {
        const tree = tall.length ? chance.pick(`tree ${x}`, tall) : rock;
        this.group(stage, [x, x === 1 ? long - 3 : 1], tree, low);
      }
    }
  }
  private static group(stage: Stage, [x, y]: Point, high: StructureThing, low: StructureThing): void {
    let n = 2;
    if (stage.wide >= 12 && stage.long >= 15) {
      const u = x === 1 ? x : x - 1, v = y < stage.long / 2 ? y : y - 1;
      if (stage.plant(high, u, v, 3)) { x = u; y = v; n = 3; }
    }
    if (n === 2 && !stage.plant(high, x, y, n)) { return; }
    const edge = x === 1 ? x + n : x - 1, toe = y < stage.long / 2 ? y + n : y - 1;
    stage.plant(low, x, toe);
    stage.plant(low, edge, y + 1);
    if (n === 3) {
      stage.plant(low, edge, toe);
      stage.plant(low, x + 2, toe);
    }
  }
  // Two winding banks, with a dry way across. The curves stay within the same strip kept by Stage.
  static brook(stage: Stage, chance: Chance, land: StructureLand): StructureMark[] {
    const { wide, long } = stage, bank = Math.floor((wide - 2) / 2);
    if (wide < 7 || long < 10) { return []; }
    const deep = long < 12 || long % 2 ? 3 : 4, mid = Math.floor((long - deep) / 2);
    const start = [mid, mid - 2, mid + 2, 1, long - deep - 1].find(y =>
      y >= 1 && y + deep < long && stage.channel(y, deep, bank));
    if (start === undefined) { return []; }
    const left: Point[] = [], right: Point[] = [], bend = chance.of('bend') * Math.PI * 2;
    for (let i = 0; i <= wide * 3; i++) {
      const x = i / 3, y = start + deep / 2 + Math.sin(x * 0.73 + bend) * deep * 0.19;
      const half = (0.21 + 0.06 * Math.cos(x * 1.6 + bend)) * deep;
      const [u, v] = stage.local([x, y - half, 0, 0]), [a, b] = stage.local([x, y + half, 0, 0]);
      left.push([u, v]); right.push([a, b]);
    }
    if (long > 12) {
      stage.plant(land === 'under' ? 'glowcaps' : 'bulrush', 1, start - 1);
      stage.plant(land === 'under' ? 'glowcaps' : 'iris', wide - 2, start + deep);
    }
    const bridge = stage.local([bank, start - 0.25, wide - bank * 2, deep + 0.5]);
    const marks: StructureMark[] = [{ lies: 'water', at: [...left, ...right.reverse()] },
      { lies: 'planks', at: StoodLines.box(bridge) }];
    if (long > 12) {
      stage.keep([bank, 0, wide - bank * 2, long]);
      const trail = [0, start / 2, start, start + deep, (long + start + deep) / 2, long].map((y, i): Point => {
        const [x, v] = stage.local([wide / 2 + (i === 1 ? 0.6 : i === 4 ? -0.6 : 0), y, 0, 0]);
        return [x, v];
      });
      marks.unshift({ lies: 'earth', at: trail, line: true, wide: 1.4 });
    }
    return marks;
  }
}
