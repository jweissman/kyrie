import { PlaceGround } from './place-ground';
import type { GreatPattern, Likes, PlaceBook, PlaceGreat } from './place-types';
import type { Courses } from './place-water';

// Where a place began, where its great things are, and how near every cell is to all that a use may like.
export class PlaceSites {
  readonly greats: PlaceGreat[] = [];
  // Which great thing has each cell.
  readonly of = new Map<number, string>();
  heart = 0;
  inside = new Set<number>();
  // Each gate by the cell within it and the one without.
  gates: (readonly [within: number, without: number])[] = [];
  private readonly reach = new Map<string, number[]>();
  constructor(private readonly ground: PlaceGround, private readonly book: PlaceBook, private readonly water: Courses) {
    this.reach.set('water', ground.from([...water.of.keys(), ...water.narrow.keys()]));
    this.reach.set('canal', ground.from(water.narrow.keys()));
    this.reach.set('bank', ground.from(water.of.keys()));
    this.heart = this.crossing();
    // The thing that it is all about is seated first, and the rest about that.
    const all = Object.entries(book.greats), first = all.filter(([id]) => id === book.heart);
    for (const [id, by] of first) { this.seat(id, by); this.heart = this.front(id) ?? this.heart; }
    this.reach.set('heart', ground.from([this.heart]));
    for (const [id, by] of all.filter(([id, { apart }]) => id !== book.heart && apart !== undefined)) { this.seat(id,
      by); }
    this.within();
  }
  dry(n: number): boolean { return n >= 0 && !this.water.of.has(n); }
  free(n: number): boolean { return this.dry(n) && !this.of.has(n); }
  // The cell of the river by which one would cross first: as near the middle of the land as it comes, where the ground
  // on both hands is dry.
  private crossing(): number {
    const { ground, water: { run }, ground: { size: [wide, tall], chance } } = this,
      mid = ground.n([Math.floor(wide / 2), Math.floor(tall / 2)]);
    const good = run.filter((n, i) => this.over(n) !== undefined && i > 2 && i < run.length - 3);
    return (good.length ? good : run).reduce((a, b) =>
      ground.far(b, mid) + 2 * chance.of(`crossing ${b}`) < ground.far(a, mid) + 2 * chance.of(`crossing ${a}`) ? b
        : a);
  }
  // Which way a bridge would go over a cell of water: 0 across the page, 1 down it; neither, where a bank is wet.
  over(n: number): 0 | 1 | undefined {
    const { ground } = this, [east, south, west, north] = ([0, 1, 2, 3] as const).map(s => this.free(ground.next(n,
      s)));
    return east && west ? 0 : north && south ? 1 : undefined;
  }
  private cells([x, y, w, h]: PlaceGreat['cells']): number[] {
    return Array.from({ length: w * h }, (_, i) => this.ground.n([x + i % w, y + Math.floor(i / w)]));
  }
  // The cells before the front of a great thing.
  private before([x, y, w, h]: PlaceGreat['cells'], front: PlaceGreat['front']): number[] {
    const { ground } = this, [i, j] = [Math.floor(w / 2), Math.floor(h / 2)];
    return [[x + w, y + j], [x + i, y + h], [x - 1, y + j], [x + i, y - 1]].map(at => ground.n(at as [number, number]))
      .slice(front, front + 1);
  }
  // The cell of a great thing that is behind its front.
  door(id: string, front: number): number { return this.ground.about(front).find(n => this.of.get(n) === id)!; }
  front(id: string): number | undefined {
    const one = this.greats.find(g => g.id === id);
    return one && this.before(one.cells, one.front)[0];
  }
  // A great thing on the cells that suit it best, all dry and nobody else's, with open ground before its front.
  seat(id: string, by: GreatPattern, may?: (n: number) => boolean): boolean {
    const { ground, ground: { size: [wide, tall], chance } } = this, [w, h] = by.size;
    const can: { at: PlaceGreat['cells']; is: number }[] = [];
    for (let y = 1; y < tall - h; y++) {
      for (let x = 1; x < wide - w; x++) {
        const at = [x, y, w, h] as const, own = this.cells(at), [front] = this.before(at, by.front);
        // Its front is on the same side of the wall as it is itself.
        if (!own.every(n => this.free(n) && !this.water.narrow.has(n) && (!may || may(n))) || !this.free(front!)
          || this.water.narrow.has(front!)
          || (this.inside.size && this.inside.has(front!) !== this.inside.has(own[0]!))) { continue; }
        const mid = ground.n([x + Math.floor(w / 2), y + Math.floor(h / 2)]), off = ground.far(mid, this.heart);
        if (by.apart !== undefined && (off < by.apart || off > by.apart * 2.2)) { continue; }
        const is = this.liked(by.likes, mid) + own.reduce((s, n) => s + ground.rise[n]!,
          0) / own.length * (by.likes.hill ?? 0) * 0.3
          + 0.5 * chance.of(`${id} ${x} ${y}`);
        can.push({ at, is });
      }
    }
    const best = can.sort((a, b) => b.is - a.is).find(({ at }) => !this.cuts(this.cells(at)))?.at;
    if (!best) { return false; }
    this.greats.push({ id, kind: by.kind, name: by.name, by: { pattern: id, from: [] }, cells: best, high: by.high,
      front: by.front,
      ...by.plan !== undefined && { plan: by.plan } });
    for (const n of this.cells(best)) { this.of.set(n, id); }
    this.reach.set(id, ground.from(this.cells(best)));
    return true;
  }
  // Whether something on those cells would shut others up between it and the wall.
  private cuts(own: readonly number[]): boolean {
    const open = new Set([...this.inside].filter(n => this.free(n))), was = this.pieces(open);
    for (const n of own) { open.delete(n); }
    return this.pieces(open) > was;
  }
  private pieces(open: ReadonlySet<number>): number {
    const seen = new Set<number>();
    let many = 0;
    for (const n of open) {
      if (seen.has(n)) { continue; }
      many++; seen.add(n);
      const piece = [n];
      for (const at of piece) {
        for (const m of this.ground.about(at)) { if (open.has(m) && !seen.has(m)) { seen.add(m); piece.push(m); } }
      }
    }
    return many;
  }
  liked(likes: Likes, n: number): number {
    return Object.entries(likes).reduce((sum, [what, by]) => sum + by * this.near(what, n), 0);
  }
  // From 1 at a thing to none far off.
  private near(what: string, n: number): number {
    const { ground, water: { run }, reach } = this;
    if (what === 'hill') { return Math.min(1, ground.rise[n]! / Math.max(1, this.book.hills)); }
    if (what === 'down') {
      const at = run.reduce((a, b) => ground.far(b, n) < ground.far(a, n) ? b : a), mid = run.indexOf(this.heart) < 0
        ? run.length / 2 : run.indexOf(this.heart);
      return Math.max(-1, Math.min(1, (run.indexOf(at) - mid) / 7));
    }
    if (what === 'gate' && !reach.has(what)) { reach.set(what, ground.from(this.gates.map(([n]) => n))); }
    return Math.exp(-(reach.get(what)?.[n] ?? 99) / 2.6);
  }
  // How many steps a cell is from a thing.
  steps(what: string, n: number): number { return this.reach.get(what)?.[n] ?? 99; }
  // What the wall is about: an oval of cells round the heart, a little to one side, with all of each great thing that
  // it would cut; in one piece, and with no hole in it.
  private within(): void {
    const { ground, ground: { chance, many }, book: { wall, greats } } = this,
      long = 0.85 + 0.3 * chance.of('wall long');
    const [x, y] = ground.at(this.heart), [u, v] = [x + 2 * (chance.of('wall x') - 0.5),
      y + 2 * (chance.of('wall y') - 0.5)];
    const inside = new Set(Array.from({ length: many }, (_, n) => n).filter(n => {
      const [i, j] = ground.at(n), turn = Math.atan2(j - v, i - u);
      const by = 1 + 0.1 * Math.sin(2 * turn + 6.3 * chance.of('wall a')) + 0.08 * Math.sin(3 * turn + 6.3 * chance.of('wall b'));
      return Math.hypot((i - u) / (wall.across * long), (j - v) / (wall.down / long)) < by && !this.rim(n);
    }));
    for (const { id, cells, front } of this.greats) {
      const own = [...this.cells(cells), ...this.before(cells, front)], within = greats[id]?.within !== false;
      for (const n of own) { if (within) { inside.add(n); } else { inside.delete(n); } }
      // And so is the way to it, from the heart or from the land's end.
      const to = new Set(within ? [this.heart] : Array.from({ length: many }, (_, n) => n).filter(n => this.rim(n)
        && this.free(n)));
      for (const n of ground.way(own.at(-1)!, to, m => this.of.has(m) ? 99 : this.dry(m) ? 1 : 4)) {
        if (within) { inside.add(n); } else { inside.delete(n); }
      }
    }
    const out = new Set<number>(), open = Array.from({ length: many }, (_, n) => n).filter(n => this.rim(n)
      && !inside.has(n));
    for (const n of open) { out.add(n); for (const m of ground.about(n)) { if (!inside.has(m)
      && !out.has(m)) { out.add(m); open.push(m); } } }
    this.inside = new Set(Array.from({ length: many }, (_, n) => n).filter(n => !out.has(n)));
    this.reach.set('rim', ground.from([...this.inside].filter(n => ground.about(n).some(m => out.has(m)))));
  }
  private rim(n: number): boolean {
    const [x, y] = this.ground.at(n), [wide, tall] = this.ground.size;
    return !x || !y || x === wide - 1 || y === tall - 1;
  }
}
