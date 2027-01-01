import type { ArenaPainter, Picture, Tile } from './arena-painter';
import { ArenaTiles } from './arena-tiles';
import type { Arena, Below } from './arena-types';

// The floor at the foot of an arena's stair, seen past the edge of its own (DR-703): one still picture, laid after the
// tiles and where they are bare already; and of that only the rooms that whoever is here has stood in, and the one at
// the stair's foot.
export class ArenaBelow {
  // How far about a room it is seen, in squares, for its walls; and in how many steps that fades.
  private static readonly about = 1.9;
  private static readonly steps = 5;
  private whole?: Picture | HTMLImageElement;
  private shown?: { picture: Picture; rooms: number };
  private making = false;
  private over = false;
  private readonly below?: Below;
  constructor(private readonly arena: Arena, private readonly been: ReadonlySet<string>,
    private readonly how: { painter: ArenaPainter; wake(): void }) {
    // Told in an older way than this page knows, as where its pictures are older than it is, it is as good as lost.
    if (arena.below?.box) { this.below = arena.below; }
  }
  // An arena that has lost its picture of it is shown without.
  async ready(): Promise<void> {
    const { below, arena: { kind }, how: { painter } } = this;
    this.whole = below && await ArenaTiles.unpacked(`made/${kind}${below.path}`, painter).catch(() => undefined);
    if (this.over) { this.drop(); } else { await this.drawn(); }
  }
  drop(): void {
    this.over = true;
    if (this.whole && 'close' in this.whole) { this.whole.close(); }
    this.gone();
    this.whole = undefined;
  }
  private gone(): void {
    const { shown } = this;
    if (!shown) { return; }
    if ('close' in shown.picture) { shown.picture.close(); } else { shown.picture.width = 0; }
    this.how.painter.dropped?.(this.key(shown.rooms));
    this.shown = undefined;
  }
  private key(rooms: number): string { return `${this.arena.kind}/below/${rooms}`; }
  private get known(): Below['rooms'] {
    const { below, been } = this;
    return (below?.rooms ?? []).filter(({ name }) => name === below?.foot || been.has(name));
  }
  // What is known of it drawn again, and the picture there was let go.
  private async drawn(): Promise<void> {
    const { below, whole, known, how: { painter } } = this;
    if (!below || !whole || this.making) { return; }
    this.making = true;
    const on = ArenaBelow.masked(whole, below, known);
    const picture = painter.bitmaps ? await createImageBitmap(on, { premultiplyAlpha: 'premultiply' }) : on;
    this.making = false;
    this.gone();
    this.shown = { picture, rooms: known.length };
    if (this.over) { this.drop(); }
  }
  private static masked(whole: Picture | HTMLImageElement, { box: [left, top, across] }: Below,
    rooms: Below['rooms']): HTMLCanvasElement {
    const { width, height } = whole, by = width / across, { about, steps } = this;
    const canvas = Object.assign(document.createElement('canvas'), { width, height }), on = canvas.getContext('2d')!;
    on.setTransform(by, 0, 0, by, -left * by, -top * by);
    on.lineJoin = 'round';
    for (const { line } of rooms) {
      const shape = new Path2D();
      for (const [x, y] of line) { shape.lineTo(x, y); }
      shape.closePath();
      on.globalAlpha = 1;
      on.fill(shape);
      on.globalAlpha = 0.5;
      for (let i = 1; i <= steps; i++) { on.lineWidth = 2 * about * i / steps; on.stroke(shape); }
    }
    on.resetTransform();
    Object.assign(on, { globalAlpha: 1, globalCompositeOperation: 'source-in' });
    on.drawImage(whole, 0, 0);
    return canvas;
  }
  laid(): Tile[] {
    const { shown, below } = this;
    if (!shown || !below) { return []; }
    if (shown.rooms !== this.known.length) { void this.drawn().then(this.how.wake); }
    return [{ key: this.key(shown.rooms), picture: shown.picture, at: below.box, part: 1 }];
  }
}
