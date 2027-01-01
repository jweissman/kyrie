import type { GlCard, Target } from './gl-card';

// A drawing kept on the sheet: where it is, in the sheet's points, and where in it the middle of the feet is.
export interface Slot { x: number; y: number; wide: number; tall: number; feet: readonly [number, number] }
// What is to be drawn the first time: in how much room, where the feet are in that, and by whose hand. trim: no more
// of it is kept than has anything on it, as far to one side of the feet as to the other.
export interface Drawing { wide: number; tall: number; feet: readonly [number, number]; trim?: true;
  draw(on: CanvasRenderingContext2D): void }

// Drawings that are the same whenever they are asked for, each made by hand once and then left on the card, beside what
// is made anew for every frame on the same sheet (FigureSheet). To draw a few kobolds by hand and send the card the
// whole of their sheet took the page twenty milliseconds in every frame.
export class KeptPoses {
  // Where their part of the sheet begins, from its left, and how large that is.
  static readonly room = { left: 1024, wide: 2048, tall: 3072 } as const;
  // How many are drawn in one frame at the most. Somebody who wants one more is seen in their last one until the next.
  private static readonly most = 3;
  private made = 0;
  private readonly last = new Map<string, Slot>();
  private readonly on = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
  private readonly slots = new Map<string, Slot>();
  private sheet?: Target;
  private next = { x: 0, y: 0, row: 0 };
  private size = { now: 0, last: 0 };
  constructor(private readonly card: GlCard) {}
  clear(): void {
    this.slots.clear();
    this.last.clear();
    this.next = { x: 0, y: 0, row: 0 };
  }
  // For a frame. A sheet that is made anew has nothing on it.
  onto(sheet: Target): void {
    this.made = 0;
    if (sheet !== this.sheet) { this.clear(); }
    this.sheet = sheet;
  }
  // How many points to a square they are drawn by: while the view comes nearer they are laid larger as they are, and
  // drawn again once it rests.
  unit(unit: number): number {
    const { size } = this;
    if (!size.now || unit === size.last) { size.now = unit; }
    size.last = unit;
    return size.now;
  }
  // That of somebody, by who they are.
  of(who: string, key: string, drawing: () => Drawing): Slot | undefined {
    const last = this.made >= KeptPoses.most && !this.slots.has(key) ? this.last.get(who) : undefined;
    const slot = last ?? this.slot(key, drawing);
    if (slot) { this.last.set(who, slot); }
    return slot;
  }
  // None where there is no room left.
  slot(key: string, drawing: () => Drawing): Slot | undefined {
    const known = this.slots.get(key);
    if (known) { return known; }
    const what = drawing(), seen = this.drawn(what), [left, top, wide, tall] = what.trim
      ? KeptPoses.trimmed(seen, what.feet[0]) : [0, 0, what.wide, what.tall];
    const at = this.placed(wide + 2, tall + 2);
    if (!at) { return undefined; }
    this.made++;
    this.sent(seen, [left, top, wide, tall], at);
    const slot = { x: at[0], y: at[1], wide, tall, feet: [what.feet[0] - left, what.feet[1] - top] as const };
    this.slots.set(key, slot);
    return slot;
  }
  // So much of what was drawn, which is read but once, goes to its place on the sheet.
  private sent({ data, width }: ImageData, [left, top, wide, tall]: readonly [number, number, number, number],
    [x, y]: readonly [number, number]): void {
    const { card: { gl } } = this;
    gl.bindTexture(gl.TEXTURE_2D, this.sheet!.picture);
    gl.pixelStorei(gl.UNPACK_ROW_LENGTH, width);
    gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, left); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, top);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, wide, tall, gl.RGBA, gl.UNSIGNED_BYTE, data);
    for (const how of [gl.UNPACK_ROW_LENGTH, gl.UNPACK_SKIP_PIXELS, gl.UNPACK_SKIP_ROWS]) { gl.pixelStorei(how, 0); }
  }
  private drawn({ wide, tall, draw }: Drawing): ImageData {
    const { on, on: { canvas } } = this;
    if (canvas.width < wide || canvas.height < tall) {
      [canvas.width, canvas.height] = [Math.max(canvas.width, wide), Math.max(canvas.height, tall)];
    }
    on.clearRect(0, 0, wide, tall);
    draw(on);
    return on.getImageData(0, 0, wide, tall);
  }
  // From each side inwards until there is something, so that hardly any of its points are asked for.
  private static trimmed({ data: { buffer }, width, height }: ImageData, middle: number): [number, number, number,
    number] {
    const all = new Uint32Array(buffer), has = KeptPoses.has.bind(undefined, all);
    let [top, under, left, right] = [0, height, 0, width];
    while (top < height && !has(top * width, width, 1)) { top++; }
    while (under > top && !has((under - 1) * width, width, 1)) { under--; }
    if (under === top) { return [0, 0, 1, 1]; }
    while (!has(top * width + left, under - top, width)) { left++; }
    while (!has(top * width + right - 1, under - top, width)) { right--; }
    const aside = Math.max(middle - left, right - middle), from = Math.max(0, Math.floor(middle - aside));
    return [from, top, Math.min(width, Math.ceil(middle + aside)) - from, under - top];
  }
  // Whether any of so many points, each so far from the last, has anything on it.
  private static has(this: void, all: Uint32Array, at: number, many: number, step: number): boolean {
    for (let i = 0; i < many; i++) { if (all[at + i * step]) { return true; } }
    return false;
  }
  // The next place along a shelf, or on the next one. An empty point goes round each, or its neighbour would be seen.
  private placed(wide: number, tall: number): readonly [number, number] | undefined {
    const { room } = KeptPoses, { next } = this;
    if (next.x + wide > room.wide) { Object.assign(next, { x: 0, y: next.y + next.row, row: 0 }); }
    if (next.y + tall > room.tall || wide > room.wide) { return undefined; }
    const at = [room.left + next.x + 1, next.y + 1] as const;
    next.x += wide; next.row = Math.max(next.row, tall);
    return at;
  }
}
