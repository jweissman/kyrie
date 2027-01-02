import type { Pointed } from 'kyr-cartographer';
import { ArenaCanvas } from './arena-canvas';
import type { ArenaLens } from './arena-lens';
import { ArenaMarks } from './arena-marks';
import type { ArenaPainter, Frame } from './arena-painter';
import { OwnEyes } from './own-eyes';

// What is pointed at, outlined on a canvas over its painter's, for a painter that cannot draw the line itself. It is in
// the page only while there is a line to see: a second canvas as large as the page is laid on the first at every frame,
// be it empty.
export class ArenaOutline {
  private readonly canvas = document.createElement('canvas');
  private marks?: ArenaMarks;
  constructor(private readonly box: HTMLElement, private readonly lens: Pick<ArenaLens, 'scale' | 'view'>) { }
  // What of a frame has a line about it here: not what is seen from one's own eyes, where a line on the floor's picture
  // would lie beside the thing; nor what stands in a place of solids, which is lighter itself.
  static of({ arena: { storeyed }, outlined: of }: Frame, by: ArenaPainter): Pointed | undefined {
    const lit = by.ahead && storeyed?.solids && of?.high && of.kind !== 'somebody';
    return by.outlines || OwnEyes.on || lit ? undefined : of;
  }
  drawn(at: Pointed | undefined, dots: readonly [number, number], points: number): void {
    const { box, canvas, lens } = this;
    if (!at) { canvas.remove(); return; }
    const on = canvas.getContext('2d')!;
    if (!ArenaCanvas.sized(canvas, dots)) { on.clearRect(0, 0, ...dots); }
    this.marks ??= new ArenaMarks(on, lens);
    this.marks.outlined(at, points);
    if (!canvas.isConnected) { box.append(canvas); }
  }
}
