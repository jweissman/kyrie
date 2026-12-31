// Somebody standing on the floor of an arena, drawn as the floor's own things are: seen from above and a little from
// the south, lit from the north-west, their shadow falling away from them. A square of the floor is the measure.
export class ArenaFigure {
  // How tall and how wide they stand in the picture, in squares, from the middle of their feet.
  static readonly tall = 1.42;
  static readonly wide = 0.42;
  private static readonly ink = { cloth: '#8a6f4d', shade: '#5f4a33', dim: '#43341f', belt: '#33261a', hose: '#4a443c', far: '#28241f', shoe: '#1f1a16',
    skin: '#c99a73', hair: '#40291a', edge: 'rgba(12, 10, 9, .8)', shadow: 'rgba(8, 8, 12, .5)' } as const;
  // How far one foot comes down past the other, in squares; and how far a foot is carried over by the body while it is
  // down, across the page and up or down it. It is down for just so long as the body takes to go that far, so that it
  // stands on its own spot of the floor until it lifts, whichever way they go.
  static readonly step = 1.3;
  private static readonly carried = { across: 0.86, along: 0.5 } as const;
  // Where a foot is, before the body or behind it, and how high it is off the floor, once so far has been gone.
  static foot(gone: number, front: number, left: boolean): { ahead: number; up: number } {
    const { across, along } = this.carried, far = across + (along - across) * Math.abs(front), whole = this.step * 2;
    const into = ((gone + (left ? this.step : 0)) % whole + whole) % whole;
    if (into < far) { return { ahead: far / 2 - into, up: 0 }; }
    const part = (into - far) / (whole - far), soft = part * part * (3 - 2 * part);
    return { ahead: far * (soft - 0.5), up: Math.sin(part * Math.PI) * 0.17 };
  }
  // Their shadow on the floor, drawn before whatever else lies there.
  static shadow(on: CanvasRenderingContext2D, [x, y]: readonly [number, number], unit: number): void {
    on.save();
    on.translate(x, y);
    on.scale(unit, unit);
    this.shape(on, this.ink.shadow, () => { on.ellipse(0.3, 0.15, 0.5, 0.16, 0.5, 0, 7); });
    on.restore();
  }
  // At a point of the canvas, so many of its points to a square; facing by the compass of the page; how far they have
  // walked in all, and how much of their pace they are at, from 0, standing, to 1.
  static draw(on: CanvasRenderingContext2D, [x, y]: readonly [number, number], unit: number,
    { facing, gone, pace }: { facing: number; gone: number; pace: number }): void {
    const { ink } = this, [side, front] = [Math.cos(facing), Math.sin(facing)];
    const bob = Math.abs(Math.sin(gone / this.step * Math.PI)) * 0.045 * pace;
    on.save();
    on.translate(x, y);
    on.scale(unit, unit);
    on.lineJoin = 'round';
    // The limbs of the side turned from the eye are drawn first, darker and a little higher, so that left and right are
    // told apart as they pass. A side of the body lies across the way they face: to its left, or to its right.
    const sides = [true, false].map(left => ({ left, out: left ? [front, -side] as const : [-front, side] as const }))
      .sort((a, b) => a.out[1] - b.out[1]);
    for (const [near, { left, out }] of sides.entries()) {
      const { ahead, up } = this.foot(gone, front, left), go = ahead * pace, dark = !near && Math.abs(side) > 0.35;
      const hip = [out[0] * 0.09, -0.5 - bob] as const;
      const foot = [out[0] * 0.1 + go * side, out[1] * 0.05 + go * front - up * pace - (dark ? 0.03 : 0)] as const;
      // The leg ends at the ankle; the shoe is set over it, its sole on the foot's own place and its toe where they face.
      const ankle = [foot[0] - side * 0.02, foot[1] - 0.075] as const;
      this.limb(on, [hip, [(hip[0] + ankle[0]) / 2 + side * (0.05 + up * 0.5) * pace, (hip[1] + ankle[1]) / 2], ankle], [0.145, 'butt'],
        dark ? ink.far : ink.hose);
      this.shape(on, ink.shoe, () => {
        on.ellipse(foot[0] + side * 0.04, foot[1] - 0.052 + Math.max(0, front) * 0.012, 0.086 + 0.045 * Math.abs(side), 0.055, 0, 0, 7);
      });
    }
    on.translate(0, -bob);
    const arm = ({ left, out }: typeof sides[number], far: boolean) => {
      const go = -this.foot(gone, front, left).ahead * pace * 0.55, at = [out[0] * 0.2, -0.93] as const;
      const hand = [out[0] * 0.24 + go * side, -0.56 + go * front * 0.5 - Math.abs(go) * 0.2] as const;
      this.limb(on, [at, [(at[0] + hand[0]) / 2 - side * 0.05 * pace, (at[1] + hand[1]) / 2 + 0.02], hand], [0.12, 'round'], far ? ink.dim : ink.shade);
      this.shape(on, ink.skin, () => { on.arc(...hand, 0.05, 0, 7); });
    };
    arm(sides[0]!, true);
    if (front < -0.35) { arm(sides[1]!, false); }
    this.body(on);
    if (front >= -0.35) { arm(sides[1]!, false); }
    this.head(on, side, front);
    on.restore();
  }
  private static body(on: CanvasRenderingContext2D): void {
    const { ink } = this;
    this.shape(on, ink.cloth, () => {
      on.moveTo(-0.17, -1.0); on.quadraticCurveTo(0, -1.07, 0.17, -1.0); on.lineTo(0.25, -0.38);
      on.quadraticCurveTo(0, -0.29, -0.25, -0.38); on.closePath();
    }, true);
    this.shape(on, ink.shade, () => {
      on.moveTo(0.06, -1.03); on.lineTo(0.17, -1.0); on.lineTo(0.25, -0.38); on.lineTo(0.1, -0.34); on.closePath();
    });
    this.shape(on, ink.belt, () => { on.rect(-0.215, -0.66, 0.43, 0.055); });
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
  // A limb by its three joints, bent softly at the middle one.
  private static limb(on: CanvasRenderingContext2D, [from, bend, to]: readonly (readonly [number, number])[], [thick, cap]: readonly [number, CanvasLineCap],
    ink: string): void {
    on.beginPath();
    on.moveTo(...from!);
    on.quadraticCurveTo(...bend!, ...to!);
    Object.assign(on, { strokeStyle: ink, lineWidth: thick, lineCap: cap });
    on.stroke();
  }
}
