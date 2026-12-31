import { ObservationText } from 'kyr-lang';
import { PlanInk, PlanRelief, type InkMarks, type Picture } from 'kyr-cartographer';
import type { CampaignView } from '../../campaign-view';
import { ChartModel } from '../../presentation/chart-model';
import { FloorFinds } from '../../presentation/floor-finds';
import { FloorSheets, type FloorSheet } from '../../presentation/floor-sheet';
import type { Plan, RegionChart, Screen } from '../../presentation/screen-types';
import { ScreenViews } from '../../presentation/screen-views';
import { Typography } from '../../presentation/typography';
import { Words } from '../../presentation/words';
import { ScreenModel } from '../../ui/screen-model';
import { BoardGlyphs } from '../../../web/reader/board/board-glyphs';
import { CountryMap, type Numbered } from './country-map';
import { PlayShares } from './play-shares';
import { SheetStyle } from './sheet-style';
import { TownMap } from './town-map';

export interface MapNote { placeId: string; text: string }
// Under the ground, the floor; above it, the town the company is in, where it knows more of it than where it stands,
// and the country.
export interface Drawn {
  sheet?: FloorSheet; town?: Plan; country?: RegionChart; screen: Pick<Screen, 'path' | 'place'>;
}
const esc = PlayShares.escape;

// Where the company is, drawn as it knows it, as a page to hand over: the floor under the ground, painted; above it the
// town and the country (TownMap, CountryMap; OR-14007). A room nobody has come to is not on it, nor land nobody has
// seen, nor anything about them, whatever the narrator knows (the owner, 30 December: "Here is an annotated map of the
// area after you search it"; OR-14004). What the narrator writes on it stands by a number at its place, and is told
// beneath; it can be written only of a place that is on the map.
export class PlayMaps {
  // Points to a square: as fine as a phone held close shows, and a great floor is still under a megabyte.
  private static readonly fine = 40;
  private static readonly widest = 2400;
  private static readonly night = [10, 11, 14] as const;

  static of(campaign: CampaignView): Drawn {
    const screen = ScreenViews.paged(campaign, ScreenModel.build(campaign)), actor = campaign.playerActor;
    if (!actor) { throw new Error('Nobody is played here'); }
    const model = new ChartModel(campaign.world, actor, ObservationText.presented(campaign.world));
    const sheet = FloorSheets.of(campaign.module, screen.chart, id => model.floor(id),
      FloorFinds.of(campaign.world, screen));
    if (sheet) { return { sheet, screen }; }
    const town = TownMap.of(screen.plan), country = screen.region?.land?.known.length ? screen.region : undefined;
    if (!town && !country) { throw new Error('There is no map to hand over: no floor, town or country is known here'); }
    return { screen, ...town ? { town } : {}, ...country ? { country } : {} };
  }
  // What a note may be written of: each place on the map by its name.
  static places({ sheet, town, country }: Drawn): { id: string; name: string }[] {
    const rooms = sheet?.plan.rooms.flatMap(({ id }) => sheet.names[id] ? [{ id, name: sheet.names[id] }] : []) ?? [];
    const of = [...rooms, ...town ? TownMap.places(town) : [], ...country ? CountryMap.places(country) : []];
    return [...new Map(of.map(p => [p.id, p])).values()];
  }
  static here({ sheet, screen }: Drawn): string { return sheet?.here ?? screen.place.id; }
  static async html(drawn: Drawn, notes: readonly MapNote[]): Promise<string> {
    const { screen } = drawn, places = new Map(this.places(drawn).map(p => [p.id, p.name]));
    const lost = notes.find(n => !places.has(n.placeId));
    if (lost) {
      throw new Error(`No place ${lost.placeId} on this map. On it: ${[...places].map(([id, n]) => `${id} (${n})`).join(', ')}`);
    }
    const papers = await this.papers(drawn, notes), title = papers[0]!.title;
    return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" '
      + `content="width=device-width,initial-scale=1"><title>${esc(title)} · A map</title><style>${SheetStyle.fonts()}${
        this.dress}</style></head><body><main>${papers.map((p, i) => i ? `<h2>${esc(p.title)}</h2>${p.svg}`
        : `<h1>${esc(p.title)}</h1><p class="when">As you know it. You are ${drawn.sheet ? 'in' : 'at'} ${
          this.said(drawn.sheet && places.get(drawn.sheet.here) || screen.place.name)}.</p>${p.svg}`).join('')}${drawn.country ? this.key : ''}`
      + (notes.length ? `<ol>${notes.map(n => `<li><b>${this.said(Words.upper(places.get(n.placeId)!))}</b> ${this.said(n.text)}</li>`).join('')}</ol>` : '')
      + '</main></body></html>';
  }
  private static said(text: string): string { return esc(Typography.curl(text)); }
  // Each drawing of the page by its name: the floor alone; or the town and then the country about it, a note of a place
  // that is on both numbered on the town.
  private static async papers({ sheet, town, country, screen }: Drawn,
    notes: readonly MapNote[]): Promise<{ title: string; svg: string }[]> {
    if (sheet) {
      return [{ title: Words.upper(screen.path.at(-1)?.name ?? screen.place.name),
        svg: `<div class="paper">${await this.drawing(sheet, notes)}</div>` }];
    }
    const of: Numbered[] = notes.map((n, i) => ({ placeId: n.placeId, number: i + 1 }));
    const on = new Set(town?.cells.map(c => c.id));
    const name = screen.path.find(p => p.kind === 'region')?.name ?? 'The country';
    return [...town ? [{ title: Words.upper(town.name), svg: `<div class="paper">${TownMap.svg(town, of)}</div>` }] : [],
      ...country ? [{ title: Words.upper(name), svg: `<div class="paper"${CountryMap.right(country) ? ' dir="rtl"' : ''}>${
        CountryMap.svg(country, of.filter(n => !on.has(n.placeId)))}</div>` }] : []];
  }
  // So much ground at the least, in squares, that a room stood in alone is seen with where its ways go.
  private static readonly least = [24, 16] as const;
  // How wide it is on a phone and at the most on a desk, and how tall its names are on each, in points.
  private static readonly pages = { phone: [390, 12.5], broad: [1236, 15.5] } as const;
  // The names for one page: those of a kind are written once, but one that has a note is named by itself.
  private static marks({ plan, names, here, alike }: FloorSheet, notes: readonly MapNote[], page: 'phone' | 'broad'): InkMarks {
    const within = PlanInk.frame(plan, this.least), [wide, tall] = this.pages[page];
    return PlanInk.marks(plan, { names, here, within, near: page === 'phone', own: new Set(notes.map(n => n.placeId)), ...alike && { alike },
      size: tall * within[2] / Math.min(wide, this.across(within[2])) });
  }
  // How wide a drawing is at the most, in points, so that a small one is not laid out great.
  private static across(units: number): number { return units / PlanInk.unit * this.fine; }
  private static text({ id, at: [x, y], lines, size }: InkMarks['names'][number], kind: string): string {
    return `<text class="${kind}" data-place="${esc(id)}" font-size="${size.toFixed(1)}" stroke-width="${(size * .3).toFixed(1)}">${lines.map((line, i) =>
      `<tspan x="${x.toFixed(1)}" y="${(y + i * size * 1.05).toFixed(1)}">${this.said(line)}</tspan>`).join('')}</text>`;
  }
  // The painting, and over it, in the same measure, the names and the numbers of the notes. Every room says its name to
  // whoever asks it, written or not.
  private static async drawing(sheet: FloorSheet, notes: readonly MapNote[]): Promise<string> {
    const { plan, here, names } = sheet, { unit } = PlanInk, frame = PlanInk.frame(plan, this.least);
    const pages = (['broad', 'phone'] as const).map(page => ({ page, marks: this.marks(sheet, notes, page) })), { marks } = pages[0]!;
    const square = Math.max(12, Math.min(this.fine,
      Math.floor(this.widest / PlanRelief.box(plan)[2])));
    const picture = new PlanRelief(plan, square).picture(here), [x, y, w, h] = picture.box.map(n => n * unit);
    const src = await this.webp(picture), text = pages.flatMap(({ page, marks: { names: all } }) =>
      all.map(n => this.text(n, n.id === here ? `${page} here` : page)));
    const rooms = marks.rooms.map(({ id, d }) => `<g class="room"><title>${this.said(names[id] ?? '')}</title><path d="${d}"/></g>`);
    return `<svg class="floor" style="max-width:${this.across(frame[2]).toFixed(0)}px" viewBox="${frame.map(n => n.toFixed(1)).join(' ')}" role="img" aria-label="The rooms and ways you know">`
      + `<image href="${src}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none"/>${text.join('')}${rooms.join('')}${
        this.numbers(marks, notes)}</svg>`;
  }
  // Each note's number in its room; of two notes on one room, side by side.
  private static numbers(marks: InkMarks, notes: readonly MapNote[]): string {
    const middle = new Map(marks.rooms.map(r => [r.id, r.middle])), r = Math.max(9, (marks.names[0]?.size ?? 12) * .8);
    return notes.map(({ placeId }, i) => {
      const same = notes.flatMap((n, j) => n.placeId === placeId ? [j] : []), [x, y] = middle.get(placeId)!;
      const at = x + (same.indexOf(i) - (same.length - 1) / 2) * r * 2.4;
      return `<g class="note"><circle cx="${at.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}"/><text x="${at.toFixed(1)}" y="${
        (y + r * .42).toFixed(1)}" font-size="${(r * 1.25).toFixed(1)}">${i + 1}</text></g>`;
    }).join('');
  }
  // Laid on the page's own night, and given to the runtime's tool as the plainest picture there is (a bitmap).
  private static async webp({ wide, tall, rgba }: Picture): Promise<string> {
    const head = 54, out = Buffer.alloc(head + wide * tall * 4), [r, g, b] = this.night;
    out.write('BM', 0, 'latin1'); out.writeUInt32LE(out.length, 2); out.writeUInt32LE(head, 10);
    out.writeUInt32LE(40, 14); out.writeInt32LE(wide, 18); out.writeInt32LE(-tall, 22); out.writeUInt16LE(1, 26);
    out.writeUInt16LE(32, 28); out.writeUInt32LE(wide * tall * 4, 34);
    for (let i = 0; i < rgba.length; i += 4) {
      const a = rgba[i + 3]! / 255, dark = 1 - a;
      out.set([rgba[i + 2]! * a + b * dark, rgba[i + 1]! * a + g * dark, rgba[i]! * a + r * dark, 255], head + i);
    }
    return `data:image/webp;base64,${Buffer.from(await new Bun.Image(out).webp({ quality: 82 }).bytes()).toString('base64')}`;
  }
  // How a sign says what is known of its place.
  private static readonly key = `<p class="key">${[['visited', 'Been to', 'tower'], ['seen', 'Seen', 'tower'], ['heard', 'Told of', ''],
    ['unknown', 'Not made out', 'unknown']].map(([state, said, sign]) => `<span><svg viewBox="-9 -9 18 18"><g class="sign ${state}"><circle r="8" stroke-width="1"${
    state === 'heard' || state === 'unknown' ? ' stroke-dasharray="2 1.8"' : ''}/>${sign ? `<g transform="translate(-5 -5) scale(.62)">${
      BoardGlyphs.path(sign)}</g>` : ''}</g></svg>${said}</span>`).join('')}</p>`;
  private static readonly dress = `
*{box-sizing:border-box;margin:0;padding:0}
body{background:#0a0b0e;color:#e4e1da;font:400 17px/1.45 "Sheet Serif",Georgia,serif}
main{max-width:84rem;margin:0 auto;padding:1.6rem 1.4rem 2rem}
h1{font-size:2.1rem;font-weight:500;line-height:1.1}
.when{color:#a9a69e;margin:.3rem 0 1rem}
.paper{overflow-x:auto;margin:0 -1.4rem}
svg{display:block;width:100%;min-width:36rem;height:auto}
svg text{font-family:"Sheet Sans",system-ui,sans-serif;fill:#eceae4;stroke:#0a0b0e;paint-order:stroke;stroke-linejoin:round;
 text-anchor:middle}
svg .here{font-weight:700}
svg.floor{min-width:0;margin:0 auto}
.floor text{pointer-events:none}
.room path{fill:transparent}
.phone{display:none}
@media(max-width:600px){.phone{display:inline}.broad{display:none}}
.note circle{fill:#f3efe4;stroke:#0a0b0e;stroke-width:1.5}
.note text{fill:#1a1712;stroke:none;font-weight:700}
ol{list-style:none;counter-reset:n;max-width:46rem;margin:1.4rem auto 0}
li{counter-increment:n;position:relative;padding:.5rem 0 .5rem 2.4rem;border-top:1px solid #2a2c32}
li:before{content:counter(n);position:absolute;left:0;top:.55rem;width:1.5rem;height:1.5rem;border-radius:50%;background:#f3efe4;
 color:#1a1712;font:700 .85rem/1.5rem "Sheet Sans",system-ui,sans-serif;text-align:center}
b{font-weight:600}b:after{content:"."}
h2{font-size:1.55rem;font-weight:500;margin:2.2rem 0 .8rem}
.country,.town{margin:0 auto;direction:ltr;max-width:var(--desk);min-width:min(64rem,var(--desk))}
.town text{font-size:13px;stroke-width:3.6px}
.narrow{display:none}
text.town{font-weight:600;letter-spacing:.02em}
text.told{fill:#bdb6a6}
text.wild{font-family:"Sheet Serif",Georgia,serif;fill:#d8d2bd;fill-opacity:.8;letter-spacing:.3em}
.sign circle{fill:#111216;fill-opacity:.92;stroke:#cfc6b4}
.sign path{fill:none;stroke:#ece6d9;stroke-width:1.5;stroke-linejoin:round;stroke-linecap:round}
.sign.visited circle{stroke:#f3efe4}
.sign.seen circle{stroke-opacity:.6}
.sign.heard,.sign.unknown{opacity:.72}
.sign.heard circle,.sign.unknown circle{fill-opacity:.5}
.you path{fill:#f2bd4c;stroke:#0a0b0e;stroke-width:.9}
.key{display:flex;flex-wrap:wrap;gap:.4rem 1.4rem;justify-content:center;margin-top:1rem;color:#a9a69e;font:400 .9rem/1.4 "Sheet Sans",system-ui,sans-serif}
.key span{display:inline-flex;align-items:center;gap:.45rem}
.key svg{width:1.25rem;min-width:0}
@media(max-width:1000px){.wide{display:none}.narrow{display:inline}.country,.town{min-width:min(var(--phone),64rem)}
 .town text{font-size:15.5px;stroke-width:4.2px}}
@page{margin:12mm}
@media print{body{background:none;color:#1a1712}.when{color:#555}svg{min-width:0}li{border-color:#ccc}}
`;
}
