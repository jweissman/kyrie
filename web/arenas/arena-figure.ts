// Somebody standing on the floor of an arena, drawn as the floor's own things are: seen from above and a little from
// the south, lit from the north-west, their shadow falling away from them. A square of the floor is the measure.
export class ArenaFigure {
  // How tall and how wide they stand in the picture, in squares, from the middle of their feet.
  static readonly tall = 1.42;
  static readonly wide = 0.42;
  private static readonly ink = { cloth: '#8a6f4d', shade: '#5f4a33', belt: '#33261a', hose: '#3b3630', shoe: '#1f1a16',
    skin: '#c99a73', hair: '#40291a', edge: 'rgba(12, 10, 9, .8)', shadow: 'rgba(8, 8, 12, .5)' } as const;
  // At a point of the canvas, so many of its points to a square; facing by the compass of the page; gone, how far they
  // have walked, or nothing if they stand still.
  static draw(on: CanvasRenderingContext2D, [x, y]: readonly [number, number], unit: number,
    { facing, gone }: { facing: number; gone?: number }): void {
    const { ink } = this, step = gone === undefined ? 0 : Math.sin(gone * 4.2), bob = Math.abs(step) * 0.03;
    const [side, front] = [Math.cos(facing), Math.sin(facing)];
    on.save();
    on.translate(x, y);
    on.scale(unit, unit);
    on.lineJoin = 'round';
    this.shape(on, ink.shadow, () => { on.ellipse(0.3, 0.17, 0.52, 0.17, 0.5, 0, 7); });
    for (const leg of [-1, 1]) {
      const go = step * leg * 0.13, foot = [leg * 0.1 * Math.abs(front) + go * side, go * front * 0.7] as const;
      this.limb(on, [leg * 0.09 * Math.abs(front), -0.5 - bob], foot, 0.15, ink.hose);
      this.shape(on, ink.shoe, () => { on.ellipse(foot[0] + side * 0.05, foot[1], 0.1, 0.06, 0, 0, 7); });
    }
    on.translate(0, -bob);
    const arm = (n: number) => { this.limb(on, [n * 0.2, -0.93], [n * 0.25 - step * n * side * 0.16, -0.58 - step * n * front * 0.06], 0.12, ink.shade); };
    if (front < 0) { arm(1); arm(-1); }
    this.shape(on, ink.cloth, () => {
      on.moveTo(-0.17, -1.0); on.quadraticCurveTo(0, -1.07, 0.17, -1.0); on.lineTo(0.25, -0.38);
      on.quadraticCurveTo(0, -0.29, -0.25, -0.38); on.closePath();
    }, true);
    this.shape(on, ink.shade, () => {
      on.moveTo(0.06, -1.03); on.lineTo(0.17, -1.0); on.lineTo(0.25, -0.38); on.lineTo(0.1, -0.34); on.closePath();
    });
    this.shape(on, ink.belt, () => { on.rect(-0.215, -0.66, 0.43, 0.055); });
    if (front >= 0) { arm(1); arm(-1); }
    this.head(on, side, front);
    on.restore();
  }
  private static head(on: CanvasRenderingContext2D, side: number, front: number): void {
    const { ink } = this;
    this.shape(on, ink.hair, () => { on.arc(0, -1.2, 0.165, 0, 7); }, true);
    // The face, where it is turned to be seen: under the hair, and round to the side they go.
    if (front > -0.5) {
      this.shape(on, ink.skin, () => { on.ellipse(side * 0.07, -1.16 + 0.02 * front, 0.115 - 0.03 * Math.abs(side), 0.105, 0, 0, 7); });
    }
  }
  private static shape(on: CanvasRenderingContext2D, fill: string, path: () => void, edged = false): void {
    on.beginPath();
    path();
    on.fillStyle = fill;
    on.fill();
    if (edged) { on.strokeStyle = this.ink.edge; on.lineWidth = 0.025; on.stroke(); }
  }
  private static limb(on: CanvasRenderingContext2D, from: readonly [number, number], to: readonly [number, number],
    thick: number, ink: string): void {
    on.beginPath();
    on.moveTo(...from);
    on.lineTo(...to);
    Object.assign(on, { strokeStyle: ink, lineWidth: thick, lineCap: 'round' });
    on.stroke();
  }
}
