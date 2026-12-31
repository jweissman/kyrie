import { memo, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Box, FloorPlan, Point } from 'kyr-cartographer';
import { PlanPainter } from './plan-painter';
import type { PlanPainting } from './plans-main';

// name: the same for the same floor, known as far and turned alike. left, top: the square of the plan the page's marks
// begin at; square: how wide one is on the page; seen: how much of the page there is for it, from there, in its points.
export interface PaintedAsk { name: string; plan: FloorPlan; here: string; left: number; top: number; square: number;
  seen: Box }
interface Hung { painting: PlanPainting; from: Point; name: string; rooms: ReadonlySet<string> }

// A floor painted (PlanRelief), under the marks of it: they are there first, and it comes when it is made. The one before
// stays until then, where it is still of the same floor, laid by the corner of the plan that never moves.
export class PlanPainted {
  // The last made, so that a plan opened again is there at once.
  private static last?: Hung;
  static readonly View = memo(function View({ name, plan, here, left, top, square, seen }: PaintedAsk) {
    const canvas = useRef<HTMLCanvasElement>(null), unit = Math.round(square * PlanPainted.fine());
    const [hung, hang] = useState(PlanPainted.last), stays = hung && PlanPainted.same(hung, name, plan) ? hung
      : undefined;
    useEffect(() => PlanPainter.ask({ key: name, plan, unit, here }, painting => {
      PlanPainted.last = { painting, from: plan.from, name, rooms: new Set(plan.rooms.map(r => r.id)) };
      hang(PlanPainted.last);
    }), [name, plan, unit, here]);
    const painting = stays?.painting;
    useLayoutEffect(() => {
      if (painting) { canvas.current?.getContext('2d')?.putImageData(new ImageData(painting.rgba, painting.wide,
        painting.tall), 0, 0); }
    }, [painting]);
    if (!stays) { return null; }
    const [x, y, w, h] = stays.painting.box, [dx, dy] = [plan.from[0] - stays.from[0], plan.from[1] - stays.from[1]];
    const at = [(x + dx - left) * square, (y + dy - top) * square] as const;
    return <canvas ref={canvas} className="plan-still" width={stays.painting.wide} height={stays.painting.tall} aria-hidden="true"
      data-painted={stays.name === name || undefined} style={{ left: at[0], top: at[1], width: w * square, height: h * square,
        ...plan.shapes && PlanPainted.faded(at, [w * square, h * square], seen) }} />;
  });
  // The land about a building goes farther than the picture does, or the page: it is gone before either ends.
  private static faded([x, y]: Point, [across, down]: Point, [left, top, w, h]: Box): { maskImage: string;
    maskComposite: string } {
    const sides = ([[90, left - x, w, across], [180, top - y, h, down]] as const).map(([turn, from, long, whole]) => {
      const [a, b] = [Math.max(0, from), Math.min(whole, from + long)];
      return `linear-gradient(${turn}deg, transparent ${a}px, #000 ${a + this.edge}px ${b - this.edge}px, transparent ${b}px)`;
    });
    return { maskImage: sides.join(', '), maskComposite: 'intersect' };
  }
  private static readonly edge = 40;
  // As fine as the screen is, and never more than twice the page's own points.
  private static fine(): number { return Math.min(2, Math.max(1, window.devicePixelRatio || 1)); }
  // No more than so wide a square, and a whole number of the picture's points, so that it is laid point on point.
  static whole(square: number): number { return Math.max(4, Math.floor(square * this.fine())) / this.fine(); }
  private static same({ rooms, name }: Hung, now: string, plan: FloorPlan): boolean {
    return plan.rooms.some(r => rooms.has(r.id)) && name.endsWith(' turned') === now.endsWith(' turned');
  }
}
