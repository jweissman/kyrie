import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import type { ReactElement } from 'react';
import rows from '../../../web/lookbook/rows.generated.json';
import { Elements } from '../../../web/lookbook/elements';
import type { Frame } from '../../../src/creation/protocol';
import { ZxKeys } from '../../../web/reader/spectrum/zx-keys';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Interface › The menu's rows alike in both clients
// (the owner, 29 November: "Ideally very similar affordances carry across to the zx from the mono client, especially
// with regard to the menu action item style and behavior"; OR-3059): on the lookbook's frames, the engine's own answers
// (bin/kyrie lookbook), mono and the Spectrum draw the same rows in the same order with the same words: the four, then
// the engine's Something else… (never a More… of the client's own where the engine pages); each one indicator at its
// left, the Atlas's tone on it alone, the same tone in both; no digit drawn; and a held row armed by a press says what
// mono's does.
class Both {
  static readonly frames = (rows as unknown as { frames: Record<string, Frame> }).frames;
  static mono(frame: Frame) {
    return Both.read(renderToStaticMarkup(Elements.four(frame) as ReactElement), /choice-row/);
  }
  static spec(frame: Frame) {
    return Both.read(renderToStaticMarkup(Elements.zxRows(frame) as ReactElement), /zx-row/);
  }
  // Each row's words, its marks' tones and how many marks it has.
  static read(html: string, row: RegExp): { words: string; tone: string; marks: number }[] {
    return [...html.matchAll(/<button([^>]*)>([\s\S]*?)<\/button>/g)].filter(m => row.test(m[1]!)).map(m => {
      const marks = [...m[2]!.matchAll(/<i class="[^"]*row-mark[^"]*"[^>]*>/g)].map(x => x[0]);
      const tone = /tone-(\w+)/.exec(marks.join(' '))?.[1] ?? /--prism:var\(--tone-(\w+)\)/.exec(marks.join(' '))?.[1] ?? '';
      const words = (/<span class="(?:n row-label|zx-words)"[^>]*>([^<]*)</.exec(m[2]!)?.[1] ?? '').trim();
      return { words, tone, marks: marks.length };
    });
  }
}
describe('Interface › The menu\'s rows alike in both clients', () => {
  it('draws the same rows in the same order, with the same words and tones, on the lookbook\'s frames', () => {
    for (const name of ['scene', 'followed']) {
      const frame = Both.frames[name]!, mono = Both.mono(frame), spec = Both.spec(frame);
      expect(mono.length).toBeGreaterThan(2);
      expect(spec.map(r => r.words)).toEqual(mono.map(r => r.words));
      expect(spec.map(r => r.tone)).toEqual(mono.map(r => r.tone));
      // The four at most, then the engine's own way on.
      expect(spec.length).toBeLessThanOrEqual(5);
      expect(spec.at(-1)!.words).toBe('Something else…');
      // One indicator a row, in both; no digit drawn.
      expect([...mono, ...spec].every(r => r.marks === 1)).toBe(true);
      expect(spec.some(r => /^\d/.test(r.words))).toBe(false);
    }
  });
  it('says what mono says of a held row once a press has armed it', () => {
    const mono = readFileSync(join(import.meta.dir, '../../../web/reader/creation/take-row.tsx'), 'utf8');
    expect(mono).toContain(`'${ZxKeys.armed.replace(/\.$/, '')}'`);
  });
});
