import type { ZxParts } from './zx-screen';
import { ZxRows, type ZxRow } from './zx-rows';
import { ZxTold } from './zx-told';
import { CommitHold } from '../commit-hold';
import { PressTwice } from '../press-twice';

// The Spectrum's keys, on the window before anything under it, for as long as its screen is up: Q and A (or the arrows)
// move the light, Enter or Space take the lit row (a held row's first press reads it and arms it, the second takes it:
// Press), O and P (or left and right) turn the pages of a long list, Escape goes back, D says why the lit row is
// marked, whole, and pressed again puts it away; the digits 1 to 9 take a row of the page shown, unseen (no digit is
// drawn: the owner, 29 November). Nothing under the screen hears them. said: what a key has said under the rows, while
// it stands (ZxSaid).
export interface ZxNow {
  parts: ZxParts; rows: ZxRow[]; lit: number; armed?: string; pages: number; page: number; said?: string;
}
export interface ZxSet {
  light: (n: number) => void; arm: (id?: string) => void; say: (s?: string) => void; turn: (page: number) => void;
  // A held row taken by Enter again: committed as a hold commits it, then taken (ZxRows.Row, HeldPress).
  take: (id: string) => void;
}
export class ZxKeys {
  constructor(private readonly latest: { current: ZxNow }, private readonly set: ZxSet) {}
  static listen(latest: { current: ZxNow }, set: ZxSet): () => void {
    // A new screen: nothing on it has been read yet.
    PressTwice.clear();
    const keys = new ZxKeys(latest, set);
    window.addEventListener('keydown', keys, true);
    return keys.stop.bind(keys);
  }
  stop() { window.removeEventListener('keydown', this, true); }
  handleEvent(e: KeyboardEvent) {
    if (e.metaKey || e.ctrlKey || e.altKey) { return; }
    // An entry of the encyclopedia over the screen has them all (EncyclopediaOverlay).
    if (document.querySelector('.enc-overlay')) { return; }
    // The party's aside over the screen has the keys (ReaderKeys), and its own rows and the mark their own Enter.
    if (document.documentElement.dataset.aside === 'over'
      || ((e.key === 'Enter' || e.key === ' ') && (e.target as HTMLElement | null)?.closest?.('.aside, .zx-game, [data-action="download"]'))) { return; }
    if ((e.target as HTMLElement | null)?.closest?.('input, textarea')) {
      if (e.key === 'Escape') { (e.target as HTMLElement).blur(); }
      return;
    }
    const handled = e.repeat ? /^(Enter| |[1-9])$/.test(e.key) : ZxKeys.key(e.key, this.latest.current, this.set);
    if (handled) { e.preventDefault(); e.stopImmediatePropagation(); }
  }
  static key(key: string, now: ZxNow, set: ZxSet): boolean {
    const rows = now.rows.slice(0, ZxRows.most), n = /^[1-9]$/.test(key) ? Number(key) - 1
      : key === 'Enter' || key === ' ' ? now.lit : -2;
    if (n >= -1) { return ZxKeys.take(rows[n], n, now, set); }
    const step = /^(ArrowDown|a|A)$/.test(key) ? 1 : /^(ArrowUp|q|Q)$/.test(key) ? -1 : 0;
    if (step && rows.length) {
      set.light(now.lit < 0 ? (step > 0 ? 0 : rows.length - 1) : (now.lit + step + rows.length) % rows.length);
      set.say(undefined);
      return true;
    }
    // What is told above or below the words shown, read by the keys as by the wheel (OR-11919).
    if (key === 'PageUp' || key === 'PageDown') { return ZxTold.turn(key === 'PageDown' ? 1 : -1); }
    const page = /^(ArrowRight|p|P)$/.test(key) ? 1 : /^(ArrowLeft|o|O)$/.test(key) ? -1 : 0;
    if (page && now.pages > 1) { set.turn(now.page + page); set.light(0); set.say(undefined); return true; }
    if (key === 'Escape' && now.parts.back) { now.parts.back(); return true; }
    if (key === 'd' || key === 'D') {
      const why = ZxKeys.why(now.parts, now.rows[now.lit]);
      if (why) { set.say(now.said === why ? undefined : why); }
      return !!why || !!now.parts.diamond;
    }
    return /^[1-9]$/.test(key);
  }
  private static take(row: ZxRow | undefined, n: number, now: ZxNow, set: ZxSet): boolean {
    // Nothing is taken while the screen waits on the engine, or is held for a long press's answer (CommitHold).
    if (!row || row.shut || now.parts.busy || CommitHold.held) { return true; }
    if (ZxRows.held(row) && now.armed !== row.id) {
      ZxKeys.read(row, n, set); PressTwice.read(row.id); row.read?.();
      return true;
    }
    set.arm(undefined); set.light(n);
    if (ZxRows.held(row)) { set.take(row.id); } else { row.go(); }
    return true;
  }
  // A held row read, by the keys or the hand (OR-11208): lit, armed, and said, with how it is taken.
  static read(row: ZxRow, n: number, set: Pick<ZxSet, 'light' | 'arm' | 'say'>) {
    set.light(n); set.arm(row.id); set.say(ZxRows.again(row));
  }
  // What the key that asks why answers of the row lit: why it is marked, whole, in the engine's words (ZxRow.why), else
  // what the diamond holds; and nothing where there is neither, so that the key is not offered there (ZxScreen.foot).
  // It had said again the line that stood under the row already, and pressed twice seemed dead (careful-reader-v3-14,
  // P44, P45, P108; OR-12950); and before that "Nothing stands out here." (careful-reader-v3-11, P47, P111; v3-14,
  // P34). Not in a fight, whose line under the rows is two lines and no more.
  static why(parts: Pick<ZxParts, 'diamond' | 'field'>, lit?: Pick<ZxRow, 'why'>): string | undefined {
    return parts.field ? undefined : lit?.why ?? ZxKeys.held(parts);
  }
  // What the diamond holds, as the engine says it, in a line.
  static held(parts: Pick<ZxParts, 'diamond'>): string | undefined {
    const words = parts.diamond?.words ?? [];
    return words.length ? `Here: ${words.join('; ')}.` : undefined;
  }
}
