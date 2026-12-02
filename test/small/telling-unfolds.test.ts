import { describe, expect, it } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

// No raw unfold in the telling (OR-71; the owner, 17 November late: "More of the place…" is no act, a web page's
// details and summary, and "should be forbidden", worst on a phone). Held as a census of the page's source: "More of
// the place" is nowhere in the engine or the page (the perception lens and Look tell the place whole), and the page
// draws no disclosure element at all: its count only falls, and it is none. The last went on 1 December (OR-2081,
// the lead's call: the 17 November "should be forbidden" over ruling 1 of 16 November, and the page invents no
// controls). The dice's How it fell in a fight, the prologue and a talk, and the place's dice toggle, are gone: the
// dice are a look's, the engine's, and its log's (the fight's log, blow by blow; the Book's Story). The journey's legs
// (The way here…) are the journey's own part of the telling, drawn as it went; the route card's The way is told
// whole on the card. A talk's Said before… went first.
const web = join(import.meta.dir, '../../web/reader'), src = join(import.meta.dir, '../../src');
const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory()
  ? files(join(dir, e.name)) : /\.(tsx?|css|html)$/.test(e.name) ? [join(dir, e.name)] : []);
const kept: Record<string, number> = {};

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
