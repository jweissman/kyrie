import { describe, expect, it } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// Every instrument targets an engine row and commits its command (OR-7200; the owner, 2 December: "an instrument
// never offers a gameplay action without a corresponding authoritative row"). The creation's instruments (the sky,
// the callings' wheel, the figures, the draw, the cards) take their targets from the step's cards
// (ComposedOptions.of) and commit by the step's choice; the page's rows by the engine's commands. What the page still
// writes a command of its own for is counted here, file by file, and may only fall: the map's ways across country
// (MapView.step, across and toward, the `travel:` commands it composes where the engine's MapRows has no row: OR-7610)
// and the opening's Esc straight on (PrologueStage.done, `focus:place`: OR-7611). A new one fails here.
const kept: Record<string, number> = { 'web/reader/map-view.tsx': 3, 'web/reader/stage/prologue-stage.tsx': 1 };
// A command the page composes: a choice's command written as a literal or template, or an act sent by one.
const composed = /command:\s*[`'"]|\.act\(\s*`/g;
const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap(e =>
  e.isDirectory() ? files(join(dir, e.name)) : /\.tsx?$/.test(e.name) ? [join(dir, e.name)] : []);
describe('the page\'s instruments and rows', () => {
  it('compose no command the engine did not give, beyond the counted few', () => {
    const now: Record<string, number> = {};
    for (const f of files('web/reader')) {
      const n = readFileSync(f, 'utf8').match(composed)?.length ?? 0;
      if (n) { now[f] = n; }
    }
    expect(now).toEqual(kept);
  });
});
