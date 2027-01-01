import type { Point } from '../effect-types';
import { Ward, type Rung, type Warding } from './ward';
import { type OnPane, WardShape } from './ward-shape';

type On = CanvasRenderingContext2D;

// The same shield on a plain canvas, by lines and even colours (OR-14335): its rim, its pane, a keel down it, the ring
// of light that runs out from a blow, and the pieces it goes to.
export class WardPlain {
  // put: where on the canvas it stands on the floor; unit: how many of its points there are to a square.
  static draw(this: void, one: Warding, on: On, put: readonly [number, number], unit: number): void {
    const { broke, strong = 1, rises, large = 1 } = one;
    if (rises <= 0 || (broke ?? 0) > Ward.lasts.breaks) { return; }
    on.save();
    on.translate(put[0], put[1] - Ward.up(one) * unit);
    on.scale(unit * large, -unit * large);
    on.lineJoin = 'round';
    on.globalAlpha = strong;
    if (broke === undefined) { WardPlain.whole(one, on); } else { WardPlain.broken(one, on, broke); }
    on.restore();
  }
  private static line(on: On, all: readonly Point[]): void {
    on.beginPath();
    for (const [i, p] of all.entries()) { if (i) { on.lineTo(...p); } else { on.moveTo(...p); } }
    on.closePath();
  }
  private static risen(this: void, faces: Point, over: number, [x, up]: OnPane): Point {
    return WardShape.put([x, Math.min(up, over)], faces);
  }
  // Put where it is as it swells toward a blow that it throws back.
  private static swollen(this: void, put: (on: OnPane) => Point, [a, b]: Point, last: Rung | undefined,
    on: OnPane): Point {
    const [x, y] = put(on);
    if (!last?.back) { return [x, y]; }
    const [hx, hy] = put(last.at), swell = Ward.swells(last.since) * Math.exp(-((x - hx) ** 2 + (y - hy) ** 2) * 3.2);
    return [x + (a + (x - hx) * 0.55) * swell, y + (-b + (y - hy) * 0.55) * swell];
  }
  private static whole({ faces, clear, rises, rungs, worn }: Warding, on: On): void {
    const { is: { top, foot, thick }, edge } = WardShape, over = -foot + (top + foot + 0.1) * rises;
    const put = WardPlain.swollen.bind(undefined, WardPlain.risen.bind(undefined, faces, over), faces, rungs[0]);
    const rim = edge.map(p => put(p));
    WardPlain.line(on, edge.map(([x, up]) => WardShape.put([x, Math.min(up, over)], faces, thick)));
    Object.assign(on, { lineWidth: 0.035, strokeStyle: `rgba(84, 118, 196, ${0.16 + 0.5 * clear})` });
    on.stroke();
    WardPlain.line(on, rim);
    on.fillStyle = `rgba(150, 186, 255, ${0.05 + 0.23 * clear})`;
    on.fill();
    Object.assign(on, { lineWidth: 0.045, strokeStyle: `rgba(226, 238, 255, ${0.3 + 0.65 * clear})` });
    on.stroke();
    on.clip();
    Object.assign(on, { lineWidth: 0.02, strokeStyle: `rgba(226, 238, 255, ${0.05 + 0.37 * clear})` });
    WardPlain.line(on, [put([0, top]), put([0, -foot])]);
    on.stroke();
    for (const { at, since, hard } of rungs) {
      const left = hard * Math.exp(-since * 3), far = 0.05 + since * 3.4, around = Array.from({ length: 24 }, (_, i) =>
        put([at[0] + Math.cos(i * Math.PI / 12) * far, at[1] + Math.sin(i * Math.PI / 12) * far]));
      WardPlain.line(on, around);
      Object.assign(on, { lineWidth: 0.09, strokeStyle: `rgba(244, 249, 255, ${left})` });
      on.stroke();
    }
    if (worn) { WardPlain.cracks(on, { from: rungs[0]?.at ?? [0, 0], put, worn }); }
  }
  // From where it was struck last toward its edge, the further the more it is worn.
  private static cracks(on: On, { from, put, worn }: { from: OnPane; put(p: OnPane): Point; worn: number }): void {
    Object.assign(on, { lineWidth: 0.018, strokeStyle: `rgba(238, 245, 255, ${0.3 + 0.5 * worn})` });
    on.beginPath();
    for (const [a, b] of WardPlain.parts) {
      const to = WardPlain.between(WardShape.edge[a]!, WardShape.edge[b]!);
      const half = WardPlain.between(from, to, worn * 0.5), bent: OnPane = [half[0] + 0.05, half[1] - 0.04];
      on.moveTo(...put(from)); on.lineTo(...put(bent)); on.lineTo(...put(WardPlain.between(from, to, worn)));
    }
    on.stroke();
  }
  private static between(a: OnPane, b: OnPane, part = 0.5): OnPane {
    return [a[0] + (b[0] - a[0]) * part, a[1] + (b[1] - a[1]) * part];
  }
  // Its pieces, each from one corner of its edge to another.
  private static readonly parts = Array.from({ length: 8 }, (_, i) =>
    [0, 1].map(more => Math.round((i + more) * WardShape.edge.length / 8) % WardShape.edge.length) as [number, number]);
  private static broken({ faces, rungs: [last], inward }: Warding, on: On, since: number): void {
    const from = last?.at ?? [0, 0], left = 1 - since / Ward.lasts.breaks, heart = WardShape.put(from, faces);
    for (const [i, [a, b]] of WardPlain.parts.entries()) {
      const edge = WardShape.edge.slice(a, b > a ? b + 1 : undefined), all = [heart, ...edge.map(p =>
        WardShape.put(p, faces)), ...b > a ? [] : [WardShape.put(WardShape.edge[0]!, faces)]];
      const [x, y] = [0, 1].map(k => all.reduce((n, p) => n + p[k]!, 0) / all.length) as [number, number];
      const out = (1 - Math.exp(-since * 5)) * 1.1, in_ = inward ? out * 0.7 : 0, turn = (i % 3 - 1) * 2.4 * since;
      on.save();
      on.translate(x + (x - heart[0]) * out - faces[0] * in_,
        y + (y - heart[1]) * out + 0.25 * out + faces[1] * in_ - 2.3 * since * since);
      on.rotate(turn);
      WardPlain.line(on, all.map(p => [(p[0] - x) * 0.94, (p[1] - y) * 0.94]));
      Object.assign(on, { lineWidth: 0.03, fillStyle: `rgba(170, 200, 255, ${0.35 * left})`,
        strokeStyle: `rgba(236, 244, 255, ${0.9 * left})` });
      on.fill();
      on.stroke();
      on.restore();
    }
  }
}
