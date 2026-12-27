import { describe, expect, it } from 'bun:test';
import { Glob } from 'bun';
import { readFileSync } from 'node:fs';

// A speech is closed once, where it ends. Twelve of the circus's were shortened by taking out the words between two
// quotations ("'…it'll come out right.' She lets go. 'That's the fortune.…'"), and what was left closed the speech in
// its middle: the rest of it stood as the page's own words, with a stray mark at the end (batch-1227; found by the
// consequence census, which read "Here's the free part" as somebody set free).
const opens = /[\s(—*-]/, closes = /[.,!?—…:;-]/, after = /[\s)—*,.;:]/;
const stray = (text: string): string | undefined => {
  let open = false;
  for (let i = text.indexOf('\''); i >= 0; i = text.indexOf('\'', i + 1)) {
    const a = text[i - 1] ?? ' ', b = text[i + 1] ?? ' ';
    if (opens.test(a) && (!/\s/.test(b) || text[i + 2] === '…')) { open = true; continue; }
    if (closes.test(a) && after.test(b)) {
      if (!open) { return text.slice(Math.max(0, i - 60), i + 1); }
      open = false;
    }
  }
  return undefined;
};
describe('what is said', () => {
  it('is never closed where it was not begun', () => {
    expect(stray('\'You\'ll go far.\' That\'s the fortune. Mind the horse.\'')).toBe('\'You\'ll go far.\' That\'s the fortune. Mind the horse.\'');
    expect(stray('\'You\'ll go far.\' She lets go. \'Mind the horses\' heels.\'')).toBeUndefined();
    const found = [...new Glob('data/**/*.{kyr,kyrt}').scanSync('.')].flatMap(file => {
      const text = readFileSync(file, 'utf8').replace(/^\s*\/\/.*$/gm, '');
      return [...text.matchAll(/"((?:[^"\\\n]|\\.)*)"/g)].flatMap(m => stray(m[1]!) ?? []).map(s => `${file}: ${s}`);
    });
    expect(found).toEqual([]);
  });
});
