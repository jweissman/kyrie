import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { OptionsPage } from '../../web/reader/options-page';
import { PageActs } from '../../web/reader/page-acts';
import { ReaderKeys } from '../../web/reader/reader-keys';
import { ZxCreation } from '../../web/reader/spectrum/zx-creation';
import { ZxGrids } from '../../web/reader/spectrum/zx-grid';
import { ZxPages } from '../../web/reader/spectrum/zx-pages';
import { ZxScreen, type ZxParts } from '../../web/reader/spectrum/zx-screen';
import { CreationPages } from '../../src/creation/creation-pages';
import type { CreationStep } from '../../src/creation/creation-flow';
import { OpeningPages, type EnginePage, type OptionsAt, type OptionsSeen } from '../../src/creation/opening-pages';
import type { ReaderApp } from '../../web/reader/reader-app';

// The options page (OR-143, the owner's playtest of 20 November: "Too many similar items; no icons on grouping…
// Why is the handbook here at all? It seems chaotic"; OR-8546, OR-8548, their word of 13 December: "miserable" on mono
// and worse on the Spectrum, whose every option is to be seen at once, under one line or none, in a menu that floats a
// little over the foot): four rows at most (DR-267), each saying what is set now, each part of it a page of the
// engine's; and no page of the Spectrum's over four rows, whatever it lists. Since 25 December its first page has the
// crystal ball and Save and quit (OR-11377; the owner: they "belong under 'options'"), the settings a page of their
// own.
type At = OptionsAt | undefined;
const parts: At[] = [undefined, 'settings', 'page', 'dice', 'saves', 'more'];
const dressed = (render: 'painted' | 'spectrum') => ({ size: 'usual', rolls: 'shown', render }) as const;
const seen: OptionsSeen[] = [{}, { paused: true }, { paused: true, read: true },
  { read: true, local: true, paused: true }];
const every = (['painted', 'spectrum'] as const).flatMap(render => seen.flatMap(s => parts.map(at =>
  OpeningPages.options(dressed(render), { ...s, ...at ? { at } : {} }))));
const said = (p: EnginePage) => p.rows.map(r => [r.label, r.aside].filter(Boolean).join(': '));
const app = (render: 'painted' | 'spectrum', state: object = {}) => {
  const did: string[] = [];
  return { did, state: { phase: 'options', options: dressed(render), ...state }, props: { query: new URLSearchParams() },
    setState(s: object) { Object.assign((this as unknown as { state: object }).state, s); },
    opening: { title: () => { did.push('title'); }, kept: () => undefined, begin: () => undefined } } as unknown as
    ReaderApp & { did: string[] };
};
const rows = (parts: ZxParts) => [...renderToStaticMarkup(createElement(ZxScreen.View, { parts }))
  .matchAll(/data-row="([\w:.-]+)"/g)].map(m => m[1]!);
describe('the options page', () => {
  it('is four rows at most on every page of it, in both dresses, each setting said as it is now on the settings\' own', () => {
    expect(every.filter(p => p.rows.length > 4).map(p => p.rows.map(r => r.id))).toEqual([]);
    expect(said(OpeningPages.options(dressed('painted'), { at: 'settings' }))).toEqual(['Page: Mono, usual letters',
      'Dice: Told: what was rolled, and against what', 'Open a save file', 'Back']);
    expect(said(OpeningPages.options(dressed('spectrum'), { paused: true, at: 'settings' }))).toEqual([
      'Page: Spec, usual letters, colour by the world', 'Dice and sound: Dice told, sound on, music off',
      'Saves', 'Back']);
    // Every setting offered stands on a page a press away, and every row of every page says what it is for.
    const set = (render: 'painted' | 'spectrum') => new Set((['page', 'dice', 'saves'] as const).flatMap(at =>
      OpeningPages.options(dressed(render), { at }).rows.flatMap(r => OpeningPages.setting(r)?.key ?? [])));
    expect([...set('painted')]).toEqual(['render', 'size', 'rolls']);
    expect([...set('spectrum')]).toEqual(['render', 'size', 'colour', 'rolls', 'sound', 'music']);
    const saves = (s: OptionsSeen) => OpeningPages.options(dressed('painted'), s).rows.map(r => r.id);
    // The encyclopedia once it is earned, and only then (OR-1243); no handbooks, which are an author's.
    expect(saves({ at: 'saves' })).toEqual(['load-file', 'back']);
    expect(saves({ at: 'saves', paused: true, read: true })).toEqual(['load-file', 'export', 'encyclopedia', 'back']);
    // A game paused is downloaded here, no longer from the character sheet (OR-8545); before play there is none.
    expect(saves({ at: 'saves', paused: true })).toEqual(['load-file', 'export', 'back']);
    const all = { paused: true, read: true, local: true };
    expect(saves({ at: 'saves', ...all })).toEqual(['load-file', 'export', 'options:more', 'back']);
    expect(saves({ at: 'more', ...all })).toEqual(['encyclopedia', 'option:sources:shown', 'back']);
  });
  // Both had been in the aside's foot beside Options (OR-11377; the owner, 25 December: "the crystal ball and
  // save-and-quit belong under 'options', they should already be there, so this is duplicative").
  it('has the crystal ball on its first page, and Save and quit over a game, each there and nowhere else', () => {
    expect(said(OpeningPages.options(dressed('painted'), { paused: true })))
      .toEqual(['Settings', 'The crystal ball', 'Save and quit', 'Back to the game']);
    expect(said(OpeningPages.options(dressed('painted')))).toEqual(['Settings', 'The crystal ball', 'Back']);
    for (const kind of ['ball', 'quit']) {
      expect(every.filter(p => p.rows.some(r => r.act.kind === kind)).every(p => p.ask === 'Options')).toBe(true);
      for (const playing of [true, false]) {
        expect(OpeningPages.foot(playing, playing).some(r => r.act.kind === kind)).toBe(false);
      }
    }
  });
  // A life being made was let go of by Options' Back, which had gone to the title from anywhere before play.
  it('goes back to the page before play it was opened over, its parts and the crystal ball turned to between', () => {
    const at = app('painted', { phase: 'company' }), own = () => OptionsPage.page(at).rows;
    PageActs.send(at, { kind: 'options' });
    PageActs.take(at, own().find(r => r.id === 'options:settings')!)();
    PageActs.take(at, own().at(-1)!)();
    Object.assign(at.state, { phase: 'ball' });
    PageActs.send(at, OpeningPages.away);
    expect([at.state.phase, at.state.optionsAt]).toEqual(['options', undefined]);
    PageActs.take(at, own().at(-1)!)();
    expect([at.state.phase, at.did]).toEqual(['company', []]);
    // Over the title, or a game, it goes back there.
    Object.assign(at.state, { phase: 'title' });
    PageActs.send(at, { kind: 'options' });
    PageActs.take(at, own().at(-1)!)();
    expect(at.did).toEqual(['title']);
  });
  it('is drawn on the page as one list, with its own emblems, and nothing beside it', () => {
    const html = renderToStaticMarkup(createElement(OptionsPage.View, { app: app('painted') }));
    const drawn = [...html.matchAll(/<(button|a)\b[^>]*class="choice-row[^>]*>([\s\S]*?)<\/\1>/g)];
    expect(drawn.map(r => /data-action="([\w:-]+)"/.exec(r[0])![1])).toEqual(['options:settings', 'ball', 'back']);
    expect(drawn.map(r => /class="row-glyph"/.test(r[2]!))).toEqual([true, true, true]);
    expect(html.match(/<ul/g)).toHaveLength(1);
    expect(html).not.toMatch(/handbook/i);
    for (const p of every) {
      const glyphs = p.rows.flatMap(r => r.glyph ?? []);
      expect(new Set(glyphs).size).toBe(glyphs.length);
    }
  });
  it('goes on to the next of a setting, round again after the last, and back a page at a time', () => {
    const next = (size: 'smaller' | 'usual' | 'larger') => OpeningPages.options({ ...dressed('painted'), size }, { at: 'page' })
      .rows[1]!.id;
    expect((['smaller', 'usual', 'larger'] as const).map(next))
      .toEqual(['option:size:usual', 'option:size:larger', 'option:size:smaller']);
    // Escape goes as the page's Back does: from what is kept past its three, to what is kept, the settings, Options,
    // and out.
    const at = app('painted', { optionsAt: 'more', frame: { screen: { party: [], rail: [] } } });
    const keys = new ReaderKeys(at), went: (string | undefined)[] = [];
    const escape = { key: 'Escape', target: null, preventDefault: () => undefined } as unknown as KeyboardEvent;
    const g = globalThis as { document?: unknown }, before = g.document;
    g.document = { querySelector: () => null, querySelectorAll: () => [], activeElement: null };
    try {
      for (let i = 0; i < 4; i++) { keys.press(escape); went.push(at.state.optionsAt); }
    } finally { g.document = before; }
    expect(went).toEqual(['saves', 'settings', undefined, undefined]);
    expect([at.state.phase, at.did]).toEqual(['play', []]);
  });
  it('is one list on one of the Spectrum\'s screens, under its name alone, its menu a cell over the foot', () => {
    for (const at of parts) {
      const page = ZxPages.options(app('spectrum', { ...at ? { optionsAt: at } : {} }));
      expect([page.lines, page.head, rows(page).length <= 4]).toEqual([[], undefined, true]);
      // Its name alone over its rows: no empty bar across the top where the head's words would stand.
      expect(renderToStaticMarkup(createElement(ZxScreen.View, { parts: page }))).not.toContain('zx-head');
    }
    expect(rows(ZxPages.options(app('spectrum', { optionsAt: 'settings' }))))
      .toEqual(['options:page', 'options:dice', 'load-file', 'back']);
    for (const [w, h, dpr] of [[1280, 800, 1], [390, 844, 3]] as const) {
      const grid = ZxGrids.of(w, h, dpr), box = ZxGrids.place(grid, false, 8);
      expect(box.top + 8).toBe(grid.rows - 2);
    }
  });
  it('is no exception: no page of the Spectrum draws over four rows, More… and Back counted', () => {
    const list = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `r${i}`, label: `Row ${i}`, go: () => undefined }));
    for (let n = 0; n <= 20; n++) {
      const pages = [...Array(Math.ceil(n / 3) + 1).keys()];
      const turned = pages.map(page => ZxScreen.paged(list(n), { per: 4, page }));
      expect(turned.every(t => t.rows.length <= 4)).toBe(true);
      expect(new Set(turned.flatMap(t => t.rows.map(r => r.id)).filter(id => id !== 'zx-more')).size).toBe(n);
    }
    // The pages before play, and a step of the making: its cards the engine's four, its ways out the console line's.
    const before = [OpeningPages.title(), OpeningPages.begin(),
      ...[true, false].map(playing => ({ id: 'aside', rows: OpeningPages.foot(playing, playing) })), OpeningPages.ball([], true), OpeningPages.closed(true)];
    expect(before.filter(p => p.rows.length > 4).map(p => p.id)).toEqual([]);
    const cards = Array.from({ length: 12 }, (_, i) => ({ id: `c${i}`, name: `Sign ${i}`, line: 'A sign.' }));
    const step = { id: 'sign', ask: 'Under which stars?', present: 'sky', cards, page: CreationPages.of({ cards }),
      roll: 'a hand', again: 'Other names…', edges: CreationPages.edges(true, true) } as unknown as CreationStep;
    const made = ZxCreation.step(app('spectrum', { creation: { back: true, portrait: {} } }), step);
    expect(rows(made)).toEqual(['c0', 'c1', 'c2', 'more']);
    expect(made.rail!.map(m => m.label)).toEqual(['Other names…', 'Set out now', 'Back']);
  });
});
