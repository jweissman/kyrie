import type { Plan } from '../../presentation/screen-types';
import { Typography } from '../../presentation/typography';
import { BoardGlyphs } from '../../../web/reader/board/board-glyphs';
import { HexLand, type Pt } from '../../../web/reader/hex-land';
import { CountryLand } from './country-land';
import type { Numbered } from './country-map';
import { PlayShares } from './play-shares';

type Cell = Plan['cells'][number];

// The plan of the town the company is in, as it knows it, for a page handed over (OR-14007): the rows the page's own
// plan is drawn from (Screen.plan, which holds no place the company has neither been to nor has a way to), each place
// where that sets it, in the look of the country it lies in: a house for what is under a roof, trodden ground for what
// is open, the lanes between them, and trees where nothing they know of stands. One not been to is fainter.
export class TownMap {
  private static readonly w = 136;
  private static readonly h = 108;
  // Whether the company's plan is a town's and has more on it than where they stand.
  static of(plan?: Plan): Plan | undefined {
    return plan?.kind === 'settlement' && plan.cells.length > 1 ? plan : undefined;
  }
  static places(plan: Plan): { id: string; name: string }[] { return plan.cells.map(({ id, name }) => ({ id, name })); }
  static svg(plan: Plan, notes: readonly Numbered[]): string {
    const { w, h } = this, xs = plan.cells.map(c => c.x), ys = plan.cells.map(c => c.y);
    const [x0, y0, x1, y1] = [xs.reduce((a, b) => Math.min(a, b)), ys.reduce((a, b) => Math.min(a, b)),
      xs.reduce((a, b) => Math.max(a, b)), ys.reduce((a, b) => Math.max(a, b))] as const;
    const box = [(x0 - .82) * w, (y0 - .95) * h, (x1 - x0 + 1.64) * w, (y1 - y0 + 2) * h];
    const lanes = plan.lanes.flatMap(l => {
      const [a, b] = [l.from, l.to].map(id => plan.cells.find(c => c.id === id));
      return a && b ? [this.lane(this.at(a), this.at(b))] : [];
    });
    const rows = [...plan.cells].sort((a, b) => a.y - b.y);
    return `<svg class="town" viewBox="${box.map(n => CountryLand.n(n)).join(' ')}" style="--desk:${Math.round(Math.min(1240, box[2]! * 1.45))}px;--phone:${
      Math.round(Math.max(390, box[2]! * .72))}px" role="img" aria-label="The town as you know it">${CountryLand.kit}${this.kit}`
      + `<g filter="url(#soft)">${rows.map(c => this.ground(c)).join('')}</g><g fill="none" stroke-linecap="round" stroke-linejoin="round">`
      + `<path d="${lanes.join('')}" stroke="#2a2116" stroke-opacity=".7" stroke-width="13"/><path d="${lanes.join('')}" stroke="#a08a63" stroke-width="8"/>`
      + `<path d="${lanes.join('')}" stroke="#c2a877" stroke-opacity=".5" stroke-width="3" stroke-dasharray="1 7"/></g>`
      + `${this.grown(plan, [x0, y0, x1, y1])}${rows.map(c => this.stands(c)).join('')}${rows.map(c => this.named(c)).join('')}${
        this.over(plan, notes)}</svg>`;
  }
  private static at(c: Pick<Cell, 'x' | 'y'>): Pt { return { x: c.x * this.w, y: c.y * this.h }; }
  // A lane from one to the other, bending as it leaves the first.
  private static lane(a: Pt, b: Pt): string {
    const across = Math.abs(a.x - b.x) > 1 && Math.abs(a.y - b.y) > 1;
    return `M${CountryLand.n(a.x)} ${CountryLand.n(a.y)}${across ? `Q${CountryLand.n(b.x)} ${CountryLand.n(a.y)} ` : 'L'}${CountryLand.n(b.x)} ${CountryLand.n(b.y)}`;
  }
  private static ground(c: Cell): string {
    const p = this.at(c);
    return `<ellipse cx="${CountryLand.n(p.x)}" cy="${CountryLand.n(p.y + 8)}" rx="${CountryLand.n(this.w * .6)}" ry="${CountryLand.n(this.h * .62)}" fill="${c.been || c.here ? '#4c5733' : '#343d28'}"/>`;
  }
  // Trees and grass about the known places, clear of them, of their names and of the lanes.
  private static grown(plan: Plan, [x0, y0, x1, y1]: readonly [number, number, number, number]): string {
    const lanes = plan.lanes.flatMap(l => {
      const [a, b] = [l.from, l.to].map(id => plan.cells.find(c => c.id === id));
      if (!a || !b) { return []; }
      const p = this.at(a), q = this.at(b), corner = { x: q.x, y: p.y };
      return [0, .1, .2, .3, .4, .5, .6, .7, .8, .9, 1].map(k => ({ x: (1 - k) ** 2 * p.x + 2 * k * (1 - k) * corner.x
        + k * k * q.x, y: (1 - k) ** 2 * p.y + 2 * k * (1 - k) * corner.y + k * k * q.y }));
    });
    const n = Math.round((x1 - x0 + 1.2) * (y1 - y0 + 1.2) * 20), out: (Pt & { id: string; s: number })[] = [];
    for (let i = 0; i < n; i++) {
      const p = this.at({ x: x0 - .55 + HexLand.hash(i, 71) * (x1 - x0 + 1.1),
        y: y0 - .5 + HexLand.hash(i, 72) * (y1 - y0 + 1.05) });
      const near = plan.cells.map(c => this.at(c));
      const close = near.some(q => Math.hypot(q.x - p.x, q.y - p.y) < this.w * .62);
      if (!close || near.some(q => Math.abs(q.x - p.x) < 52 && p.y - q.y > -34 && p.y - q.y < 52)
        || lanes.some(q => Math.hypot(q.x - p.x, q.y - p.y) < 15)) { continue; }
      out.push({ ...p, id: ['grass', 'tree', 'grass', 'tree2', 'fir', 'grass'][i % 6]!, s: 1.5 + HexLand.hash(i, 73) * .7 });
    }
    return out.sort((a, b) => a.y - b.y).map(g =>
      `<use href="#${g.id}" transform="translate(${CountryLand.n(g.x)} ${CountryLand.n(g.y)}) scale(${g.s.toFixed(2)})"/>`).join('');
  }
  private static stands(c: Cell): string {
    const p = this.at(c), id = c.building ? 'hall' : c.indoors ? 'shop' : 'open', turned = HexLand.hash(c.x, c.y) > .5 ? -1 : 1;
    return `<use href="#${id}" transform="translate(${CountryLand.n(p.x)} ${CountryLand.n(p.y)}) scale(${turned} 1)"${c.been || c.here ? '' : ' filter="url(#dim)"'}/>`;
  }
  private static named(c: Cell): string {
    const p = this.at(c), lines = this.lines(c.name);
    return `<text class="${c.here ? 'here' : c.been ? 'place' : 'told'}">${lines.map((l, i) => `<tspan x="${CountryLand.n(p.x)}" y="${
      CountryLand.n(p.y + 30)}" dy="${(i * 1.05).toFixed(2)}em">${PlayShares.escape(Typography.curl(l))}</tspan>`).join('')}</text>`;
  }
  private static lines(name: string): string[] {
    const out: string[] = [];
    for (const word of name.replace(/^the /i, '').split(' ')) {
      const last = out.at(-1);
      if (last !== undefined && `${last} ${word}`.length <= 16) { out[out.length - 1] = `${last} ${word}`; }
      else { out.push(word); }
    }
    return out;
  }
  // Where the company is, and the notes' numbers.
  private static over(plan: Plan, notes: readonly Numbered[]): string {
    const here = plan.cells.find(c => c.here), at = here && this.at(here);
    const pin = at ? `<g class="you" transform="translate(${CountryLand.n(at.x - 18)} ${CountryLand.n(at.y - 47)}) scale(2.2)"><title>You are here</title>${
      BoardGlyphs.pin.replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g>` : '';
    return pin + plan.cells.flatMap(c => notes.filter(n => n.placeId === c.id).map((n, i) => {
      const p = this.at(c), x = p.x + 27 + i * 23, y = p.y - 16;
      return `<g class="note"><circle cx="${CountryLand.n(x)}" cy="${CountryLand.n(y)}" r="10.5" stroke-width="1.5"/><text x="${CountryLand.n(x)}" y="${CountryLand.n(y + 4.5)}" style="font-size:13px">${
        n.number}</text></g>`;
    })).join('');
  }
  private static readonly kit = `<defs><filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="15"/></filter>
<filter id="dim" color-interpolation-filters="sRGB"><feColorMatrix values=".6 0 0 0 0 0 .6 0 0 0 0 0 .6 0 0 0 0 0 1 0"/></filter>
<g id="hall"><ellipse cx="4" cy="11" rx="33" ry="9" fill="#05080a" opacity=".45"/><path d="M-26-7h52v18h-52z" fill="#b3a58b"/><path d="M-26-7h20v18h-20z" fill="#cbbd9f"/><path d="M-31-6-20-25H20L31-6z" fill="#5f3427"/><path d="M-31-6-20-25H-2V-6z" fill="#8a4a33"/><path d="M-27-11h52M-24-16h45M-21-20.6h39" stroke="#3f2119" stroke-opacity=".45" fill="none"/><path d="M11-31h6v10h-6z" fill="#8f8878"/><path d="M-20-2h7v6h-7zM6-2h7v6H6zM17-2h5v6h-5z" fill="#ffc46a"/><path d="M-7 0H0v11h-7z" fill="#4a3322"/></g>
<g id="shop"><ellipse cx="3" cy="10" rx="24" ry="7" fill="#05080a" opacity=".45"/><path d="M-18-5h36v15h-36z" fill="#a89a82"/><path d="M-18-5h14v15h-14z" fill="#c4b698"/><path d="M-22-4-13-19H13L22-4z" fill="#574739"/><path d="M-22-4-13-19H0V-4z" fill="#7d6750"/><path d="M-12-1h6v5h-6zM8-1h6v5H8z" fill="#ffc46a"/><path d="M-3 1h6v9h-6z" fill="#4a3322"/></g>
<g id="open"><ellipse rx="30" ry="15" fill="#2a2116" opacity=".55"/><ellipse rx="28" ry="13.5" fill="#8f7b58"/><ellipse cx="-5" cy="-3" rx="18" ry="7.5" fill="#a8926a" opacity=".7"/><path d="M-13 3h4M4-5h5M9 4h4M-6-7h3" stroke="#6d5c40" stroke-width="1.5" stroke-linecap="round"/></g></defs>`;
}
