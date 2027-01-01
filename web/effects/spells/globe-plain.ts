import { FireParts as F } from './fire-parts';
import { Globe, type Globed } from './globe';
import { GlobeShape, type PaneOf } from './globe-shape';

type On = CanvasRenderingContext2D;

// The same globe on a plain canvas (DR-735), one side of it at a time: its leads, and what has died on it, in even
// colours.
export class GlobePlain {
  // side: 1 for the one toward the eye. put: where on the canvas its middle is on the floor; unit: how many of its
  // points there are to a square.
  static draw(this: void, [one, side]: readonly [Globed, number], on: On,
    put: readonly [number, number], unit: number): void {
    const { rises, clear, strong = 1, broke = 0, stains } = one, { lasts } = Globe;
    const left = strong * (1 - F.soft(broke / lasts.breaks));
    if (rises <= 0 || left <= 0) { return; }
    on.save();
    on.translate(...put);
    on.scale(unit, -unit);
    on.globalAlpha = left * (side < 0 ? 0.6 : 1);
    const line = `rgba(206, 224, 255, ${0.14 + 0.4 * clear})`;
    Object.assign(on, { lineWidth: 0.03, strokeStyle: line, fillStyle: `rgba(150, 186, 255, ${0.02 + 0.05 * clear})` });
    for (const of of GlobeShape.all) {
      const middle = GlobeShape.middle(of);
      if (GlobeShape.near(middle) !== side > 0 || middle[1] > rises * Math.PI * 0.55) { continue; }
      GlobePlain.pane(on, of, one.far);
      const stain = stains.find(s => s.since < lasts.stains && GlobeShape.of(s.at).join() === of.join());
      if (!stain) { continue; }
      const [r, g, b] = stain.colour.map(x => Math.round(x * 255));
      const much = F.soft((lasts.stains - stain.since) / lasts.pales);
      on.save();
      on.fillStyle = `rgba(${r}, ${g}, ${b}, ${much * (0.5 + 0.35 * Math.exp(-stain.since * 2))})`;
      on.fill();
      on.restore();
    }
    on.restore();
  }
  private static pane(on: On, of: PaneOf, far: number): void {
    on.beginPath();
    for (const [i, p] of GlobeShape.edge(of).entries()) {
      const [x, y] = GlobeShape.put(p, far);
      if (i) { on.lineTo(x, y); } else { on.moveTo(x, y); }
    }
    on.closePath();
    on.fill();
    on.stroke();
  }
}
