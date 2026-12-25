import { describe, expect, it } from 'bun:test';
import { Glob } from 'bun';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// The cheapest rung for a class of the iPad hang (OR-9660, OR-9662): an array spread as the arguments of one call
// (push(...x), Math.max(...x), String.fromCharCode(...x), f.apply(null, x)) puts every element on the stack at once,
// and an engine worker's stack is small: 500 KB in Chromium (Blink's kWorkerMaxStackSize), 512 KB on iPadOS (WebKit's
// worker thread, the platform's default), less JavaScriptCore's 128 KB reserve. OR-9640 was 72,630 distances spread
// into one call; OR-5351 a save's 98,304 bytes. Headless, with a process's 8 MB stack, neither failed. Counted here in
// src/, web/ and packages/, the count held by a ratchet that only falls: an array that may grow with the world is
// folded or pushed one at a time (Ledger's commitments; a land's heights, hollows, borders and zones and the regions'
// nearest cells; SaveCodec's runs, a quarter of what they were). Lower the ceiling as one goes; never raise it.
class Spreads {
  static readonly ceiling: Record<string, number> = { '.push': 222, '.splice': 4, '.unshift': 1, 'Math.max': 59,
    'Math.min': 36, 'String.fromCharCode': 1 };
  static readonly roots = ['src', 'web', 'packages'];
  static readonly calls =
    /(\.push|\.unshift|\.splice|Math\.max|Math\.min|String\.fromCharCode|String\.fromCodePoint)\(/g;
  static readonly applied = /\.apply\((null|undefined|this|Math|String|Array\.prototype)\s*,/g;
  // The calls with an argument spread, by their form.
  static counted(text: string): Record<string, number> {
    const out: Record<string, number> = {};
    for (const m of text.matchAll(Spreads.calls)) {
      if (Spreads.spread(text, m.index + m[0].length)) { out[m[1]!] = (out[m[1]!] ?? 0) + 1; }
    }
    const applied = [...text.matchAll(Spreads.applied)].length;
    if (applied) { out['.apply'] = applied; }
    return out;
  }
  // Whether the call's own arguments (not a call nested in them) hold a spread.
  static spread(text: string, from: number): boolean {
    let depth = 0;
    for (let i = from; i < text.length; i++) {
      const c = text[i];
      if (c === '(' || c === '[' || c === '{') { depth++; } else if (c === ')' || c === ']' || c === '}') {
        if (depth === 0) { return false; }
        depth--;
      } else if (depth === 0 && c === '.' && text.startsWith('...', i)) { return true; }
    }
    return false;
  }
  static all(): Record<string, number> {
    const root = join(import.meta.dir, '../..'), total: Record<string, number> = {};
    for (const dir of Spreads.roots) {
      for (const f of new Glob(`${dir}/**/*.{ts,tsx}`).scanSync(root)) {
        if (f.includes('node_modules') || f.endsWith('.d.ts')) { continue; }
        const counted = Spreads.counted(readFileSync(join(root, f), 'utf8'));
        for (const [k, n] of Object.entries(counted)) { total[k] = (total[k] ?? 0) + n; }
      }
    }
    return total;
  }
}
describe('arrays spread as the arguments of one call', () => {
  const total = Spreads.all();
  it('are no more than they were (23 December, OR-9662), by form', () => {
    expect(total).toEqual(Spreads.ceiling);
  });
});
