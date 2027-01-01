import type { Seeing } from './arena-eye';
import type { ArenaPainter, Picture, Tile as Laid } from './arena-painter';
import type { Arena } from './arena-types';

interface Tile { unit: number; x: number; y: number; at: string; far: number }
// bytes: reckoned once, since to ask a picture for its size is dear when a hundred are asked on every frame.
interface Held { picture: Picture; bytes: number; since: number; used: number }

// ceiling: how many bytes of picture may be held, the smallest size and what is in view apart. painter: whoever draws
// them. room: whether a picture may be handed to them in this frame, asked by every layer, and answered yes to one of
// them. wait: until the page has had its turn, as the smallest size is made ready. path, tiles: of a layer of the
// picture, where it is kept, and the tiles there are of it.
interface Tiled {
  ceiling: number; painter: ArenaPainter; wake(): void; room(): boolean; wait(): Promise<unknown>;
  path?: string; tiles?: readonly string[];
}

// An arena's picture, kept in tiles at a few sizes and told of as a lens sees them. The smallest size is held whole, so
// that no part of the floor is ever blank; the size wanted is laid over it, tile by tile as they come, those nearest
// the middle of the view first. Each comes in softly over the ones before it, which are taken away only when it has.
export class ArenaTiles {
  // How long a tile takes to come in, in milliseconds; how many are on their way at a time, one more being asked for in
  // a frame; and how many are handed over together before there is anything to see. A picture costs the page half a
  // millisecond or more as it is handed to whoever draws it, and ten that came into view together 15 (31 December).
  static readonly slow = 140;
  private static readonly asked = 6;
  private static readonly together = 2;
  private readonly held = new Map<string, Held>();
  private readonly coming = new Set<string>();
  private readonly failed = new Map<string, number>();
  private readonly come: { at: string; image: HTMLImageElement | ImageBitmap }[] = [];
  // Canvases let go, drawn on again for the next to come. Each tile is held on one: held as pictures of their own, they
  // stopped the page for a tenth or a fifth of a second every few seconds as it was dragged (31 December).
  private readonly spares: HTMLCanvasElement[] = [];
  private over = false;
  // The tiles in view, and those likely to be next.
  private wanted: Tile[] = [];
  private ahead: Tile[] = [];
  // When it was last drawn.
  private now = 0;
  private readonly path: string;
  // The tiles there are, where not all of them are written.
  private readonly only?: ReadonlySet<string>;
  constructor(private readonly arena: Arena, private readonly how: Tiled) {
    this.path = `${arena.kind}${how.path ?? ''}`;
    const tiles = how.tiles ?? arena.picture.tiles;
    this.only = tiles && new Set(tiles);
  }
  // The smallest size, all of it.
  async ready(): Promise<void> {
    const [least] = this.arena.picture.units, [left, top, wide, tall] = this.arena.box;
    const all = this.within(least!, [left, top, left + wide, top + tall]), { together, asked } = ArenaTiles;
    const coming: Promise<unknown>[] = [];
    for (let i = 0; i < all.length; i += asked) {
      coming.push(Promise.all(all.slice(i, i + asked).map(async t => this.fetched(t))));
      await this.how.wait();
    }
    await Promise.all(coming);
    while (this.come.length && !this.over) {
      for (let i = 0; i < together; i++) { this.took(performance.now()); }
      await this.how.wait();
    }
  }
  // The smallest size of an arena that may be come to next, asked for so that it is there when it is wanted.
  static warm({ kind, box: [, , wide, tall], picture: { units: [least], tile, tiles } }: Arena): void {
    for (let y = 0; y < tall * least! / tile; y++) {
      for (let x = 0; x < wide * least! / tile; x++) {
        const at = `${least}/${x}-${y}`;
        if (!tiles || tiles.includes(at)) { new Image().src = `made/${kind}/${at}.webp`; }
      }
    }
  }
  // How many bytes of picture are held.
  get bytes(): number { return [...this.held.values()].reduce((n, { bytes }) => n + bytes, 0); }
  private static bytes({ width, height }: Picture): number { return width * height * 4; }
  drop(): void {
    this.over = true;
    // A canvas's memory goes with its size, and not before.
    for (const [at, { picture }] of this.held) { this.gone(at, picture); }
    for (const spare of this.spares) { spare.width = 0; }
    this.held.clear();
  }
  private gone(at: string, picture: Picture): void {
    if (picture instanceof HTMLCanvasElement) { this.spares.push(picture); } else { picture.close(); }
    this.how.painter.dropped?.(`${this.path}/${at}`);
  }
  // The size drawn for so many points of the screen to a square: the first with as many, or the greatest there is.
  private unit(points: number): number {
    const { units } = this.arena.picture;
    return units.find(u => u >= points * 0.99) ?? units.at(-1)!;
  }
  // The tiles of a size that so much of the floor is on, those about its middle first. The same ones are asked for in
  // every frame until the view has gone on by a tile, and are kept till then.
  private within(unit: number, [l, t, r, b]: readonly [number, number, number, number]): readonly Tile[] {
    const { box: [left, top, wide, tall], picture: { tile } } = this.arena, across = tile / unit, out: Tile[] = [];
    const lastly = Math.min(Math.ceil(tall / across) - 1, Math.floor((b - top) / across));
    const last = Math.min(Math.ceil(wide / across) - 1, Math.floor((r - left) / across));
    const first = Math.max(0, Math.floor((l - left) / across)), highest = Math.max(0, Math.floor((t - top) / across));
    const key = `${unit}/${first}-${highest}-${last}-${lastly}`, had = this.parts.get(key);
    if (had) { return had; }
    const [mx, my] = [((l + r) / 2 - left) / across - 0.5, ((t + b) / 2 - top) / across - 0.5];
    for (let y = highest; y <= lastly; y++) {
      for (let x = first; x <= last; x++) {
        const at = `${unit}/${x}-${y}`;
        if (!this.only || this.only.has(at)) { out.push({ unit, x, y, at, far: Math.hypot(x - mx, y - my) }); }
      }
    }
    if (this.parts.size > ArenaTiles.parts) { this.parts.clear(); }
    this.parts.set(key, out.sort((a, b) => a.far - b.far));
    return out;
  }
  private static readonly parts = 32;
  private readonly parts = new Map<string, readonly Tile[]>();
  private async fetched({ at }: Tile): Promise<void> {
    this.coming.add(at);
    try {
      const image = await ArenaTiles.unpacked(`made/${this.path}/${at}.webp`, this.how.painter);
      if (!this.over) { this.come.push({ at, image }); }
    } catch {
      // One that does not come leaves the size below it in view, and is asked for twice more.
      this.failed.set(at, (this.failed.get(at) ?? 0) + 1);
    }
    this.coming.delete(at);
    if (!this.over) { this.ask(); this.how.wake(); }
  }
  // A bitmap is made of the file itself, out of the page's way: made of an image, it is the page that copies it.
  static async unpacked(from: string, { bitmaps }: Pick<ArenaPainter, 'bitmaps'>):
  Promise<HTMLImageElement | ImageBitmap> {
    // A page opened from the disk may not fetch.
    if (bitmaps && location.protocol !== 'file:') {
      const file = await fetch(from);
      if (!file.ok) { throw new Error(`There is no ${from}.`); }
      return createImageBitmap(await file.blob(), { premultiplyAlpha: 'premultiply' });
    }
    const image = new Image();
    image.src = from;
    await image.decode();
    return image;
  }
  // One that has come, the nearest the middle of the view, is handed over before it is drawn.
  private took(now: number): void {
    const { tile, over } = this.arena.picture, { come } = this;
    const near = [...this.wanted, ...this.ahead].find(t => come.some(c => c.at === t.at));
    const [next] = come.splice(near ? come.findIndex(c => c.at === near.at) : 0, 1);
    if (!next) { return; }
    const { at, image } = next, picture = image instanceof ImageBitmap ? image : this.drawn(image, tile + 2 * over);
    this.held.set(at, { picture, bytes: ArenaTiles.bytes(picture), since: now, used: now });
    this.how.painter.takes?.(`${this.path}/${at}`, picture);
  }
  private drawn(image: HTMLImageElement, long: number): HTMLCanvasElement {
    const spare = this.spares.pop() ?? Object.assign(document.createElement('canvas'), { width: long, height: long });
    const on = spare.getContext('2d')!;
    // What was on it is taken off first, as a tile of what hangs over the floor is clear in part.
    on.clearRect(0, 0, long, long);
    on.drawImage(image, 0, 0);
    return spare;
  }
  // What is in view is always asked for; what may be next, only while there is room for it.
  private ask(): void {
    const { tile, over } = this.arena.picture, one = (tile + 2 * over) ** 2 * 4;
    for (const [i, t] of [...this.wanted, ...this.ahead].entries()) {
      const coming = this.coming.size + this.come.length;
      if (this.coming.size >= ArenaTiles.asked) { return; }
      if (i >= this.wanted.length && this.bytes + (coming + 1) * one > this.how.ceiling) { return; }
      if (this.held.has(t.at) || this.coming.has(t.at) || (this.failed.get(t.at) ?? 0) > 2) { continue; }
      if (!this.come.some(c => c.at === t.at)) { void this.fetched(t); return; }
    }
  }
  // Those longest out of use let go, but never of the smallest size.
  private spare(now: number): void {
    let past = this.bytes - this.how.ceiling;
    if (past <= 0) { return; }
    const least = `${this.arena.picture.units[0]}/`;
    const idle = [...this.held].filter(([at, h]) => h.used < now && !at.startsWith(least));
    for (const [at, { picture, bytes }] of idle.sort(([, a], [, b]) => a.used - b.used)) {
      if (past <= 0) { return; }
      past -= bytes; this.gone(at, picture); this.held.delete(at);
    }
  }
  // The tiles to draw as the lens sees the picture, in their order, points being the screen's to one of the page's; and
  // whether more of it is on its way in.
  laid(lens: Seeing, [w, h]: readonly [number, number], points: number): { tiles: Laid[]; more: boolean } {
    const now = performance.now(), [l, t] = lens.square([0, 0]), [r, b] = lens.square([w, h]);
    const seen = [l, t, r, b] as const;
    const { units } = this.arena.picture, unit = this.unit(lens.scale * points), going = this.unit(lens.going * points);
    this.now = now;
    if (this.come.length && this.how.room()) { this.took(now); }
    // What is in view as it is drawn now, and what will be where the view is going.
    const next = lens.ahead, below = units[Math.max(0, units.indexOf(going) - 1)]!;
    this.wanted = [...going === unit ? [] : this.within(going, next), ...this.within(unit, seen)];
    this.ahead = [...this.about(going, next, 0.5), ...this.about(below, next, 1)];
    this.ask();
    // From the size wanted down, whatever the size above it does not yet cover; and laid the smallest first.
    const laid: Tile[] = [], covered = new Set<string>();
    for (const u of units.filter(n => n <= unit).reverse()) {
      const tiles = this.within(u, seen);
      for (const one of tiles) { if (!covered.has(one.at)) { laid.push(one); } }
      for (const at of this.under(tiles, covered, now)) { covered.add(at); }
    }
    const tiles = laid.reverse().flatMap(one => this.told(one));
    this.spare(now);
    return { tiles, more: this.come.length > 0 || laid.some(one => this.held.has(one.at) && !this.full(one, now)) };
  }
  // The tiles of a size that lie so many tiles past the view: those next to be seen by going about it, or further off.
  private about(unit: number, [l, t, r, b]: readonly [number, number, number, number], tiles: number): readonly Tile[] {
    const more = this.arena.picture.tile / unit * tiles;
    return this.within(unit, [l - more, t - more, r + more, b + more]);
  }
  // The tiles of the size below that nothing is seen of, each of the four upon it that are in view being in or covered.
  private under(tiles: readonly Tile[], covered: ReadonlySet<string>, now: number): string[] {
    const over = new Map<string, boolean>();
    for (const t of tiles) {
      const at = `${t.unit / 2}/${t.x >> 1}-${t.y >> 1}`;
      over.set(at, over.get(at) !== false && (covered.has(t.at) || this.full(t, now)));
    }
    return [...over].filter(([, all]) => all).map(([at]) => at);
  }
  private full({ at }: Tile, now: number): boolean {
    const held = this.held.get(at);
    return !!held && now - held.since >= ArenaTiles.slow;
  }
  private told({ at, unit, x, y }: Tile): Laid[] {
    const held = this.held.get(at), { box: [left, top], picture: { tile, over, units } } = this.arena;
    if (!held) { return []; }
    const long = (tile + 2 * over) / unit;
    held.used = this.now;
    return [{ key: `${this.path}/${at}`, picture: held.picture, at: [left + (x * tile - over) / unit,
      top + (y * tile - over) / unit, long, long], part: unit === units[0] ? 1
      : Math.min(1, (this.now - held.since) / ArenaTiles.slow) }];
  }
}
