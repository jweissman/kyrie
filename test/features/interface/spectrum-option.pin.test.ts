import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { OpeningPages, type Settings } from '../../../src/creation/opening-pages';
import { Spectrum } from '../../../web/reader/spectrum/spectrum';
import { ReaderOptions } from '../../../web/reader/reader-options';
import type { ReaderApp } from '../../../web/reader/reader-app';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Interface › The Spectrum, a rendering of the main
// player (the owner, 29 November: "even a rough version of the zx spectrum client up and playable? Ideally just a
// rendering option in the main kyrie player"; OR-2222): Options asks how the game is rendered, Painted or Spectrum, as
// the engine's setting; taken, the setting makes the Spectrum the application's theme (OpeningPages.theme), the hint
// the frame applies to every page, the title among them; the address may ask for it for a visit (?render=spectrum).
describe('Interface › The Spectrum, a rendering of the main player', () => {
  const painted: Settings = { size: 'usual', rolls: 'shown', render: 'painted' };
  const app = (options: Settings, phase = 'title') => ({ state: { phase, options, party: [], open: [], view: 'here',
    error: '' }, props: { query: new URLSearchParams() },
  opening: { kept: () => undefined, way: () => undefined, quit: () => undefined, title: () => undefined } }) as
    unknown as ReaderApp;
  it('is a row of Options, the engine\'s setting, whose taking makes the Spectrum the application\'s theme', () => {
    const row = OpeningPages.options(painted, { at: 'page' }).rows.find(r => OpeningPages.setting(r)?.key === 'render')!;
    expect(row).toMatchObject({ id: 'option:render:spectrum', label: 'Client', aside: 'Mono: the painted page' });
    const now = OpeningPages.set(painted, row)!;
    expect(now.render).toBe('spectrum');
    expect(OpeningPages.theme(now)).toBe('spectrum');
    expect(OpeningPages.options(now, { at: 'page' }).hints.theme).toBe('spectrum');
    // Taken again, painted, and the folio stands as the backstage's theme (OR-1073).
    const back = OpeningPages.set(now, OpeningPages.options(now, { at: 'page' }).rows.find(r => OpeningPages.setting(r)?.key === 'render')!)!;
    expect(OpeningPages.theme(back)).toBeUndefined();
    expect(OpeningPages.options(back, { at: 'page' }).hints.theme).toBe('folio');
    // A setting not yet kept is the Spectrum (the owner, 29 November, late: "I think maybe the spectrum is the default
    // look"; OR-2559): Painted the choice.
    expect(OpeningPages.theme({ size: 'usual', rolls: 'shown' })).toBe('spectrum');
    expect(OpeningPages.options({ size: 'usual', rolls: 'shown' }, { at: 'page' }).rows.find(r => OpeningPages.setting(r)?.key === 'render'))
      .toMatchObject({ id: 'option:render:painted', aside: 'Spec: the paintings in its colours, the words in its type' });
  });
  it('is applied by the frame to every page, the title too, and asked for by the address', () => {
    const spectrum = { ...painted, render: 'spectrum' as const };
    expect(Spectrum.dressed(app(spectrum))).toBe(true);
    expect(Spectrum.dressed(app(painted))).toBe(false);
    expect(['title', 'begin', 'options', 'loading'].every(phase => Spectrum.dressed(app(spectrum, phase)))).toBe(true);
    const title = renderToStaticMarkup(createElement(Spectrum.View, { app: app(spectrum) }));
    expect(title).toContain('data-render="spectrum"');
    expect([...title.matchAll(/data-row="([\w-]+)"/g)].map(m => m[1]))
      .toEqual(OpeningPages.title().rows.map(r => r.id));
    expect(ReaderOptions.read(new URLSearchParams('render=spectrum')).render).toBe('spectrum');
    expect(ReaderOptions.read(new URLSearchParams()).render).toBe('spectrum');
    expect(ReaderOptions.read(new URLSearchParams('render=painted')).render).toBe('painted');
  });
  // The two clients by their names (the owner, 29 November, night: mono, the painted page, and spec, the Spectrum):
  // Options says Client: Mono or Spec; the address asks for one by name as by the setting's own value.
  it('names the clients Mono and Spec, and is asked for one by ?client= beside ?render=', () => {
    const row = OpeningPages.options(painted, { at: 'page' }).rows.find(r => OpeningPages.setting(r)?.key === 'render')!;
    expect(row).toMatchObject({ label: 'Client', said: 'Client: Mono' });
    expect(OpeningPages.options({ ...painted, render: 'spectrum' }, { at: 'page' }).rows.find(r => OpeningPages.setting(r)?.key === 'render'))
      .toMatchObject({ label: 'Client', said: 'Client: Spec' });
    expect(ReaderOptions.read(new URLSearchParams('client=mono')).render).toBe('painted');
    expect(ReaderOptions.read(new URLSearchParams('client=spec')).render).toBe('spectrum');
    expect(ReaderOptions.read(new URLSearchParams('client=spec&render=painted')).render).toBe('painted');
    expect(ReaderOptions.read(new URLSearchParams('client=other')).render).toBe('spectrum');
  });
});
