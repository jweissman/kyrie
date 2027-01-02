import { SolidChance } from './solid-chance';

// The pictures that leaves, grass and flowers are made of, painted here leaf by leaf, eight to a sheet. How light each
// point is, is its red: what lies deep among others is dark. Its green is how near it is to a vein or an edge.
export class LeafSheet {
  static readonly each = 256;
  static readonly names = ['mass', 'ragged', 'spray', 'tuft', 'flowers', 'petal', 'fern', 'leaf'] as const;
  private readonly chance = new SolidChance(5);
  private readonly sheet = new OffscreenCanvas(LeafSheet.each * 4, LeafSheet.each * 2);
  private readonly pen = this.sheet.getContext('2d', { willReadFrequently: true })!;
  painted(): OffscreenCanvas {
    const { pen } = this, { each } = LeafSheet;
    const all = [this.mass.bind(this, 1, 520), this.mass.bind(this, 0.72, 330), this.spray.bind(this),
      this.tuft.bind(this),
      this.flowers.bind(this), this.petal.bind(this), this.fern.bind(this), this.leaf.bind(this, [0, 0, 0], 92, 0.9)];
    for (const [i, draw] of all.entries()) {
      pen.save(); pen.translate((i % 4 + 0.5) * each, (Math.floor(i / 4) + 0.5) * each);
      draw();
      pen.restore();
    }
    return this.sheet;
  }
  private ink(light: number, vein = 0): string { return `rgb(${Math.round(light * 255)} ${Math.round(vein * 255)} 0)`; }
  // One leaf, by where it is fixed and which way it goes: pointed, with its middle a little lighter.
  private leaf([x, y, turn]: readonly [number, number, number], long: number, light: number): void {
    const { pen } = this, wide = long * 0.32;
    pen.save(); pen.translate(x, y); pen.rotate(turn);
    pen.beginPath(); pen.moveTo(0, long * 0.5);
    pen.bezierCurveTo(-wide, long * 0.25, -wide * 0.9, -long * 0.2, 0, -long * 0.5);
    pen.bezierCurveTo(wide * 0.9, -long * 0.2, wide, long * 0.25, 0, long * 0.5);
    pen.fillStyle = this.ink(light); pen.fill();
    pen.beginPath(); pen.moveTo(0, long * 0.5); pen.lineTo(0, -long * 0.42);
    pen.strokeStyle = this.ink(Math.min(1, light * 1.18), 1); pen.lineWidth = Math.max(0.8, long * 0.045); pen.stroke();
    pen.restore();
  }
  // Very many, the dark ones first and the light ones over them, and lightest where the sky is.
  private mass(round: number, many: number): void {
    const { chance: r } = this;
    for (let i = 0; i < many; i++) {
      const deep = i / many, turn = r.next() * 2 * Math.PI, out = Math.sqrt(r.next()) * 104 * (round + (1 - round)
        * r.next());
      const [x, y] = [Math.cos(turn) * out, Math.sin(turn) * out * 0.84];
      const light = 0.12 + 0.6 * deep + 0.24 * (0.5 - y / 200) + r.of(-0.1, 0.1);
      this.leaf([x, y, turn + Math.PI / 2 + r.of(-0.9, 0.9)], r.of(13, 22), Math.max(0.1, Math.min(1, light)));
    }
  }
  // A twig that hangs, with its leaves on either side.
  private spray(): void {
    const { pen, chance: r } = this;
    pen.beginPath(); pen.moveTo(0, -122); pen.quadraticCurveTo(16, 0, 0, 104);
    pen.strokeStyle = this.ink(0.16); pen.lineWidth = 4; pen.stroke();
    for (let i = 0; i < 17; i++) {
      const s = i % 2 ? 1 : -1, t = i / 17, y = -104 + 204 * t, x = 16 * 2 * t * (1 - t);
      this.leaf([x + s * 25, y + 12, s * -r.of(1.9, 2.4)], r.of(48, 60) * (1 - 0.35 * t), r.of(0.5, 0.95));
    }
    this.leaf([0, 112, Math.PI], 34, 0.9);
  }
  private tuft(): void {
    const { pen, chance: r } = this;
    for (let i = 0; i < 34; i++) {
      const x = r.of(-78, 78), lean = x * 0.3 + r.of(-46, 46), high = r.of(60, 232) * (1 - Math.abs(x) / 150),
        light = 0.3 + 0.6 * i / 34;
      pen.beginPath(); pen.moveTo(x - 3.5, 126);
      pen.quadraticCurveTo(x + lean * 0.2 - 3, 126 - high * 0.6, x + lean, 126 - high);
      pen.quadraticCurveTo(x + lean * 0.2 + 5, 126 - high * 0.55, x + 3.5, 126);
      const ink = pen.createLinearGradient(0, 126, 0, 126 - high);
      ink.addColorStop(0, this.ink(light * 0.35)); ink.addColorStop(1, this.ink(light));
      pen.fillStyle = ink; pen.fill();
    }
  }
  // A few heads on stems among leaves; what is a flower is told by its blue.
  private flowers(): void {
    const { pen, chance: r } = this;
    for (let i = 0; i < 13; i++) { this.leaf([r.of(-66, 66), r.of(40, 104), r.of(-1, 1)], r.of(50, 74),
      r.of(0.3, 0.6)); }
    for (let i = 0; i < 9; i++) {
      const [x, y] = [r.of(-78, 78), r.of(-98, 30)], size = r.of(13, 20);
      pen.beginPath(); pen.moveTo(x, y); pen.lineTo(x * 0.5, 104); pen.strokeStyle = this.ink(0.34); pen.lineWidth = 3;
      pen.stroke();
      for (let k = 0; k < 6; k++) {
        const turn = k / 6 * 2 * Math.PI + i;
        pen.beginPath(); pen.ellipse(x + Math.cos(turn) * size * 0.66, y + Math.sin(turn) * size * 0.56, size * 0.62,
          size * 0.44,
          turn, 0, 7);
        pen.fillStyle = `rgb(${Math.round(255 * r.of(0.72, 1))} 0 255)`; pen.fill();
      }
      pen.beginPath(); pen.arc(x, y, size * 0.3, 0, 7); pen.fillStyle = 'rgb(150 255 255)'; pen.fill();
    }
  }
  private petal(): void {
    const { pen } = this;
    pen.beginPath(); pen.moveTo(0, 74); pen.bezierCurveTo(-82, 30, -70, -70, 0, -58);
    pen.bezierCurveTo(70, -70, 82, 30, 0, 74);
    pen.fillStyle = 'rgb(240 0 255)'; pen.fill();
  }
  private fern(): void {
    for (const [lean, light] of [[-1.05, 0.45], [1.05, 0.5], [-0.55, 0.65], [0.6, 0.7], [0.02, 0.85]] as const) {
      for (let i = 0; i < 15; i++) {
        const t = i / 15, turn = lean * (0.35 + t), far = 212 * t * (1 - 0.14 * Math.abs(lean));
        const [x, y] = [Math.sin(turn) * far, 124 - Math.cos(turn) * far];
        for (const s of [-1, 1]) {
          this.leaf([x + s * 15 * (1 - t) * Math.cos(turn), y + s * 15 * (1 - t) * Math.sin(turn), turn + s * 1.15],
            44 * (1 - t) + 9, light * (0.55 + 0.45 * t));
        }
      }
    }
  }
}
