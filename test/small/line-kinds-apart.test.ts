import { describe, expect, it } from 'bun:test';
import { Glob } from 'bun';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// A line of the telling is drawn with its kind for its class (<p class="fight">, "opening", "you", "aim": Told,
// TalkStage), so a rule of the page's own whose subject is that class alone styles every such line too. The fight
// page's `.fight { height: var(--frame-h) … }` and, wide, its grid had set a fight's line on the place's page a word
// to a line ("Wenna hits the old buck rat.", 1 December, keeps2-1201), the opening pages' `.opening` gave an
// opening's line their padding and a frame's height, and the place's foot's `.aim` and `.you` made lines flex rows.
// Held as a census of the page's CSS: no rule's subject is a line kind's class alone, unless it is scoped to what it
// means (`:where(.page-frame)`, another class beside it) or is the line's own style (roll).
const kinds = ['you', 'speech', 'telling', 'event', 'change', 'fight', 'roll', 'opening', 'revelation', 'learned', 'aim',
  'tally'];
// The line's own: a roll's style wherever a roll line is drawn.
const own = new Set(['roll']);
const root = join(import.meta.dir, '../..');
const split = (list: string): string[] => {
  const out: string[] = []; let depth = 0, at = '';
  for (const ch of list) {
    if (ch === '(') { depth++; } else if (ch === ')') { depth--; }
    if (ch === ',' && depth === 0) { out.push(at); at = ''; } else { at += ch; }
  }
  return [...out, at];
};
// A selector with no ancestor (`:root` aside) whose one class is a line kind's, unscoped.
const bare = (selector: string): string | undefined => {
  const s = selector.trim().replace(/^:root\s+/, '');
  const m = /^\.([\w-]+)((?:[.:[](?:\([^)]*\)|[^\s>+~(])*)*)$/.exec(s);
  if (!m || !kinds.includes(m[1]!) || own.has(m[1]!)) { return undefined; }
  // What it is scoped by: another class of its own, :where or :not; what :has or :is asks of inside it is not scope.
  const rest = m[2]!.replace(new RegExp(`\\.${m[1]}(?![\\w-])`, 'g'), '').replace(/:(has|is)\([^)]*\)/g, '');
  return /\.[\w-]|:where\(|:not\(/.test(rest) ? undefined : s;
};

describe('the kinds of a line', () => {
  it('are styled by no rule of the page that means something else by the same class', () => {
    const found = [...new Glob('web/reader/**/*.css').scanSync(root)].sort().flatMap(file => {
      const css = readFileSync(join(root, file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
      return [...css.matchAll(/([^{}]+)\{/g)].flatMap(m => split(m[1]!))
        .filter(s => !s.trim().startsWith('@')).flatMap(s => bare(s) ?? []).map(s => `${file}: ${s}`);
    });
    expect(found).toEqual([]);
  });
  it('knows a bare rule from a scoped one', () => {
    expect(['.fight', '.fight.fight', '.fight:has(.side)', ':root .opening'].map(bare))
      .toEqual(['.fight', '.fight.fight', '.fight:has(.side)', '.opening']);
    expect(['.fight:where(.page-frame)', '.fight.theme-parchment', '.happened .fight', '.roll', '.fight-log p']
      .map(bare)).toEqual([undefined, undefined, undefined, undefined, undefined]);
  });
});
