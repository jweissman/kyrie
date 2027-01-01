import type { Side, StructureMass } from 'kyr-cartographer';
import type { Rect } from './squares';
import type { WardSite } from './ward-site';

// What the people of a ward build of, and how wide: by how rich it is and how closely built.
export class Houses {
  private static readonly stuffs: readonly (readonly StructureMass['stuff'][])[] = [['timber', 'timber', 'plaster'],
    ['plaster', 'timber', 'brick'], ['brick', 'plaster', 'stone'], ['stone', 'stone', 'plaster']];
  // A row of them, side by side along a block, each with its door to the side told. to: how many storeys, the most.
  static row(site: WardSite, block: Rect, { to, front, flat }: { to: number; front?: Side; flat?: true }): void {
    const { cell: { wealth, dense }, chance } = site, [x, y, w, h] = block, along = w >= h, long = along ? w : h;
    const own = chance.about(`row ${block.join(' ')}`), most = Math.round(10 - 5 * dense), least = Math.max(3,
      most - 3);
    const stuffs = this.stuffs[Math.min(3, Math.floor(wealth * 4))]!;
    for (let at = 0, i = 0; at < long; i++) {
      const asked = own.whole(`wide ${i}`, least, most), wide = long - at - asked < least ? long - at : asked;
      const rect: Rect = along ? [x + at, y, wide, h] : [x, y + at, w, wide], roof = flat ? 'flat' as const
        : own.of(`roof ${i}`) < 0.25 + 0.3 * wealth ? 'hip' as const : 'gable' as const;
      // No two beside one another are of one height, where there is room for that.
      const high = to <= 1 ? to : to - 0.3 * own.whole(`high ${i}`, 0, 2);
      site.mass(rect, [0, high], { roof, stuff: own.pick(`stuff ${i}`, stuffs), cover: wealth > 0.7 ? 'slate' : 'tile',
        along: along ? 1 : 0, ...front !== undefined && { doors: [{ at: this.door(rect, front), floor: 0 }] } });
      at += wide;
    }
  }
  private static door([x, y, w, h]: Rect, front: Side): [number, number] {
    return front === 0 ? [x + w, y + h / 2] : front === 1 ? [x + w / 2, y + h] : front === 2 ? [x, y + h / 2]
      : [x + w / 2, y];
  }
}
