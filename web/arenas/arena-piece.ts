import type { ArenaLens } from './arena-lens';
import type { ArenaPainter, Picture, Tile } from './arena-painter';
import { ArenaTiles } from './arena-tiles';
import type { Arena, Single } from './arena-types';

interface Held { picture: Picture; since: number }

// What hangs over the floor and is one picture, as an arch is, at the size it is seen at: the smallest is always held,
// so that it is never missing, and a larger is asked for as it comes into view and let go as it leaves it.
export class ArenaPiece {
  private readonly held = new Map<number, Held>();
  private coming?: number;
  private readonly failed = new Set<number>();
  private come?: { unit: number; image: HTMLImageElement | ImageBitmap };
  private over = false;
  constructor(private readonly arena: Arena, private readonly piece: Single,
    private readonly how: { painter: ArenaPainter; wake(): void; room(): boolean }) {}
  get bytes(): number { return [...this.held.values()].reduce((n, { picture: p }) => n + p.width * p.height * 4, 0); }
  private key(unit: number): string { return `${this.arena.kind}${this.piece.path}/${unit}`; }
  async ready(): Promise<void> { await this.fetched(this.piece.units[0]!); this.took(performance.now()); }
  drop(): void { this.over = true; for (const unit of [...this.held.keys()]) { this.gone(unit); } }
  private gone(unit: number): void {
    const { picture } = this.held.get(unit)!;
    if ('close' in picture) { picture.close(); } else { picture.width = 0; }
    this.held.delete(unit); this.how.painter.dropped?.(this.key(unit));
  }
  // One that does not come is not asked for again: the size below it stays in view.
  private async fetched(unit: number): Promise<void> {
    this.coming = unit;
    const image = await ArenaTiles.unpacked(`made/${this.key(unit)}.webp`, this.how.painter).catch(() => undefined);
    if (this.over) { return; }
    if (image) { this.come = { unit, image }; } else { this.failed.add(unit); this.coming = undefined; }
    this.how.wake();
  }
  private took(now: number): void {
    if (!this.come) { return; }
    const { unit, image } = this.come, picture = image instanceof ImageBitmap ? image : ArenaPiece.drawn(image);
    this.come = undefined; this.coming = undefined;
    this.held.set(unit, { picture, since: now }); this.how.painter.takes?.(this.key(unit), picture);
  }
  private static drawn(image: HTMLImageElement): HTMLCanvasElement {
    const on = Object.assign(document.createElement('canvas'), { width: image.naturalWidth, height: image.naturalHeight });
    on.getContext('2d')!.drawImage(image, 0, 0);
    return on;
  }
  // It as it is seen, and whether more of it is on its way in.
  laid(lens: ArenaLens, [w, h]: readonly [number, number], points: number): { tiles: Tile[]; more: boolean } {
    const now = performance.now(), { piece: { box, units: all }, held } = this, [x, y, wide, tall] = box;
    const units = all.filter(u => !this.failed.has(u));
    const [l, t] = lens.square([0, 0]), [r, b] = lens.square([w, h]);
    if (this.come && this.how.room()) { this.took(now); }
    if (x > r || y > b || x + wide < l || y + tall < t) {
      for (const unit of [...held.keys()].filter(u => u !== units[0])) { this.gone(unit); }
      return { tiles: [], more: false };
    }
    const want = units.find(u => u >= lens.scale * points * 0.99) ?? units.at(-1)!;
    if (!held.has(want) && this.coming === undefined) { void this.fetched(want); }
    const come = units.filter(u => u <= want && held.has(u)).map(unit => ({ key: this.key(unit), at: box,
      picture: held.get(unit)!.picture, part: unit === units[0] ? 1
        : Math.min(1, (now - held.get(unit)!.since) / ArenaTiles.slow) }));
    // A larger one that is all in hides what is under it, and would be seen twice where it is thin.
    const tiles = come.slice(Math.max(0, come.findLastIndex(one => one.part === 1)));
    return { tiles, more: !!this.come || tiles.length > 1 };
  }
}
