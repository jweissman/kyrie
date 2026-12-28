import { useEffect, useRef } from 'react';
import type { ReaderApp } from '../reader-app';
import type { CreationStep } from '../../../src/creation/creation-flow';
import type { CardTable } from '../../../src/presentation/screen-types';
import faces from '../../../data/arcana/faces.json';
import { Shell } from '../shell';
import { Stage } from '../stage/stage';
import { Figures } from '../creation/figures';
import { ZxScreen, type ZxLine } from './zx-screen';
import { ZxTemplates } from './zx-templates';
import { ZxFilter } from './zx-filter';
import { ZxPlay } from './zx-play';
import { ZxGrids } from './zx-grid';
import type { Depths } from './zx-rows';

// The arcana in the Spectrum (the owner, 29 November: "it would be nice to integrate these cards in the spectrum game
// particularly"; doc/design/arcana-2026-11-29.md (archived: docs-prune-2026-12-28)): the black cards are one-bit, the
// Spectrum's own art. Two things are
// drawn here, each a spread of cards on a strip of the Spectrum's own pixels under the words:
// - the card table (Fog at the window table), a template of its own: while the engine says the company is engaged at
//   a card table (Screen.engaged.table), her leader face up, the two hands face down, the tricks taken as pips, and the
//   company's leader face up; the rows the engine's own, the hand's moves its four, as the scene's are built
//   (ZxPlay.row); drawn only over the place, never over a page opened from it (OR-6160);
// - creation's card step (Faces): the black cards side by side, the one considered BRIGHT.
// A black card is drawn from its cell of the owner's sheet (the three's strip, or a card's own: data/arcana/faces.json)
// at half its size (64 by 100), ink on paper, white on black;
// a painted card (a leader of the major arcana) cropped as its card (data/arcana/faces.json) and put through the
// Spectrum's filter (ZxFilter: black and white, in the card's ink), so that both read as the same machine's. Nothing
// is drawn of the page's own: no control, no alpha, no gradient; colours only the Spectrum's fifteen.
type Face = { kind: 'black'; at: number; sheet: string }
  | { kind: 'painted'; painting: string; crop: { x: number; y: number; w: number; h: number } }
  | { kind: 'back' };
interface Laid { face: Face; bright?: boolean; ink?: number }
export class ZxCards {
  // A card at the Spectrum's size: eight cells across, twelve and a half down, drawn on whole cells (100 rows).
  static readonly w = 64;
  static readonly h = 100;
  // Its colours by the Spectrum's attribute bits: white ink, black paper; a black card's border magenta.
  static readonly ink = { white: 7, magenta: 3, black: 0, cyan: 5, yellow: 6 };
  // Only over the place itself: a page the player opened from the table (their character, someone talked to, a thing
  // looked at) or a fight cutting in is drawn as it is, and the table comes back under it (OR-6160: "Your character"
  // taken at the table had drawn the table again, and the book it had opened came up only once the hand was walked out
  // on, in place of the landing gone to).
  static draws(app: ReaderApp): boolean {
    return !!app.state.frame?.screen.engaged?.table && Stage.mode(app) === 'explore';
  }
  // The table drawn over the whole screen, the spread its picture: the tricks and the leaders, what was said last, the
  // spread; and the rows the engine's, the hand's moves among them (under the cards it is played at), and the rest it
  // offers while the hand is dealt (the way out, which walks out on it).
  static View({ app }: { app: ReaderApp }) {
    const frame = app.state.frame!, engaged = frame.screen.engaged!, table = engaged.table!, scene = ZxPlay.scene(app);
    const asked = frame.question?.place, depths = (asked as { depths?: Depths } | undefined)?.depths;
    // The hand's moves are the engine's four while it is dealt (Offers.moves, OR-6160), drawn as the place's question.
    const rows = (asked?.rows ?? app.menu.choices).map(c => ZxPlay.row(app, c, { ...asked ? { marks: asked.marks } : {},
      depths }));
    // How the hand stands first, never under the sign that there is more, however long the dealer talks.
    const lines: ZxLine[] = [{ text: ZxCards.tricks(table), kind: 'tricks' },
      { text: ZxCards.leaders(table), kind: 'leaders' }, ...ZxCards.said(scene.lines)];
    const unpictured = { ...scene };
    delete unpictured.picture;
    // The engine's pages, drawn as they are, never paged again.
    return <ZxScreen.View parts={{ ...unpictured, paged: !!asked, kind: 'cards', id: `cards:${frame.screen.elapsed}:${table.mine}:${table.hers}`,
      head: ['FOG', ...scene.head ?? []], rows, lit: 0,
      status: frame.screen.purse.uncounted ? 'PURSE NOT COUNTED'
        : `${frame.screen.purse.coin} ${(frame.screen.purse.currency ?? 'coin').toUpperCase()}`,
      title: 'The window table', lines, body: <ZxCards.Spread cards={ZxCards.table(table)} label="the table" /> }} />;
  }
  // What was said last: the telling of the last press, else all it came to, else the place's last line (OR-11572: the
  // dealer's own words, which say what is staked and how it is played, had been said over by how the cards lie, which
  // the table draws).
  static said(lines: readonly ZxLine[]): ZxLine[] {
    const now = lines.filter(l => l.now), told = now.filter(l => l.kind === 'telling');
    return told.length ? told : now.length ? now : lines.slice(-1);
  }
  // The tricks as pips: two to win, filled for each taken.
  static tricks(t: CardTable): string {
    const pips = (n: number) => `${'■'.repeat(Math.min(2, n))}${'□'.repeat(Math.max(0, 2 - n))}`;
    return `YOU ${pips(t.mine)}   HER ${pips(t.hers)}`;
  }
  static leaders(t: CardTable): string {
    const her = faces.major.find(m => m.id === t.theirs)?.name, yours = ZxCards.name(t.yours);
    return [her ? `Her leader: ${her}.` : '', yours ? `Yours: ${yours}.` : 'You have no leader to lay.'].filter(Boolean).join(' ');
  }
  static name(id?: string): string | undefined {
    if (!id) { return undefined; }
    return faces.black.find(b => b.id === id)?.name ?? faces.major.find(m => m.id === id.replace(/^the_/, ''))?.name;
  }
  // The table laid out: her leader, her hand and yours face down, your leader.
  static table(t: CardTable): Laid[] {
    const theirs = t.theirs ? ZxCards.face(t.theirs) : undefined, yours = t.yours ? ZxCards.face(t.yours) : undefined;
    return [...theirs ? [{ face: theirs }] : [], { face: { kind: 'back' } }, { face: { kind: 'back' } },
      ...yours ? [{ face: yours, bright: true }] : []];
  }
  // A card's face by its id: a black card's cell of the sheet, or a major arcanum's painting and crop.
  static face(id: string): Face | undefined {
    const black = faces.black.find(b => b.id === id) as { cell: number; sheet?: string } | undefined;
    if (black) { return { kind: 'black', at: black.cell, sheet: black.sheet ?? 'cards' }; }
    const m = faces.major.find(x => x.id === id.replace(/^the_/, ''));
    return m ? { kind: 'painted', painting: m.painting, crop: m.crop } : undefined;
  }
  // Creation's draw (CardDraw): the cards dealt side by side, as the engine lays them: face down, a back; turned over,
  // a black card's cell or a Major Arcanum's painting cropped as the engine crops it; the one chosen BRIGHT.
  static Faces({ step, lit }: { step: CreationStep; lit?: string }) {
    const cards = step.cards.flatMap(c => {
      const face = ZxCards.drawn(c.face);
      return face ? [{ face, bright: c.id === (lit ?? step.chosen) }] : [];
    });
    return <ZxCards.Spread cards={cards} label="the cards dealt" />;
  }
  static drawn(face: CreationStep['cards'][number]['face']): Face | undefined {
    if (!face) { return undefined; }
    if (face.down) { return { kind: 'back' }; }
    if (face.figure) { return { kind: 'black', at: face.figure.at, sheet: face.figure.sheet }; }
    return face.painting ? { kind: 'painted', painting: face.painting, crop: face.crop ?? { x: 0, y: 0, w: 1, h: 1 } }
      : undefined;
  }
  // A spread of cards on one strip of the Spectrum's pixels, scaled up with no smoothing to the box's width at most
  // (a Spectrum pixel to a pixel of the grid, where the box is wide enough).
  static Spread({ cards, label }: { cards: Laid[]; label: string }) {
    const canvas = useRef<HTMLCanvasElement>(null), grid = ZxGrids.use();
    const gap = 8, width = Math.max(8, cards.length * (ZxCards.w + gap) - gap), height = 104;
    const key = JSON.stringify(cards);
    useEffect(() => {
      let live = true;
      void ZxCards.paint(cards, { width, height, gap }).then(data => {
        const to = canvas.current?.getContext('2d');
        if (live && data && to) { to.putImageData(data, 0, 0); }
      });
      return () => { live = false; };
    }, [key, width]);
    const k = grid.cell / 8;
    return <canvas ref={canvas} className="zx-cards" width={width} height={height} data-region="cards"
      data-cards={cards.length} role="img" aria-label={label}
      style={{ width: '100%', maxWidth: `${width * k}px`, height: 'auto', imageRendering: 'pixelated' }} />;
  }
  // Every card drawn on one strip: a painted face cropped and filtered (ZxFilter) in its own cells; a black card's
  // cell read as ink and paper; a card's back a lattice in ink; each card's border a line of ink.
  static async paint(cards: Laid[], at: { width: number; height: number; gap: number }): Promise<ImageData | undefined> {
    const c = document.createElement('canvas');
    c.width = at.width; c.height = at.height;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    if (!ctx) { return undefined; }
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = 'rgb(0,0,0)'; ctx.fillRect(0, 0, at.width, at.height);
    const out = ctx.getImageData(0, 0, at.width, at.height);
    for (const [i, card] of cards.entries()) {
      // A page opened from a file may read no picture's pixels (OR-2417): that card's cell is left dark, the rest drawn.
      const x = i * (ZxCards.w + at.gap), cell = await ZxCards.card(card).catch(() => undefined);
      if (cell) { ZxCards.blit(out, cell, x, 2); }
    }
    return out;
  }
  // One card's pixels, 64 by 100.
  private static async card(card: Laid): Promise<ImageData | undefined> {
    const { w, h } = ZxCards, c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    if (!ctx) { return undefined; }
    const ink = ZxFilter.rgb(card.ink ?? ZxCards.ink.white, !!card.bright), paper = ZxFilter.rgb(0, false);
    if (card.face.kind === 'back') { return ZxCards.back(ctx, ink); }
    const img = new Image();
    img.src = card.face.kind === 'black' ? Figures.src(card.face.sheet) : Shell.url(card.face.painting);
    try { await img.decode(); } catch { return undefined; }
    if (card.face.kind === 'black') {
      ctx.drawImage(img, 0, 200 * card.face.at, 128, 200, 0, 0, w, h);
      const data = ctx.getImageData(0, 0, w, h);
      for (let p = 0; p < w * h; p++) {
        const lit = data.data[p * 4]! + data.data[p * 4 + 1]! + data.data[p * 4 + 2]! > 384 && data.data[p * 4 + 3]! > 127;
        ZxCards.put(data, p, lit ? ink : paper);
      }
      return ZxCards.border(data, ZxFilter.rgb(ZxCards.ink.magenta, !!card.bright));
    }
    const { crop } = card.face, sw = img.naturalWidth, sh = img.naturalHeight;
    ctx.drawImage(img, crop.x * sw, crop.y * sh, crop.w * sw, crop.h * sh, 0, 0, w, h);
    return ZxCards.filtered(ctx, { ink: card.ink ?? ZxCards.ink.white, bright: !!card.bright });
  }
  // A painted face through the Spectrum's filter in the card's ink, on whole cells (64 by 104, the last rows trimmed).
  private static filtered(ctx: CanvasRenderingContext2D, ink: { ink: number; bright: boolean }): ImageData {
    const { w, h } = ZxCards, tall = 104, raw = ctx.getImageData(0, 0, w, h), padded = new Uint8ClampedArray(w * tall * 4);
    padded.set(raw.data);
    const screen = ZxFilter.rgba(ZxFilter.screen(padded, { width: w, height: tall, ...ink }));
    return ZxCards.border(new ImageData(screen.slice(0, w * h * 4), w, h), ZxFilter.rgb(ink.ink, ink.bright));
  }
  private static back(ctx: CanvasRenderingContext2D, ink: [number, number, number]): ImageData {
    const { w, h } = ZxCards, data = ctx.createImageData(w, h), paper = ZxFilter.rgb(ZxCards.ink.black, false);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) { ZxCards.put(data, y * w + x, (x + y) % 6 === 0 || (x - y + 600) % 6 === 0 ? ink : paper); }
    }
    return ZxCards.border(data, ink);
  }
  private static border(data: ImageData, ink: [number, number, number]): ImageData {
    const { width: w, height: h } = data;
    for (let x = 0; x < w; x++) { ZxCards.put(data, x, ink); ZxCards.put(data, (h - 1) * w + x, ink); }
    for (let y = 0; y < h; y++) { ZxCards.put(data, y * w, ink); ZxCards.put(data, y * w + w - 1, ink); }
    return data;
  }
  private static put(data: ImageData, p: number, [r, g, b]: [number, number, number]) {
    data.data[p * 4] = r; data.data[p * 4 + 1] = g; data.data[p * 4 + 2] = b; data.data[p * 4 + 3] = 255;
  }
  private static blit(out: ImageData, card: ImageData, x0: number, y0: number) {
    for (let y = 0; y < card.height && y0 + y < out.height; y++) {
      for (let x = 0; x < card.width && x0 + x < out.width; x++) {
        const s = (y * card.width + x) * 4, d = ((y0 + y) * out.width + x0 + x) * 4;
        out.data[d] = card.data[s]!; out.data[d + 1] = card.data[s + 1]!; out.data[d + 2] = card.data[s + 2]!; out.data[d + 3] = 255;
      }
    }
  }
}
ZxTemplates.register({ id: 'cards', draws: app => ZxCards.draws(app), View: ZxCards.View });
