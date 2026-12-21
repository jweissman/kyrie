import { RunnerEnding } from '../../src/cli/runner-ending';
import { RowDepth } from '../../src/frame/row-depth';
import { describe, expect, it } from 'bun:test';
import type { ReaderApp } from '../../web/reader/reader-app';
import type { Frame } from '../../src/creation/protocol';
import { EndingPage } from '../../src/presentation/ending-page';
import { ZxPages } from '../../web/reader/spectrum/zx-pages';

// The end of a life is an engine page every client draws (OR-2416): how it ended, who they were, what they did, who
// fell with them, and its rows, the painted page's and the Spectrum's the same; the Spectrum draws it itself, never
// leaving it to the painted page. Setting-independent: a frame of its own.
const frame = (memorial: boolean) => ({ ending: { title: 'Fallen in the cellar', lines: ['The rats had the better.'],
  ...memorial ? { memorial: { country: 'x' } } : {} },
screen: { place: { id: 'cellar', name: 'the cellar' }, running: false, done: ['Lit the lamp.'], deeds: [{ text: 'Paid the debt.' }],
  party: [{ id: 'p1', name: 'Wenna', line: 'A human warrior', level: 2 }, { id: 'p2', name: 'Bran', line: 'An elf ranger',
    level: 1 }] } }) as unknown as Frame;
describe('the end of a life', () => {
  it('is the engine\'s page, its rows the two things that can be done', () => {
    const e = EndingPage.of(frame(true));
    expect(e).toMatchObject({ title: 'Fallen in the cellar', who: 'Wenna', what: 'A human warrior, level 2',
      lines: ['The rats had the better.'], did: ['Lit the lamp.', 'Paid the debt.'],
      fellows: 'With you: Bran, An elf ranger.' });
    expect(e.rows[0]!.label).toBe(RunnerEnding.again.label);
    expect(e.rows[0]!.label.length).toBeLessThanOrEqual(RowDepth.width);
    expect(e.rows.map(r => r.id)).toEqual([EndingPage.again, EndingPage.title]);
    expect(EndingPage.of(frame(false)).rows.map(r => r.label)).toEqual(['Back to the title']);
  });
  it('is drawn by the Spectrum as a page of its own, its rows the engine\'s', () => {
    const app = { state: { phase: 'play', frame: frame(true), view: 'here', open: [] },
      opening: { again: () => undefined, title: () => undefined }, props: { query: new URLSearchParams() },
      menu: { choices: [], sections: [] } } as unknown as ReaderApp;
    const parts = ZxPages.ending(app);
    expect(parts.rows.map(r => [r.id, r.label])).toEqual(EndingPage.of(frame(true)).rows.map(r => [r.id, r.label]));
    expect(parts.title).toBe('Wenna');
    expect(parts.lines.map(l => l.text)).toContain('The rats had the better.');
  });
});
