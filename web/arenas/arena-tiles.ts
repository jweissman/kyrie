import type { Arena } from './arena-types';
import type { ArenaLens } from './arena-lens';

interface Tile { unit: number; x: number; y: number; at: string; far: number }
interface Held { picture: HTMLCanvasElement; since: number; used: number }

// An arena's picture, kept in tiles at a few sizes and drawn through a lens. The smallest size is held whole, so that
// no part of the floor is ever blank; the size wanted is laid over it, tile by tile as they come, those nearest the
// middle of the view first. Each comes in softly over the ones before it, which are taken away only when it has.
export class ArenaTiles {
  // How long a tile takes to come in, in milliseconds; how many are asked for at a time, and handed to the page's
  // painter in one frame, which is when a picture costs it.
  static readonly slow = 140;
  private static readonly asked = 6;
  private static readonly taken = 1;
  private readonly held = new Map<string, Held>();
  private readonly coming = new Set<string>();
  private readonly failed = new Map<string, number>();
  private readonly come: { at: string; image: HTMLImageElement }[] = [];
  // Canvases let go, drawn on again for the next to come. Each tile is held on one: held as pictures of their own, they
  // stopped the page for a tenth or a fifth of a second every few seconds as it was dragged (31 December).
  private readonly spares: HTMLCanvasElement[] = [];
  private over = false;
  // The tiles in view, and those likely to be next.
  private wanted: Tile[] = [];
  private ahead: Tile[] = [];
  // Those last drawn, the smallest size first; and when.
  private laid: Tile[] = [];
  private now = 0;
  // ceiling: how many bytes of picture may be held, the smallest size and what is in view apart.
  constructor(private readonly arena: Arena, private readonly ceiling: number, private readonly wake: () => void) {}
  // The smallest size, all of it.
  async ready(): Promise<void> {
    const [least] = this.arena.picture.units, [left, top, wide, tall] = this.arena.box;
    await Promise.all(this.within(least!, [left, top, left + wide, top + tall]).map(async t => this.fetched(t)));
    this.took(performance.now(), Infinity);
  }
  // How many bytes of picture are held.
  get bytes(): number { return [...this.held.values()].reduce((n, { picture }) => n + ArenaTiles.bytes(picture), 0); }
  private static bytes({ width, height }: HTMLCanvasElement): number { return width * height * 4; }
  drop(): void {
    this.over = true;
    // A canvas's memory goes with its size, and not before.
    for (const picture of [...[...this.held.values()].map(h => h.picture), ...this.spares]) { picture.width = 0; }
    this.held.clear();
  }
  // The size drawn for so many points of the screen to a square: the first with as many, or the greatest there is.
  private unit(points: number): number {
    const { units } = this.arena.picture;
    return units.find(u => u >= points * 0.99) ?? units.at(-1)!;
  }
  // The tiles of a size that so much of the floor is on, those about its middle first.
  private within(unit: number, [l, t, r, b]: readonly [number, number, number, number]): Tile[] {
    const { box: [left, top, wide, tall], picture: { tile } } = this.arena, across = tile / unit, out: Tile[] = [];
    const lastly = Math.min(Math.ceil(tall / across) - 1, Math.floor((b - top) / across));
    const last = Math.min(Math.ceil(wide / across) - 1, Math.floor((r - left) / across));
    const [mx, my] = [((l + r) / 2 - left) / across - 0.5, ((t + b) / 2 - top) / across - 0.5];
    for (let y = Math.max(0, Math.floor((t - top) / across)); y <= lastly; y++) {
      for (let x = Math.max(0, Math.floor((l - left) / across)); x <= last; x++) {
        out.push({ unit, x, y, at: `${unit}/${x}-${y}`, far: Math.hypot(x - mx, y - my) });
      }
    }
    return out.sort((a, b) => a.far - b.far);
  }
  private async fetched({ at }: Tile): Promise<void> {
    this.coming.add(at);
    try {
      const image = new Image();
      image.src = `made/${this.arena.kind}/${at}.webp`;
      await image.decode();
      if (!this.over) { this.come.push({ at, image }); }
    } catch {
      // One that does not come leaves the size below it in view, and is asked for twice more.
      this.failed.set(at, (this.failed.get(at) ?? 0) + 1);
    }
    this.coming.delete(at);
    if (!this.over) { this.ask(); this.wake(); }
  }
  private took(now: number, most = ArenaTiles.taken): void {
    const { tile, over } = this.arena.picture, long = tile + 2 * over;
    for (const { at, image } of this.come.splice(0, most)) {
      const picture = this.spares.pop() ?? Object.assign(document.createElement('canvas'), { width: long, height: long });
      picture.getContext('2d')!.drawImage(image, 0, 0);
      this.held.set(at, { picture, since: now, used: now });
    }
  }
  // What is in view is always asked for; what may be next, only while there is room for it.
  private ask(): void {
    const { tile, over } = this.arena.picture, one = (tile + 2 * over) ** 2 * 4;
    for (const [i, t] of [...this.wanted, ...this.ahead].entries()) {
      const coming = this.coming.size + this.come.length;
      if (this.coming.size >= ArenaTiles.asked) { return; }
      if (i >= this.wanted.length && this.bytes + (coming + 1) * one > this.ceiling) { return; }
      if (this.held.has(t.at) || this.coming.has(t.at) || (this.failed.get(t.at) ?? 0) > 2) { continue; }
      if (!this.come.some(c => c.at === t.at)) { void this.fetched(t); }
    }
  }
  // Those longest out of use let go, but never of the smallest size.
  private spare(now: number): void {
    let past = this.bytes - this.ceiling;
    if (past <= 0) { return; }
    const least = `${this.arena.picture.units[0]}/`;
    const idle = [...this.held].filter(([at, h]) => h.used < now && !at.startsWith(least));
    for (const [at, { picture }] of idle.sort(([, a], [, b]) => a.used - b.used)) {
      if (past <= 0) { return; }
      past -= ArenaTiles.bytes(picture); this.spares.push(picture); this.held.delete(at);
    }
  }
  // The picture as the lens sees it, points being the screen's to one of the page's. Whether more of it is on its way
  // in.
  draw(on: CanvasRenderingContext2D, lens: ArenaLens, [w, h]: readonly [number, number], points: number): boolean {
    const now = performance.now(), [l, t] = lens.square([0, 0]), [r, b] = lens.square([w, h]);
    const seen = [l, t, r, b] as const;
    const { units } = this.arena.picture, unit = this.unit(lens.scale * points), going = this.unit(lens.going * points);
    this.now = now;
    this.took(now);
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
    this.laid = laid.reverse();
    for (const one of laid) { this.lay(on, lens, one, points); }
    this.spare(now);
    return this.come.length > 0 || laid.some(one => this.held.has(one.at) && !this.full(one, now));
  }
  // The tiles of a size that lie so many tiles past the view: those next to be seen by going about it, or further off.
  private about(unit: number, [l, t, r, b]: readonly [number, number, number, number], tiles: number): Tile[] {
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
  // So much of the floor drawn again as it was last drawn, for whoever has set the canvas to keep only a part of it.
  again(on: CanvasRenderingContext2D, lens: ArenaLens, [l, t, r, b]: readonly [number, number, number, number],
    points: number): void {
    const { box: [left, top], picture: { tile } } = this.arena;
    for (const at of this.laid) {
      const across = tile / at.unit, [x, y] = [left + at.x * across, top + at.y * across];
      if (x < r && y < b && x + across > l && y + across > t) { this.lay(on, lens, at, points); }
    }
  }
  private lay(on: CanvasRenderingContext2D, lens: ArenaLens, { at, unit, x, y }: Tile, points: number): void {
    const held = this.held.get(at), { box: [left, top], picture: { tile, over, units } } = this.arena;
    if (!held) { return; }
    const [sx, sy] = lens.view([left + (x * tile - over) / unit, top + (y * tile - over) / unit]);
    const long = (tile + 2 * over) / unit * lens.scale * points;
    held.used = this.now;
    on.globalAlpha = unit === units[0] ? 1 : Math.min(1, (this.now - held.since) / ArenaTiles.slow);
    on.drawImage(held.picture, sx * points, sy * points, long, long);
    on.globalAlpha = 1;
  }
}
