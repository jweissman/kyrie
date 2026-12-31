import { ObservationText } from 'kyr-lang';
import { PlanInk, PlanRelief, type InkMarks, type Picture } from 'kyr-cartographer';
import type { CampaignView } from '../../campaign-view';
import { ChartModel } from '../../presentation/chart-model';
import { FloorSheets, type FloorSheet } from '../../presentation/floor-sheet';
import type { Screen } from '../../presentation/screen-types';
import { Words } from '../../presentation/words';
import { ScreenModel } from '../../ui/screen-model';
import { PlayShares } from './play-shares';
import { SheetStyle } from './sheet-style';

export interface MapNote { placeId: string; text: string }
export interface Drawn { sheet: FloorSheet; screen: Pick<Screen, 'path' | 'place'> }
const esc = PlayShares.escape;

// The floor the company is on, painted as it knows it, as a page to hand over: a room nobody has come to is not on it,
// nor anything about it, whatever the narrator knows (the owner, 30 December: "Here is an annotated map of the area
// after you search it"; OR-14004). What the narrator writes on it stands by a number in its room, and is told beneath;
// it can be written only of a place that is on the map.
export class PlayMaps {
  // Points to a square: as fine as a phone held close shows, and a great floor is still under a megabyte.
  private static readonly fine = 40;
  private static readonly widest = 2400;
  private static readonly night = [10, 11, 14] as const;

  static of(campaign: CampaignView): Drawn {
    const screen = ScreenModel.build(campaign), actor = campaign.playerActor;
    if (!actor) { throw new Error('Nobody is played here'); }
    const model = new ChartModel(campaign.world, actor, ObservationText.presented(campaign.world));
    const sheet = FloorSheets.of(campaign.module, screen.chart, id => model.floor(id));
    if (!sheet) { throw new Error('There is a map to hand over only of a floor under the ground, and the company is on none'); }
    return { sheet, screen };
  }
  // What a note may be written of: each place on the map by its name.
  static places({ sheet: { plan, names } }: Drawn): { id: string; name: string }[] {
    return plan.rooms.flatMap(({ id }) => names[id] ? [{ id, name: names[id] }] : []);
  }
  static async html(drawn: Drawn, notes: readonly MapNote[]): Promise<string> {
    const { sheet, screen } = drawn, places = new Map(this.places(drawn).map(p => [p.id, p.name]));
    const lost = notes.find(n => !places.has(n.placeId));
    if (lost) {
      throw new Error(`No place ${lost.placeId} on this map. On it: ${[...places].map(([id, n]) => `${id} (${n})`).join(', ')}`);
    }
    const title = Words.upper(screen.path.at(-1)?.name ?? screen.place.name), marks = this.marks(sheet);
    return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" '
      + `content="width=device-width,initial-scale=1"><title>${esc(title)} · A map</title><style>${SheetStyle.fonts()}${
        this.dress}</style></head><body><main><h1>${esc(title)}</h1><p class="when">As you know it. You are in ${
        esc(places.get(sheet.here) ?? screen.place.name)}.</p>`
      + `<div class="paper">${await this.drawing(sheet, marks, notes)}</div>`
      + (notes.length ? `<ol>${notes.map(n => `<li><b>${esc(Words.upper(places.get(n.placeId)!))}</b> ${esc(n.text)}</li>`).join('')}</ol>` : '')
      + '</main></body></html>';
  }
  private static marks({ plan, names, here }: FloorSheet): InkMarks {
    const [, , w] = PlanInk.frame(plan);
    return PlanInk.marks(plan, { names, here, size: Math.max(11.5, w / 78) });
  }
  // The painting, and over it, in the same measure, the names and the numbers of the notes.
  private static async drawing(sheet: FloorSheet, marks: InkMarks, notes: readonly MapNote[]): Promise<string> {
    const { plan, here } = sheet, { unit } = PlanInk, frame = PlanInk.frame(plan);
    const square = Math.max(12, Math.min(this.fine,
      Math.floor(this.widest / PlanRelief.box(plan)[2])));
    const picture = new PlanRelief(plan, square).picture(here), [x, y, w, h] = picture.box.map(n => n * unit);
    const src = await this.webp(picture), text = marks.names.map(n => `<text${n.id === here ? ' class="here"' : ''} font-size="${
      n.size.toFixed(1)}" stroke-width="${(n.size * .3).toFixed(1)}">${n.lines.map((line, i) => `<tspan x="${n.at[0].toFixed(1)}" y="${
      (n.at[1] + i * n.size * 1.05).toFixed(1)}">${esc(line)}</tspan>`).join('')}</text>`);
    return `<svg viewBox="${frame.map(n => n.toFixed(1)).join(' ')}" role="img" aria-label="The rooms and ways you know">`
      + `<image href="${src}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none"/>${text.join('')}${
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
.note circle{fill:#f3efe4;stroke:#0a0b0e;stroke-width:1.5}
.note text{fill:#1a1712;stroke:none;font-weight:700}
ol{list-style:none;counter-reset:n;max-width:46rem;margin:1.4rem auto 0}
li{counter-increment:n;position:relative;padding:.5rem 0 .5rem 2.4rem;border-top:1px solid #2a2c32}
li:before{content:counter(n);position:absolute;left:0;top:.55rem;width:1.5rem;height:1.5rem;border-radius:50%;background:#f3efe4;
 color:#1a1712;font:700 .85rem/1.5rem "Sheet Sans",system-ui,sans-serif;text-align:center}
b{font-weight:600}b:after{content:"."}
@page{margin:12mm}
@media print{body{background:none;color:#1a1712}.when{color:#555}svg{min-width:0}li{border-color:#ccc}}
`;
}
