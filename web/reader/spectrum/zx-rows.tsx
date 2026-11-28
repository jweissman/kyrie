import type { Press } from '../../../src/presentation/press';
import { Presses } from '../../../src/presentation/press';
import type { Tone } from '../../../src/presentation/emphasis';
import type { Attested } from '../../../src/presentation/attest';
import { HeldPress } from '../held-press';

// A row of the Spectrum's menu: its number (the key that takes it), one character cell in the colour of what it is
// (the Atlas's tone, ink on its own paper; none, an empty cell), and its words: the row's intent where the engine
// gives one (OR-2223, the row's three depths), else its label. Taken as the engine says: at a press, or where it says
// hold, read at a press and taken by a hold or by its key pressed again (Press). Nothing here decides what it does.
export interface ZxRow {
  id: string; label: string; go: () => void;
  tone?: Tone; press?: Press; read?: () => void; shut?: string; chosen?: boolean; href?: string;
  // What it is, said under the rows when the keys or the hand are on it (its title where the words were its intent, a
  // card's sentence).
  say?: string;
}
// The question's depths, as the engine carries them where it does (OR-2223: RowDepths, by row id), read where they are
// and the label where they are not: typed here by what is read of them, so the Spectrum stands with or without them.
export type Depths = Record<string, { intent: string; title: string }> | undefined;
export class ZxRows {
  // The keys that take a row: 1 to 9, as many as are drawn.
  static readonly most = 9;
  // A row's words: its intent where the engine gives its depths, else its label; and what more there is to say of it.
  static words(id: string, label: string, depths: Depths): { label: string; say?: string } {
    const d = depths?.[id];
    if (!d) { return { label }; }
    return { label: d.intent, ...d.title !== d.intent ? { say: d.title } : {} };
  }
  // A mark's one colour: the first tone of what it bears (a cell has one ink).
  static tone(mark: Attested | undefined): Tone | undefined { return mark?.tone ?? undefined; }
  static held(row: ZxRow): boolean { return Presses.held(row.press); }
  // A row drawn: its number in inverse video, its cell, its words; lit where the keys are on it, filling while held.
  static Row({ row, n, lit, armed, onLight }: { row: ZxRow; n: number; lit: boolean; armed: boolean;
    onLight: () => void }) {
    const pressed = HeldPress.use(row.press, { read: () => { onLight(); row.read?.(); }, take: row.go });
    const inside = <>
      <span className="zx-key" aria-hidden="true">{n}</span>
      <i className={`row-mark zx-mark${row.tone ? ` tone-${row.tone}` : ''}`} aria-hidden="true" />
      <span className="zx-words">{row.chosen ? '* ' : ''}{row.label}</span>
      {row.shut && <span className="zx-shut">{` (${row.shut})`}</span>}
    </>;
    const cls = `zx-row${lit ? ' lit' : ''}${armed ? ' armed' : ''}${row.shut ? ' shut' : ''}`;
    if (row.href) {
      return <a className={cls} href={row.href} target="_blank" rel="noopener" data-row={row.id} data-n={n}
        onMouseEnter={onLight} onFocus={onLight}>{inside}</a>;
    }
    return <button type="button" className={cls} data-control="zx-row" data-row={row.id} data-n={n} onMouseEnter={onLight} onFocus={onLight}
      {...row.shut ? { 'aria-disabled': true } : pressed} {...row.say ? { title: row.say } : {}}>{inside}</button>;
  }
}
