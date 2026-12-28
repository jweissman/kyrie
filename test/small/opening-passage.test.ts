import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Ident } from '../../web/reader/ident';
import { TitlePage } from '../../web/reader/title-page';
import { Backdrop } from '../../web/reader/embers';
import { EmberField } from '../../web/reader/ember-field';
import { SkyCanvas } from '../../web/reader/creation/sky-canvas';
import { ColourCensus } from '../support/colour-census';

// The opening passage, the studio's stab into the title into creation (TO-03), as the owner asked it on 25 November.
// The stab is the wizard and his ring (OR-11139), in one ink, never a light that flows or flashes (OR-2510); the
// title's embers are tilted cool and kept on one clock, so that each page that draws them carries them on (OR-530);
// and creation's sky is on one clock too, from its first page to its last (OR-13303).
const frame = readFileSync('web/reader/frame.css', 'utf8');

describe('the opening passage', () => {
  it('draws the stab in one ink, its ring turned to rest, nothing flowing or flashing', () => {
    const html = renderToStaticMarkup(createElement(Ident.View, {}));
    expect(html).not.toMatch(/gradient|--tone-/i);
    // What moves is where it stands and how much of it is there, never a colour or a light (frame.css: ring-struck).
    expect(/@keyframes ring-struck \{([^@]*?)\}\s*\n/.exec(frame)?.[1]).not.toMatch(/color|background|filter|shadow/);
    expect(frame).not.toContain('@keyframes indicator-flow');
  });
  it('tilts the embers cool, within grey', () => {
    expect(EmberField.cool).toEqual([212, 224, 248]);
    expect(ColourCensus.greyless(`rgb(${EmberField.cool.join(', ')})`)).toBe(false);
  });
  it('carries the embers on one field, whichever page draws them, and creation\'s sky on one clock', () => {
    // Each page draws a canvas of the one field (EmberLoop.field), which goes on where it was whichever draws it.
    const first = renderToStaticMarkup(createElement(TitlePage.Motes));
    expect(first).toBe('<div class="motes" aria-hidden="true"><canvas></canvas></div>');
    expect(renderToStaticMarkup(createElement(Backdrop.View, { kind: 'embers' }))).toBe(first);
    expect(readFileSync('web/reader/ember-loop.ts', 'utf8')).toMatch(/static readonly field = new EmberField\(\)/);
    // Creation leaves them for the night sky, each of its pages the same one (OR-13303).
    const sky = renderToStaticMarkup(createElement(Backdrop.View, { kind: 'sky' }));
    expect(sky).toMatch(/^<div class="night"[^>]*><canvas/);
    expect(SkyCanvas.begun(4000)).toBe(SkyCanvas.begun(9000));
  });
});
