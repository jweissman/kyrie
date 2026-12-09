import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';

// The resting scene's rows free on the painting, the telling on its black square (the owner, 11 December, OR-8196:
// "get them free, they're the lifeblood"); and a phone's frame, the rail at the top of the safe zone, the four at its
// foot (OR-8197). Held on rest.css as written; the contact sheets at 1280, 820 and 390 were looked at (rest-1219,
// 0 lines below AA over the kept and hour walks).
const css = readFileSync('web/reader/rest.css', 'utf8');
const rule = (selector: string) => {
  const at = css.lastIndexOf(selector);
  return at < 0 ? '' : css.slice(at, css.indexOf('}', at) + 1);
};
describe('the resting scene\'s rows, and a phone\'s frame', () => {
  it('lays no box under the panel, a solid ground under the telling, and its fade in its own black', () => {
    expect(rule('.world-body > .focus.focus { background: none; }')).toContain('background: none');
    expect(rule('.focus .told-col { box-sizing: border-box;')).toContain('background: var(--ground)');
    expect(rule('.focus [data-slot="menu"] { margin-top')).toContain('background: none');
    expect(css).toMatch(/\.told-col:is\(\[data-more\], \[data-above\]\) \{\s*mask-image: none/);
  });
  it('sets each row on a faint ground of its own, the painting between them', () => {
    const faint = /\[data-slot="menu"\]\s*\.choice-row\.choice-row:not\(\.shut[^{]*\{\s*background-color: color-mix\(/;
    expect(css).toMatch(faint);
    expect(css).toContain('background-color: color-mix(in oklab, var(--ground) 74%, transparent); }');
  });
  it('puts a phone\'s rail at the top of the safe zone and the four at its foot', () => {
    const phone = css.slice(css.lastIndexOf('A phone\'s frame (the owner, 11 December, OR-8197'));
    expect(phone).toContain('.scene-rail { top: var(--safe-t); bottom: auto; right: var(--safe-x); }');
    expect(phone).toContain('> .focus { padding-bottom: var(--safe-b); }');
  });
});
