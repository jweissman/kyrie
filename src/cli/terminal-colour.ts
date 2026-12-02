import { Emphasis } from '../presentation/emphasis';
import { Signs } from '../presentation/signs';
import type { Icon } from '../presentation/indicator';
import type { Attested } from '../presentation/attest';
import type { Signed } from './terminal-signs';

export type Depth = 'true' | '256' | 'none';
// What a terminal can show: its colour, and whether it has unicode (else each sign's plain character).
export interface Shows { depth: Depth; unicode: boolean }

// The atlas in a terminal, as the page draws it: an act's mark is the engine's (Fold.mark over the leaves its question
// holds for the row, TerminalMarks), its colour one pip at its left edge, in the page's one table of tones (Emphasis),
// and what it is besides at most two icons after its words. They are drawn in true colour where the terminal shows
// it, and in the 256-colour cube where it shows that. Where it shows none (a pipe, NO_COLOR), what it is chosen or so
// is said by its words instead (Attested.said), so colour is never the only cue.
// Nothing else is coloured: a person, a way or a heading has no tone of its own (the owner, 14 November: TM-03).
export class TerminalColour {
  static depth(env: Record<string, string | undefined> = process.env, tty = !!process.stdout.isTTY): Depth {
    if (env.NO_COLOR !== undefined || (!tty && !env.FORCE_COLOR)) { return 'none'; }
    return /truecolor|24bit/i.test(env.COLORTERM ?? '') ? 'true' : /256/.test(env.TERM ?? '') || env.FORCE_COLOR ? '256'
      : 'none';
  }
  // Unicode unless the locale says otherwise, or KYRIE_ASCII asks for the plain signs.
  static unicode(env: Record<string, string | undefined> = process.env): boolean {
    const locale = env.LC_ALL || env.LC_CTYPE || env.LANG;
    return env.KYRIE_ASCII === undefined && (!locale || /utf-?8/i.test(locale));
  }
  static shows(env: Record<string, string | undefined> = process.env, tty = !!process.stdout.isTTY): Shows {
    return { depth: this.depth(env, tty), unicode: this.unicode(env) };
  }
  static paint(tone: string, text: string, depth: Depth): string {
    const rgb = Emphasis.rgb[tone];
    if (!rgb) { throw new Error(`No tone ${tone} in the setting's Atlas`); }
    const [r, g, b] = rgb;
    if (depth === 'true') { return `\x1b[38;2;${r};${g};${b}m${text}\x1b[0m`; }
    if (depth === '256') { return `\x1b[38;5;${this.cube(r, g, b)}m${text}\x1b[0m`; }
    return text;
  }
  // A mark in the Atlas's shade for it (Emphasis.shades: a sure line's deep blue), as a tone is drawn; where the Atlas
  // gives none, in the dim ink.
  static shaded(marks: string, text: string, depth: Depth): string {
    const shade = Emphasis.shades[marks];
    if (!shade) { return this.ink('dim', text, depth); }
    const [r, g, b] = shade.rgb;
    if (depth === 'true') { return `\x1b[38;2;${r};${g};${b}m${text}\x1b[39m`; }
    if (depth === '256') { return `\x1b[38;5;${this.cube(r, g, b)}m${text}\x1b[39m`; }
    return text;
  }
  // The stage's inks (web/reader/foundations.css): ivory for what is read first (a heading, the row in hand), dim for
  // what is said beside it, faint for rules. Two or three inks and the meaning tones, nothing else.
  static readonly inks = { ivory: [236, 230, 217], dim: [165, 159, 148], faint: [110, 106, 98] } as const;
  static ink(ink: keyof typeof TerminalColour.inks, text: string, depth: Depth): string {
    const [r, g, b] = this.inks[ink];
    if (depth === 'true') { return `\x1b[38;2;${r};${g};${b}m${text}\x1b[39m`; }
    if (depth === '256') { return `\x1b[38;5;${this.cube(r, g, b)}m${text}\x1b[39m`; }
    return text;
  }
  // Weight and slant, where there is colour (what is said to the company is set in italics: the owner, 14 November).
  static bold(text: string, depth: Depth): string { return depth === 'none' ? text : `\x1b[1m${text}\x1b[22m`; }
  static italic(text: string, depth: Depth): string { return depth === 'none' ? text : `\x1b[3m${text}\x1b[23m`; }
  static dim(text: string, depth: Depth): string { return depth === 'none' ? text : `\x1b[2m${text}\x1b[22m`; }
  // The nearest of the 256-colour cube's 6 × 6 × 6.
  private static cube(r: number, g: number, b: number): number {
    return 16 + 36 * this.level(r) + 6 * this.level(g) + this.level(b);
  }
  private static level(v: number): number { return v < 48 ? 0 : v < 115 ? 1 : Math.min(5, Math.floor((v - 35) / 40)); }
  // The one cell at an act's left edge, from its mark as the engine's question folds it (Fold.mark): its colour's pip;
  // without colour, its colour's sign; perceived along a way and not here, faint; otherwise nothing. A companion is
  // said in words, never a pip (TP-03): its mark has no colour.
  static pip(mark: Attested | undefined, shows: Pick<Shows, 'depth' | 'unicode'>): string {
    const { depth, unicode } = shows;
    if (depth === 'none') { return mark?.aspect ? this.sign(Signs.aspect(mark.aspect), unicode) : ' '; }
    if (!mark?.tone) { return ' '; }
    const pip = this.paint(mark.tone, '▌', depth);
    return mark.faint ? this.dim(pip, depth) : pip;
  }
  static sign(icon: Pick<Icon, 'sign' | 'plain'>, unicode: boolean): string { return unicode ? icon.sign : icon.plain; }
  // A choice drawn for a line-by-line terminal: its pip (or its words, without colour) before its number and words,
  // and after them its icons and what the page draws beside them in words (Signs): its minutes, what it risks, what is
  // perceived that way, as the frame's way says it. A way with nothing new is dim, or said so. Its mark is the engine's
  // (TerminalMarks): nothing here reckons what an act is from its aspects (TB-09, OR-2061).
  // spent: done here with nothing new to give (Spent, OR-6700): grey, and said so where nothing greys.
  static choice(n: number, label: string, { signed = {}, mark, spent }: { signed?: Signed; mark?: Attested;
    spent?: boolean }, depth: Depth): string {
    const after = [...signed.bearing ? [signed.bearing] : [], ...signed.tags ?? [],
      ...signed.perceived?.said ? [signed.perceived.said] : [],
      ...signed.idle && depth === 'none' ? [Signs.idle] : [], ...spent && depth === 'none' ? [Signs.spent] : []]
      .map(t => ` · ${t}`).join('');
    if (depth === 'none') {
      // What is only perceived along the way is said by the way's own words (after), not again.
      const words = mark && !mark.faint ? mark.said : [];
      return `${n}. ${label}${after}${words.length ? `  [${words.join(', ')}]` : ''}`;
    }
    const icons = (mark?.icons ?? []).map(i => ` ${i.sign}`).join('');
    const line = `${n}. ${label}${icons}${after}`;
    return `${this.pip(mark, { depth, unicode: true })}   ${spent ? this.ink('faint', line, depth)
      : signed.idle ? this.dim(line, depth) : line}`;
  }
}
