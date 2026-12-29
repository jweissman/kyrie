import type { Press } from '../../../src/presentation/press';
import { Presses } from '../../../src/presentation/press';
import type { Attested } from '../../../src/presentation/attest';
import { HeldPress } from '../held-press';
import { PressGuard } from '../press-guard';
import { RowWords } from '../stage/row-words';
import type { Figure } from '../../../src/creation/protocol';
import { FigureMark } from '../../../src/presentation/figure-mark';
import { ZxSprite } from './zx-sprite';
import { RowDepth, type Depth } from '../../../src/frame/row-depth';
import { ZxSky } from './zx-sky';
import { useEffect, useState, type CSSProperties } from 'react';

// A row of the Spectrum's menu: one character cell at its left, a bar in the colour of what it is (the Atlas's tone;
// a plain row none: the owner, 29 November, "get rid of the numbers and make the indicator/atlas sigil just the simple
// left bar"), its words (the row's intent where the engine gives one, OR-2223, else its label), under them what more is
// said of it (an aside: why it is shut, how many are left), and at the right what it costs where it is bought or sold.
// No digit is drawn; the keys 1 to 9 still take a row of the page shown, unseen. Nothing in a row ever runs sideways
// out of its cells: its words and aside wrap in the column, a ware's price keeps its own (the owner, 29 November: a long
// subtitle had flexed a trade's row off the page), and what an act stakes stands under its words where their line has no
// room for both (OR-13467). Taken
// as the engine says: at a press, or where it says hold, read at a press and taken by a hold or by Enter pressed again
// (Press). Nothing here decides what it does.
export interface ZxRow {
  id: string; label: string; go: () => void;
  tone?: string; press?: Press; read?: () => void; shut?: string; chosen?: boolean; href?: string;
  // Done here with nothing new to give (Spent, OR-6700): its words in the machine's dim ink, still taken.
  spent?: boolean;
  // Several opportunities at once (the mark's tones, the engine's: Indicator.of): its bar a gradient of them, flowing.
  tones?: readonly string[];
  // What it is, said in the line under the rows when the keys or the hand are on it, never its words again, and never
  // cut (ZxSaid): what a press of it costs or risks, a card's sentence. more: what is said after it where there is room
  // (why it bears its colour).
  say?: string; more?: string;
  // Why it bears its colour, whole, in the engine's words (MarkAsked): what D answers of it, and none where it bears none.
  why?: string;
  // What it would say were it not asking to be chosen again: its room is kept, so that no row moves as it asks.
  kept?: string;
  // Under its words, quieter; and its price, at the right (dear: more than the purse holds).
  aside?: string; price?: string; dear?: boolean;
  // Whom it is aimed at (a fighter's id), as the engine's row says it: lit among the foes while the row is lit.
  aims?: string;
  // Its figure, where the engine draws one (a calling's: FigureMark), two cells square beside its words.
  figure?: Figure;
}
// The question's depths, as the engine carries them where it does (OR-2223: RowDepths, by row id), read where they are
// and the label where they are not: typed here by what is read of them, so the Spectrum stands with or without them.
export type Depths = Record<string, Pick<Depth, 'intent' | 'title' | 'says' | 'why' | 'stake' | 'asked'>> | undefined;
export class ZxRows {
  // The keys that take a row: 1 to 9, unseen.
  static readonly most = 9;
  // A row's words: its intent where the engine gives its depths, else its label; and what more there is to say of it,
  // as a second look says it (RowDepth.look), never its words again (the owner, 30 November, night), what a press costs
  // or risks apart from the rest (RowDepth.weighed), the row's own note (its price, its hours, its odds) with it; and at
  // its right, lit or not, what it stakes that its intent does not say (Depth.stake).
  static words(id: string, label: string, depths: Depths, note?: string): Pick<ZxRow, 'label' | 'say' | 'more' | 'price'> {
    const d = depths?.[id];
    if (!d) { return { label, ...note ? { say: note } : {} }; }
    const own = RowDepth.unstaked(note, d.stake, d.intent), { costs, rest } = RowDepth.weighed(d, d.intent, own ? { note: own } : {});
    const say = costs.join(' · '), more = rest.join(' · ');
    return { label: d.intent, ...say ? { say } : {}, ...more ? { more } : {}, ...d.stake ? { price: d.stake } : {} };
  }
  // Whether what stands at a row's right is words (what an act stakes: "easily won", "1h · one try"), which give way to the
  // row's own, or a ware's price, a number in its column.
  static stakes(price: string): boolean { return Number.isNaN(Number(price)); }
  // What is said of a row lit: what its press costs or risks, then the rest.
  static said(row: Pick<ZxRow, 'say' | 'more'>): string { return [row.say, row.more].filter(Boolean).join(' · '); }
  // What a held row says once it is read, by the hand or the keys alike: that a second press takes it (OR-11208).
  static again(row: Pick<ZxRow, 'say' | 'label'>): string {
    return `${row.say ?? row.label} (press it again, or hold it, to take it)`;
  }
  // A mark's one colour: the first tone of what it bears (a cell has one ink).
  static tone(mark: Attested | undefined): string | undefined { return mark?.tone ?? undefined; }
  static held(row: ZxRow): boolean { return Presses.held(row.press); }
  // The row the light is on as a screen comes: the first with something still to give, a question already answered or a
  // row that cannot be taken passed over (Enter pressed again had asked the same question again), else the first that
  // can be taken, else the first.
  static first(rows: readonly Pick<ZxRow, 'spent' | 'shut'>[]): number {
    const fresh = rows.findIndex(r => !r.spent && !r.shut);
    return Math.max(0, fresh < 0 ? rows.findIndex(r => !r.shut) : fresh);
  }
  // The row a page of a screen lights: the one it asks for, and never one that cannot be taken while another can (a
  // counter's page of wares dearer than the purse; the elders' one row, refused, over the way back: OR-12464).
  static lights(rows: readonly Pick<ZxRow, 'spent' | 'shut'>[], asked: number): number {
    return rows[asked]?.shut ? ZxRows.first(rows) : asked;
  }
  // The Atlas's indicator may be a gradient, even a flowing one (the owner, 1 December: "this is allowed to be a
  // gradient, even a flowing one, on every platform"; the dress's third exception, spectrum.css): a bar of several
  // opportunities is a gradient of their colours, top to bottom and round again, that flows down it once in `flows`
  // milliseconds, stepped by the client (a sixtieth of the round a step, never the sheet's animation), so slowly that
  // nothing is seen to change at once; still under reduced motion. Never on words.
  static readonly flows = 12_000;
  static readonly steps = 60;
  static useFlow(on: boolean): number {
    const [at, set] = useState(0);
    useEffect(() => {
      if (!on || ZxSky.still()) { return; }
      const tick = setInterval(() => set(n => (n + 1) % ZxRows.steps), ZxRows.flows / ZxRows.steps);
      return () => clearInterval(tick);
    }, [on]);
    return at;
  }
  // The bar's gradient for its tones, at a step of its flow: their colours round to the first, the image four times
  // the bar's height and moved down it a step at a time.
  static gradient(tones: readonly string[], step: number): CSSProperties {
    const stops = [...tones, tones[0]!].map(t => `var(--zx-tone-${t})`).join(', ');
    return { background: `linear-gradient(to bottom, ${stops}) 0 ${Math.round(step / ZxRows.steps * 100)}% / 100% 400%` };
  }
  // What a row the engine holds says of it before it is pressed (the owner, 29 November: "There's no indication when you
  // need to long press on zx, or progress while you're doing it"; OR-3054), at its right where a price would stand:
  // its fill then crossing it cell by cell while it is held (spectrum.css).
  static readonly hold = 'HOLD';
  // A row drawn: its bar's cell, its words and aside, its price; lit where the keys or the hand are on it (ink and
  // paper swapped, nothing moved), filling while held.
  // taken: how many times the keys have taken it while armed (Enter again), committed as a hold is (HeldPress). onRead:
  // a held row read by the hand, whose second press takes it as Enter's does (OR-11208).
  static Row({ row, n, lit, armed, taken = 0, pressed = false, onLight, onRead = onLight }: { row: ZxRow; n: number;
    lit: boolean; armed: boolean; taken?: number; pressed?: boolean; onLight: () => void; onRead?: () => void }) {
    if (RowWords.signed(row.label)) { RowWords.unsigned(row.id, 'ZxRows.Row'); }
    // The hand lights the row it comes to, or moves on, and none that a new screen drew under it at rest (IG-17): the
    // screen's last row, where the hand had pressed "Go on", had been lit for the one it leads with (OR-11880).
    const come = () => { if (PressGuard.points()) { onLight(); } }, hand = { onMouseEnter: come, onMouseMove: come };
    const handlers = HeldPress.use(row.press, { choice: row.id, read: () => { onRead(); row.read?.(); },
      take: row.go }, taken);
    const many = (row.tones?.length ?? 0) > 1, step = ZxRows.useFlow(many);
    const f = row.figure, inside = <>
      <i className={`row-mark zx-bar${row.tone ? ` tone-${row.tone}` : ''}${many ? ' tones' : ''}`} aria-hidden="true"
        {...many ? { style: ZxRows.gradient(row.tones!, step), 'data-tones': row.tones!.join(' ') } : {}} />
      {f && <ZxSprite.View src={FigureMark.src(f.sheet)} by="light" size={[16, 16]} className="zx-figure"
        cut={{ x: 0, y: (f.h ?? FigureMark.cell) * f.at, w: f.w ?? FigureMark.cell, h: f.h ?? FigureMark.cell }}
        inverse={lit} down={!!row.shut} />}
      <span className="zx-words">{row.chosen ? '* ' : ''}{row.label}
        {(row.aside ?? row.shut) && <span className="zx-aside">{row.aside ?? row.shut}</span>}</span>
      {row.price ? <span className={`zx-price${row.dear ? ' dear' : ''}${ZxRows.stakes(row.price) ? ' stake' : ''}`}>{row.price}</span>
        : ZxRows.held(row) && !row.shut ? <span className="zx-hold">{ZxRows.hold}</span> : null}
    </>;
    const cls = `zx-row${lit ? ' lit' : ''}${armed ? ' armed' : ''}${row.shut ? ' shut' : ''}${row.spent ? ' spent' : ''}`
      + `${f ? ' figured' : ''}${pressed ? ' pressed' : ''}`;
    if (row.href) {
      return <a className={cls} href={row.href} target="_blank" rel="noopener" data-row={row.id} data-n={n}
        {...hand} onFocus={onLight}>{inside}</a>;
    }
    return <button type="button" className={cls} data-control="zx-row" data-row={row.id} data-n={n} {...hand} onFocus={onLight}
      {...row.shut ? { 'aria-disabled': true } : handlers} {...row.tone ? { 'data-tone': row.tone } : {}}>{inside}</button>;
  }
}
