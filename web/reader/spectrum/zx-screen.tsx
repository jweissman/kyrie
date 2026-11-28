import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Tone } from '../../../src/presentation/emphasis';
import { PageFrame } from '../page-frame';
import { ZxPainting } from './zx-painting';
import { ZxRows, type ZxRow } from './zx-rows';

// The Spectrum's one frame (OR-2222; the owner, 28 November: "basically 3-5 view templates, just rendering the content,
// image, narration and options"): on black paper inside its border, a status line (where, and the diamond), the
// picture where there is one, the words in plain boxes, the rows numbered 1 to 9, what the row the keys are on is,
// and a line of the keys. Every template (scene, talk, fight, page, book) is these parts filled from the engine's rows;
// the frame lays them out the same at every size, and keeps nothing but which row is lit and which held row is armed.
// Keys: a digit takes its row (a held row's first press reads it and arms it, the second takes it: Press); the arrows,
// or Q and A, move the light, and Enter or Space take the lit row as its digit would; Escape goes back; D says what the
// diamond holds. They are the frame's alone while it is up: nothing under it hears them.
export interface ZxLine { text: string; kind?: string }
export type ZxKind = 'scene' | 'talk' | 'fight' | 'page' | 'book';
export interface ZxParts {
  kind: ZxKind;
  // What the screen is: its light and its armed row are let go when this changes.
  id: string;
  picture?: { src: string; focus?: number };
  head?: string[]; diamond?: { tone?: Tone; words: string[] };
  title?: string; lines: ZxLine[]; rows: ZxRow[];
  // The row lit as the screen comes, if any; something under way; what stands under the rows (a name being written).
  lit?: number; busy?: string; under?: ReactNode;
  back?: () => void;
}
export class ZxScreen {
  static View({ parts }: { parts: ZxParts }) {
    return <ZxScreen.Keyed key={parts.id} parts={parts} />;
  }
  private static Keyed({ parts }: { parts: ZxParts }) {
    const [lit, light] = useState(parts.lit ?? -1), [armed, arm] = useState<string>(), [said, say] = useState<string>();
    const latest = useRef({ parts, lit, armed });
    latest.current = { parts, lit, armed };
    useEffect(() => ZxScreen.keys(latest, { light, arm, say }), []);
    const rows = parts.rows.slice(0, ZxRows.most), shown = lit >= 0 ? rows[lit]?.say : undefined;
    return <div className={`zx zx-${parts.kind}${parts.picture ? ' pictured' : ''}`} id="page" data-page={parts.kind}
      data-template={parts.kind} aria-busy={parts.busy ? true : undefined}>
      <div className="zx-paper">
        <header className="zx-head" {...PageFrame.slot('header')}>
          <span className="zx-where">{(parts.head ?? []).join(' · ')}</span>
          {parts.diamond && <button type="button" className={`rail-mark zx-diamond${parts.diamond.tone
            ? ` tone-${parts.diamond.tone}` : ' dim'}`} data-action="diamond" aria-label={parts.diamond.words.length
            ? `What stands out here: ${parts.diamond.words.join('; ')}` : 'Nothing stands out here'}
          onClick={() => say(ZxScreen.why(parts))}>{'◆'}</button>}
        </header>
        {parts.picture && <ZxPainting.View src={parts.picture.src} {...parts.picture.focus !== undefined
          ? { focus: parts.picture.focus } : {}} />}
        <div className="zx-text" {...PageFrame.slot('narrative')}>
          {parts.title && <h1 className="zx-title">{parts.title}</h1>}
          {parts.lines.map((l, i) => <p key={i} className={`zx-line${l.kind ? ` zx-k-${l.kind}` : ''}`}>{l.text}</p>)}
          {parts.busy && <p className="zx-busy" role="status">{parts.busy}</p>}
        </div>
        <ol className="zx-rows" {...PageFrame.slot('menu')} aria-label="What you can do">
          {rows.map((row, i) => <li key={row.id}><ZxRows.Row row={row} n={i + 1} lit={lit === i} armed={armed === row.id}
            onLight={() => light(i)} /></li>)}
        </ol>
        {parts.under}
        <p className="zx-said" aria-live="polite">{said ?? shown ?? ''}</p>
        <p className="zx-foot">{ZxScreen.foot(parts)}</p>
      </div>
    </div>;
  }
  // What the diamond holds, as the engine says it, in a line.
  static why(parts: ZxParts): string {
    const words = parts.diamond?.words ?? [];
    return words.length ? `Here: ${words.join('; ')}.` : 'Nothing stands out here.';
  }
  static foot(parts: ZxParts): string {
    const n = Math.min(parts.rows.length, ZxRows.most);
    return [n > 1 ? `1-${n} choose` : n ? '1 chooses' : '', parts.back ? 'ESC back' : '', parts.diamond ? 'D why' : ''].filter(Boolean).join('  ');
  }
  // The frame's keys, on the window before anything under it, for as long as the screen is up.
  private static keys(latest: { current: { parts: ZxParts; lit: number; armed?: string } }, set: {
    light: (n: number) => void; arm: (id?: string) => void; say: (s?: string) => void }): () => void {
    const press = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) { return; }
      if ((e.target as HTMLElement | null)?.closest?.('input, textarea')) {
        if (e.key === 'Escape') { (e.target as HTMLElement).blur(); }
        return;
      }
      const handled = e.repeat ? /^(Enter| |[1-9])$/.test(e.key) : ZxScreen.key(e.key, latest.current, set);
      if (handled) { e.preventDefault(); e.stopImmediatePropagation(); }
    };
    window.addEventListener('keydown', press, true);
    return () => window.removeEventListener('keydown', press, true);
  }
  private static key(key: string, now: { parts: ZxParts; lit: number; armed?: string }, set: {
    light: (n: number) => void; arm: (id?: string) => void; say: (s?: string) => void }): boolean {
    const rows = now.parts.rows.slice(0, ZxRows.most), n = /^[1-9]$/.test(key) ? Number(key) - 1
      : key === 'Enter' || key === ' ' ? now.lit : -2;
    if (n >= -1) {
      const row = rows[n];
      if (!row || row.shut || now.parts.busy) { return true; }
      if (ZxRows.held(row) && now.armed !== row.id) {
        set.light(n); set.arm(row.id); row.read?.();
        set.say(`${row.say ?? row.label} (${n + 1} again, or hold, to take it)`);
        return true;
      }
      set.arm(undefined); row.go();
      return true;
    }
    const step = /^(ArrowDown|a|A)$/.test(key) ? 1 : /^(ArrowUp|q|Q)$/.test(key) ? -1 : 0;
    if (step && rows.length) {
      set.light(now.lit < 0 ? (step > 0 ? 0 : rows.length - 1) : (now.lit + step + rows.length) % rows.length);
      set.say(undefined);
      return true;
    }
    if (key === 'Escape' && now.parts.back) { now.parts.back(); return true; }
    if ((key === 'd' || key === 'D') && now.parts.diamond) { set.say(ZxScreen.why(now.parts)); return true; }
    return /^[1-9]$/.test(key);
  }
}
