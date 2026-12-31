import type { Knowing } from '../../presentation/screen-types';
import { BoardGlyphs } from '../../../web/reader/board/board-glyphs';
import { HexLand, type Pt } from '../../../web/reader/hex-land';
import { CountryLand } from './country-land';
import { PlayShares } from './play-shares';

// A place on the map as it is signed and named: what it is, how much of it is known, the numbers of its notes, and
// whether it is a way into another country (gate).
export interface Signed extends Pt {
  id: string; name: string; sign: string; town: boolean; state: Knowing; notes: number[]; gate?: boolean;
}
type Box = [number, number, number, number];
type Set = { lines: string[]; x: number; y: number; anchor: 'start' | 'end' | 'middle'; box: Box };
interface Style { size: number; at: 'town' | 'place' | 'told' | 'wild'; gap: number }

// The signs and names over the country handed over, laid out for one width of screen: each is as large in the hand on
// a phone as on a desk, so the map is named twice, and the page shows the one that fits it. A town is always named; a
// place where its name crosses no other, those best known first. scale: the pixels a unit of the map is shown at.
export class CountryNames {
  // How many of the ways into other countries are named, of those only told of.
  private static readonly ways = { desk: 8, phone: 4 };
  private readonly taken: Box[] = [];
  private readonly r: number;
  constructor(private readonly box: Box, private readonly scale: number, private readonly narrow: boolean) {
    this.r = Math.min(HexLand.R * .42, this.px(narrow ? 8 : 10.5));
  }
  private px(n: number): number { return n / this.scale; }
  layer(places: readonly Signed[], zones: readonly (Pt & { id: string; name: string })[], here?: Pt): string {
    const rank: Knowing[] = ['visited', 'seen', 'heard', 'unknown'];
    const order = [...places].sort((a, b) => Number(b.town) - Number(a.town)
      || Number(!!b.notes.length) - Number(!!a.notes.length) || rank.indexOf(a.state) - rank.indexOf(b.state) || Number(a.sign === 'way') - Number(b.sign === 'way'));
    for (const p of order) { this.take(p, p.town && p.state !== 'heard' ? 20 : this.radius(p) + this.px(1)); }
    const you = here && this.you(here);
    const names = this.names(order, here);
    const signs = order.filter(p => !p.town || p.state === 'heard').reverse().map(p => this.sign(p));
    return `<g class="${this.narrow ? 'narrow' : 'wide'}">${[...zones.flatMap(z => this.wild(z)), ...signs, ...names,
      ...order.map(p => this.numbers(p)), you ?? ''].join('')}</g>`;
  }
  // Every place's name that finds room; but of the ways into other countries only told of, those with a note, and then
  // the few nearest the company, after all the rest: some thirty of them had lain about Marshfen and hidden the land.
  private names(places: readonly Signed[], here?: Pt): string[] {
    const told = places.filter(p => p.gate && p.state === 'heard'), bare = new Set(told.filter(p => !p.notes.length));
    const names = places.filter(p => !bare.has(p)).flatMap(p => this.named(p));
    let left = CountryNames.ways[this.narrow ? 'phone' : 'desk'] - (told.length - bare.size);
    for (const p of [...bare].sort((a, b) => CountryNames.apart(a, here) - CountryNames.apart(b, here))) {
      const name = left > 0 ? this.named(p) : [];
      for (const n of name) { names.push(n); }
      left -= name.length;
    }
    return names;
  }
  private static apart(p: Pt, q?: Pt): number { return q ? Math.hypot(p.x - q.x, p.y - q.y) : 0; }
  private take(p: Pt, r: number): void { this.taken.push([p.x - r, p.y - r, p.x + r, p.y + r]); }
  private radius(p: Signed): number {
    return p.state === 'heard' && !HexLand.kinds.has(p.sign) || p.state === 'unknown' ? this.r * .62 : this.r;
  }
  // A place's sign on its plate, as the board's; one only told of, or not made out, within a ring of dashes.
  private sign(p: Signed): string {
    const r = this.radius(p), k = r * 1.24 / 16, told = p.state === 'heard' || p.state === 'unknown';
    const glyph = told && p.sign === 'place' ? '' : `<g transform="translate(${CountryLand.n(p.x - 8 * k)} ${CountryLand.n(p.y - 8 * k)}) scale(${
      k.toFixed(3)})">${BoardGlyphs.path(p.sign)}</g>`;
    return `<g class="sign ${p.state}"><title>${PlayShares.escape(p.name)}</title><circle cx="${CountryLand.n(p.x)}" cy="${CountryLand.n(p.y)}" r="${CountryLand.n(r)}" stroke-width="${
      CountryLand.n(this.px(1.1))}"${told ? ` stroke-dasharray="${CountryLand.n(this.px(2.2))} ${CountryLand.n(this.px(2))}"` : ''}/>${glyph}</g>`;
  }
  private named(p: Signed): string[] {
    if (p.state === 'unknown') { return []; }
    const told = p.state === 'heard', [town, place] = this.narrow ? [15, 12] : told ? [15, 13] : [21, 14.5];
    const size = this.px(p.town ? town : place);
    const style: Style = { size, at: told ? 'told' : p.town ? 'town' : 'place',
      gap: (p.town && !told ? 21 : this.radius(p)) + this.px(3) };
    const set = this.set(p.name, p, style);
    return set ? [this.text(set, style)] : [];
  }
  // Where a name stands by its place: below a town, beside anything else, on the first side that is free.
  private set(name: string, p: Signed, { size, gap, at }: Style): Set | undefined {
    const wide = size * (at === 'town' ? .56 : .47), whole = [name], broken = CountryNames.broken(name);
    let crowded: Set | undefined;
    for (const lines of name.length > 15 ? [whole, broken] : [whole]) {
      const w = CountryNames.widest(lines) * wide, h = lines.length * size * 1.05, up = size * .8;
      const sides: [Set['anchor'], number, number][] = [['start', gap, up - h / 2], ['end', -gap, up - h / 2],
        ['middle', 0, gap + up], ['middle', 0, up - gap - h]];
      for (const [anchor, dx, dy] of p.town ? [...sides.slice(2), ...sides.slice(0, 2)] : sides) {
        const x = p.x + dx, y = p.y + dy, left = anchor === 'start' ? x : anchor === 'end' ? x - w : x - w / 2;
        const box: Box = [left, y - up, left + w, y - up + h], spot = { lines, x, y, anchor, box };
        if (box[0] < this.box[0] || box[2] > this.box[0] + this.box[2] || box[1] < this.box[1]
          || box[3] > this.box[1] + this.box[3]) { continue; }
        if (this.free(box)) { this.taken.push(box); return spot; }
        crowded ??= spot;
      }
    }
    if (!p.town || !crowded) { return undefined; }
    this.taken.push(crowded.box);
    return crowded;
  }
  private free(box: Box): boolean {
    return this.taken.every(b => box[0] >= b[2] || box[2] <= b[0] || box[1] >= b[3] || box[3] <= b[1]);
  }
  private static widest(lines: readonly string[]): number { return lines.reduce((w, l) => Math.max(w, l.length), 0); }
  private static broken(name: string): string[] {
    const words = name.split(' ');
    const cuts = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(' '), words.slice(i + 1).join(' ')]);
    return cuts.sort((a, b) => this.widest(a) - this.widest(b))[0] ?? [name];
  }
  private text({ lines, x, y, anchor }: Set, { size, at }: Style): string {
    return `<text class="${at}" font-size="${CountryLand.n(size)}" stroke-width="${CountryLand.n(size * .28)}" style="text-anchor:${anchor}">${lines.map((l, i) =>
      `<tspan x="${CountryLand.n(x)}" y="${CountryLand.n(y + i * size * 1.05)}">${PlayShares.escape(l)}</tspan>`).join('')}</text>`;
  }
  // The name of a stretch of wild country, in wide letters across the known of it, where it crosses nothing.
  private wild(z: Pt & { name: string }): string[] {
    const size = this.px(this.narrow ? 11 : 15), w = z.name.length * size * .78;
    for (const dy of [0, 22, -22, 44, -44]) {
      const box: Box = [z.x - w / 2, z.y + dy - size * .8, z.x + w / 2, z.y + dy + size * .3];
      if (box[0] >= this.box[0] && box[2] <= this.box[0] + this.box[2] && this.free(box)) {
        this.taken.push(box);
        return [this.text({ lines: [z.name], x: z.x, y: z.y + dy, anchor: 'middle', box }, { size, at: 'wild', gap: 0 })];
      }
    }
    return [];
  }
  // Where the company is: a gold pin over everything, its foot on their hex.
  private you(p: Pt): string {
    const k = this.px(this.narrow ? 28 : 36) / 16, y = p.y - 4;
    this.taken.push([p.x - 5 * k, y - 15 * k, p.x + 5 * k, y]);
    return `<g class="you" transform="translate(${CountryLand.n(p.x - 8 * k)} ${CountryLand.n(y - 14.6 * k)}) scale(${k.toFixed(3)})"><title>You are here</title>${
      BoardGlyphs.pin.replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g>`;
  }
  // The numbers of a place's notes, over its sign, side by side.
  private numbers(p: Signed): string {
    const r = this.px(this.narrow ? 9 : 11);
    return p.notes.map((n, i) => {
      const x = p.x + (i - (p.notes.length - 1) / 2) * r * 2.3;
      return `<g class="note"><circle cx="${CountryLand.n(x)}" cy="${CountryLand.n(p.y)}" r="${CountryLand.n(r)}" stroke-width="${CountryLand.n(this.px(1.5))}"/><text x="${CountryLand.n(x)}" y="${
        CountryLand.n(p.y + r * .42)}" font-size="${CountryLand.n(r * 1.25)}">${n}</text></g>`;
    }).join('');
  }
}
