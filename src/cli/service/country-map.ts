import type { RegionChart } from '../../presentation/screen-types';
import { HexLand, type Mark, type Pt } from '../../../web/reader/hex-land';
import { CountryLand } from './country-land';
import { CountryNames, type Signed } from './country-names';

// A note's number, by the place it is of.
export interface Numbered { placeId: string; number: number }

// The country as the company knows it, drawn for a page handed over (OR-14007) from the rows the page's own map is
// drawn from (Screen.region), and with that map's own lie, signs and colours: the server has no canvas, so it is a
// drawing in lines and shapes.
export class CountryMap {
  // The screens it is named for: a desk's width and a phone's; no hex of a small country is drawn larger than this.
  private static readonly desk = 1240;
  private static readonly most = 1.9;
  private static readonly phone = 576;
  // Each place of it that is known of, by the whole of its name.
  static places(region: RegionChart): { id: string; name: string }[] {
    const called = new Map(region.land!.marks.map(m => [m.id, m.name]));
    return HexLand.draw(region).marks.filter(m => m.state !== 'unknown').map(({ id, name }) => ({ id, name: called.get(id) ?? name }));
  }
  static svg(region: RegionChart, notes: readonly Numbered[]): string {
    const drawn = HexLand.draw(region), signed = this.signed(region, drawn.marks, notes);
    const box = this.box([...drawn.tiles, ...drawn.edge, ...signed, ...drawn.here ? [drawn.here] : []]);
    const desk = Math.min(this.most, this.desk / box[2]);
    const phone = Math.max(390, Math.min(this.phone, box[2] * .72)) / box[2];
    const land = new CountryLand(region, drawn, signed.filter(s => !s.town)).svg();
    return `<svg class="country" viewBox="${box.map(n => n.toFixed(1)).join(' ')}" style="--desk:${Math.round(desk * box[2])}px;--phone:${
      Math.round(phone * box[2])}px" role="img" aria-label="The country you know">${CountryLand.kit}${land}${
      [new CountryNames(box, desk, false), new CountryNames(box, phone, true)].map(n => n.layer(signed, drawn.zones, drawn.here)).join('')}</svg>`;
  }
  // Whether the company stands in the right half of the drawing, which a narrow page then opens on.
  static right(region: RegionChart): boolean {
    const drawn = HexLand.draw(region), box = this.box([...drawn.tiles, ...drawn.edge, ...drawn.marks]);
    return !!drawn.here && drawn.here.x > box[0] + box[2] / 2;
  }
  // Each place where its sign stands: in the middle of its hex, or, of several on one, or on a town's, about it. A road
  // only told of is the road, drawn where the land under it is known, and has no sign unless a note is written of it;
  // one walked has its milestone.
  private static signed(region: RegionChart, marks: readonly Mark[], notes: readonly Numbered[]): Signed[] {
    const land = region.land!, roads = new Set(land.marks.filter(m => land.roads[m.id] && !m.sign).map(m => m.id));
    const gates = new Set(land.marks.filter(m => m.sign === 'gate').map(m => m.id));
    const rank = ['visited', 'seen', 'heard', 'unknown'], on = new Map<string, number>();
    const order = [...marks].sort((a, b) => Number(b.town) - Number(a.town)
      || rank.indexOf(a.state) - rank.indexOf(b.state));
    return order.flatMap((m): Signed[] => {
      const of = notes.filter(n => n.placeId === m.id).map(n => n.number), cell = `${m.x} ${m.y}`, n = on.get(cell) ?? 0;
      if (!of.length && (n > 5 || roads.has(m.id) && m.state === 'heard')) { return []; }
      on.set(cell, n + 1);
      const turn = Math.PI / 180 * (n * 72 + 18), far = n ? 19 : 0;
      return [{ id: m.id, name: m.name, sign: roads.has(m.id) ? 'stone' : m.sign === 'gate' ? 'way' : m.sign,
        town: m.town, state: m.state, notes: of, gate: gates.has(m.id),
        x: m.x + Math.cos(turn) * far, y: m.y + Math.sin(turn) * far }];
    });
  }
  private static box(points: readonly Pt[]): [number, number, number, number] {
    const pad = HexLand.R * 1.5, [x0, x1, y0, y1] = points.reduce(([a, b, c, d], p) =>
      [Math.min(a!, p.x), Math.max(b!, p.x), Math.min(c!, p.y), Math.max(d!, p.y)],
    [Infinity, -Infinity, Infinity, -Infinity]) as [number, number, number, number];
    const w = Math.max(x1 - x0 + pad * 2, HexLand.W * 8), h = Math.max(y1 - y0 + pad * 2, HexLand.R * 9);
    return [(x0 + x1 - w) / 2, (y0 + y1 - h) / 2, w, h];
  }
}
