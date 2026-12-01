import { describe, expect, it } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

// No raw unfold in the telling (OR-71; the owner, 17 November late: "More of the place…" is no act, a web page's
// details and summary, and "should be forbidden", worst on a phone). Held as a census of the page's source: "More of
// the place" is nowhere in the engine or the page (the perception lens and Look tell the place whole), and every
// disclosure element the page draws is one of those counted here, no new one anywhere. The count only falls: a
// disclosure taken out lowers it here. Those counted (re-checked 28 November) are OR-2081's: the dice's How it fell
// in a fight, the prologue and a talk (the owner's ruling 1 of 16 November had them a disclosure; whether it survives
// the 17 November "should be forbidden" is the owner's), the journey's legs (The way here…) and the route card's The
// way. A talk's Said before…, drawn for none since a conversation became one page (OR-149), is gone (1 December).
const web = join(import.meta.dir, '../../web/reader'), src = join(import.meta.dir, '../../src');
const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory()
  ? files(join(dir, e.name)) : /\.(tsx?|css|html)$/.test(e.name) ? [join(dir, e.name)] : []);
const kept: Record<string, number> = { 'route-card.tsx': 1, 'stage/fight-stage.tsx': 1, 'stage/glance.tsx': 1,
  'stage/prologue-stage.tsx': 1, 'stage/talk-stage.tsx': 1 };

describe('the telling', () => {
  it('has no "More of the place", in the engine or the page', () => {
    const said = [...files(web), ...files(src)].filter(f => /More of the place/.test(readFileSync(f, 'utf8')
      .replace(/^\s*\/\/.*$/gm, '')));
    expect(said.map(f => relative(join(import.meta.dir, '../..'), f))).toEqual([]);
  });
  it('draws no disclosure but those counted, and their count only falls', () => {
    const now = Object.fromEntries(files(web).flatMap(f => {
      const n = (readFileSync(f, 'utf8').match(/<details\b/g) ?? []).length;
      return n ? [[relative(web, f), n]] : [];
    }));
    expect(now).toEqual(kept);
  });
});
