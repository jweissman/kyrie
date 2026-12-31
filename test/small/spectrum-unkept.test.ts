import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { ReaderApp } from '../../web/reader/reader-app';
import { PlayCensus } from '../../src/presentation/play-census';
import { Notices } from '../../web/reader/notices';
import { Toast } from '../../web/reader/toast';
import { ReaderKeys } from '../../web/reader/reader-keys';
import { Spectrum } from '../../web/reader/spectrum/spectrum';
import { ZxConsole } from '../../web/reader/spectrum/zx-console';
import { ZxGrids } from '../../web/reader/spectrum/zx-grid';
import { ZxPages } from '../../web/reader/spectrum/zx-pages';
import { ZxScreen, type ZxParts } from '../../web/reader/spectrum/zx-screen';
import { ZxTold } from '../../web/reader/spectrum/zx-told';

// A game that can no longer be kept says so in the Spectrum too, with the save to take instead (OR-11910): the painted
// page had its notice, and the site's own dress nothing, so that a player went on with a life that was being lost. In
// the box over the rows, and in the console line on every page of play, the fight's among them; nothing lies over the
// words (DR-027). And the keys asked for with ? are a page (OR-11911), where nothing had been drawn.
class Unkept {
  static app(state: Record<string, unknown>): ReaderApp {
    return { state: { phase: 'play', ...state }, download: Unkept.saved, back: Unkept.saved } as unknown as ReaderApp;
  }
  static written(words: string): string { return renderToStaticMarkup(createElement('i', undefined, words)).slice(3, -4); }
  static saved(this: void) { /* the save taken, here nothing */ }
  static drawn(parts: Partial<ZxParts>, state: Record<string, unknown>): string {
    const was = ZxGrids.now;
    ZxGrids.now = () => ZxGrids.of(1280, 800, 1);
    try {
      const value = Spectrum.warned(Unkept.app(state));
      return renderToStaticMarkup(createElement(ZxConsole.Warned.Provider, { value },
        createElement(ZxScreen.View, { parts: { kind: 'scene', id: 'p', lines: [], rows: [], ...parts } })));
    } finally { ZxGrids.now = was; }
  }
}

describe('a game that can no longer be kept, in the Spectrum', () => {
  it('is said in the box over the rows, with the painted notice\'s words, and its one control', () => {
    const html = Unkept.drawn({}, { unkept: true });
    expect(html).toContain(`data-id="unkept" role="alert">${Notices.full}<`);
    expect(html.indexOf('data-id="unkept"')).toBeLessThan(html.indexOf('zx-rows'));
    expect(html).toMatch(/data-action="download"[^>]*>DOWNLOAD A SAVE</);
    expect(Unkept.drawn({}, { unkept: 'The world could not be written.' })).toContain('The world could not be written.');
  });
  it('keeps its control in the console line in a fight, whose box is divided', () => {
    const html = Unkept.drawn({ kind: 'fight', field: { foes: [], log: [] } }, { unkept: true });
    expect(html).toMatch(/data-action="download"[^>]*>DOWNLOAD A SAVE</);
  });
  it('says nothing while it is kept, nor before play', () => {
    expect(Unkept.drawn({}, {})).not.toMatch(/unkept|download/);
    expect(Spectrum.warned(Unkept.app({ unkept: true, phase: 'title' }))).toEqual([]);
  });
  it('gives the save to take, by the page\'s own act', () => {
    const app = Unkept.app({ unkept: true });
    expect(Spectrum.warned(app)[0]!.act!.go).toBe(app.download);
  });
  // They had floated over the words with a cross of their own, and the page said the first of them besides (DR-027,
  // DR-631).
  it('says once, in the page, what the engine refused and that it has stopped answering, and floats nothing', () => {
    const error = PlayCensus.cannot, times = (html: string, words: string) => html.split(`>${Unkept.written(words)}<`).length - 1;
    const field = { foes: [], log: [] };
    for (const [at, state] of [['scene', { error }], ['fight', { error }], ['page', { phase: 'loading', error }]] as const) {
      const html = Unkept.drawn(at === 'fight' ? { kind: at, field } : { kind: at }, state);
      expect([at, times(html, error), html.includes('dismiss')]).toEqual([at, 1, false]);
    }
    expect(Unkept.drawn({}, { error })).toContain(`data-id="error" role="alert">${Unkept.written(error)}<`);
    const stalled = Unkept.drawn({ kind: 'fight', field }, { error, stalled: { why: 'silent' } });
    expect([times(stalled, Toast.stalled.said), times(stalled, error)]).toEqual([1, 0]);
    expect(stalled).toMatch(/data-action="begin-again"[^>]*>BEGIN AGAIN</);
    expect(readFileSync('web/reader/spectrum/spectrum.tsx', 'utf8')).not.toContain('<Toast');
  });
  it('draws the keys asked for as a page with its way back, its own and those of the page\'s it lets through', () => {
    const app = Unkept.app({ help: true }), page = ZxPages.keys(app), said = page.lines.map(l => l.text);
    for (const k of ['ENTER: do it', 'M: sound', 'I: what you carry', 'C: the company', 'H: the story so far']) {
      expect(said).toContain(k);
    }
    expect(said.filter(t => t.startsWith('M:'))).toEqual(['M: sound']);
    expect(said).toContain('W: the map');
    expect([page.back, page.rows.map(r => r.label)]).toEqual([app.back, ['Back']]);
  });
  // M had turned the sound off and raised the map at once; G, L and Z took up lenses the Spectrum does not draw.
  it('gives each letter the one thing its page of keys says, and the rest nothing (OR-11918)', () => {
    const shown: string[] = [], app = { state: { phase: 'play', options: {} }, show: (view: string) => shown.push(view),
      explore: (part: string) => shown.push(part) } as unknown as ReaderApp;
    const keys = new ReaderKeys(app);
    expect(['w', 'c', 'j', 'h'].map(k => keys.letter(k))).toEqual([true, true, true, true]);
    expect(['m', 'g', 'l', 'z', 'f', 'e'].map(k => keys.letter(k))).toEqual(Array(6).fill(false));
    expect(shown).toEqual(['map', 'company', 'journal', 'story']);
  });
  it('reads by the keys what is told past the words shown (OR-11919)', () => {
    const was = globalThis.document, el = { scrollHeight: 900, clientHeight: 300, scrollTop: 600 };
    globalThis.document = { querySelector: () => el } as unknown as Document;
    try {
      expect([ZxTold.turn(-1), el.scrollTop]).toEqual([true, 342]);
      expect([ZxTold.turn(1), el.scrollTop]).toEqual([true, 600]);
    } finally { globalThis.document = was; }
  });
});
