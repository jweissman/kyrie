import type { Press } from '../../../src/presentation/press';
import { Presses } from '../../../src/presentation/press';
import type { Attested } from '../../../src/presentation/attest';
import { HeldPress } from '../held-press';
import type { Figure } from '../../../src/creation/protocol';
import { FigureMark } from '../../../src/presentation/figure-mark';
import { ZxSprite } from './zx-sprite';
import { RowDepth, type Depth } from '../../../src/frame/row-depth';

// A row of the Spectrum's menu: one character cell at its left, a bar in the colour of what it is (the Atlas's tone;
// a plain row none: the owner, 29 November, "get rid of the numbers and make the indicator/atlas sigil just the simple
// left bar"), its words (the row's intent where the engine gives one, OR-2223, else its label), under them what more is
// said of it (an aside: why it is shut, how many are left), and at the right what it costs where it is bought or sold.
// No digit is drawn; the keys 1 to 9 still take a row of the page shown, unseen. Nothing in a row ever runs sideways
// out of its cells: its words and aside wrap in the column, its price keeps its own (the owner, 29 November: a long
// subtitle had flexed a trade's row off the page). Taken as the engine says: at a press, or where it says hold, read at
// a press and taken by a hold or by Enter pressed again (Press). Nothing here decides what it does.
export interface ZxRow {
  id: string; label: string; go: () => void;
  tone?: string; press?: Press; read?: () => void; shut?: string; chosen?: boolean; href?: string;
  // What it is, said in the line under the rows when the keys or the hand are on it (what its title says beyond its
  // intent and why it bears its colour, a card's sentence), never its words again.
  say?: string;
  // Under its words, quieter; and its price, at the right (dear: more than the purse holds).
  aside?: string; price?: string; dear?: boolean;
  // Whom it is aimed at (a fighter's id), as the engine's row says it: lit among the foes while the row is lit.
  aims?: string;
  // Its figure, where the engine draws one (a calling's: FigureMark), two cells square beside its words.
  figure?: Figure;
}
// The question's depths, as the engine carries them where it does (OR-2223: RowDepths, by row id), read where they are
// and the label where they are not: typed here by what is read of them, so the Spectrum stands with or without them.
export type Depths = Record<string, Pick<Depth, 'intent' | 'title' | 'says' | 'why'>> | undefined;
export class ZxRows {
  // The keys that take a row: 1 to 9, unseen.
  static readonly most = 9;
  // A row's words: its intent where the engine gives its depths, else its label; and what more there is to say of it,
  // as a second look says it (RowDepth.look), never its words again (the owner, 30 November, night).
  static words(id: string, label: string, depths: Depths): { label: string; say?: string } {
    const d = depths?.[id];
    if (!d) { return { label }; }
    const say = RowDepth.look(d, d.intent).join(' · ');
    return { label: d.intent, ...say ? { say } : {} };
  }
  // A mark's one colour: the first tone of what it bears (a cell has one ink).
  static tone(mark: Attested | undefined): string | undefined { return mark?.tone ?? undefined; }
  static held(row: ZxRow): boolean { return Presses.held(row.press); }
  // What a row the engine holds says of it before it is pressed (the owner, 29 November: "There's no indication when you
  // need to long press on zx, or progress while you're doing it"; OR-3054), at its right where a price would stand:
  // its fill then crossing it cell by cell while it is held (spectrum.css).
  static readonly hold = 'HOLD';
  // A row drawn: its bar's cell, its words and aside, its price; lit where the keys or the hand are on it (ink and
  // paper swapped, nothing moved), filling while held.
  // taken: how many times the keys have taken it while armed (Enter again), committed as a hold is (HeldPress).
  static Row({ row, n, lit, armed, taken = 0, pressed = false, onLight }: { row: ZxRow; n: number; lit: boolean;
    armed: boolean; taken?: number; pressed?: boolean; onLight: () => void }) {
    const handlers = HeldPress.use(row.press, { read: () => { onLight(); row.read?.(); }, take: row.go }, taken);
    const f = row.figure, inside = <>
      <i className={`row-mark zx-bar${row.tone ? ` tone-${row.tone}` : ''}`} aria-hidden="true" />
      {f && <ZxSprite.View src={FigureMark.src(f.sheet)} by="light" size={[16, 16]} className="zx-figure"
        cut={{ x: 0, y: (f.h ?? FigureMark.cell) * f.at, w: f.w ?? FigureMark.cell, h: f.h ?? FigureMark.cell }}
        inverse={lit} down={!!row.shut} />}
      <span className="zx-words">{row.chosen ? '* ' : ''}{row.label}
        {(row.aside ?? row.shut) && <span className="zx-aside">{row.aside ?? row.shut}</span>}</span>
      {row.price ? <span className={`zx-price${row.dear ? ' dear' : ''}`}>{row.price}</span>
        : ZxRows.held(row) && !row.shut ? <span className="zx-hold">{ZxRows.hold}</span> : null}
    </>;
    const cls = `zx-row${lit ? ' lit' : ''}${armed ? ' armed' : ''}${row.shut ? ' shut' : ''}${f ? ' figured' : ''}${pressed ? ' pressed' : ''}`;
    if (row.href) {
      return <a className={cls} href={row.href} target="_blank" rel="noopener" data-row={row.id} data-n={n}
        onMouseEnter={onLight} onFocus={onLight}>{inside}</a>;
    }
    return <button type="button" className={cls} data-control="zx-row" data-row={row.id} data-n={n} onMouseEnter={onLight} onFocus={onLight}
      {...row.shut ? { 'aria-disabled': true } : handlers} {...row.tone ? { 'data-tone': row.tone } : {}}>{inside}</button>;
  }
}
