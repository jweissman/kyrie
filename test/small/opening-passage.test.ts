import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Ident } from '../../web/reader/ident';
import { Backdrop } from '../../web/reader/embers';
import { EmberField } from '../../web/reader/ember-field';
import { SkyStand } from '../../web/reader/creation/sky-stand';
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
    const motes = (sparks: string) => `<div class="motes" aria-hidden="true" data-sparks="${sparks}"><canvas></canvas></div>`;
    expect(renderToStaticMarkup(createElement(Backdrop.View, { kind: 'embers' }))).toBe(motes('fire'));
    expect(readFileSync('web/reader/ember-loop.ts', 'utf8')).toMatch(/static readonly field = new EmberField\(\)/);
    // New Game lets them go into the night sky, each of creation's pages the same one (DR-533, OR-13303).
    const sky = renderToStaticMarkup(createElement(Backdrop.View, { kind: 'sky' }));
    expect(sky).toMatch(/^<div class="night"[^>]*><canvas/);
    expect(sky.endsWith(motes('stars'))).toBe(true);
    const from = SkyStand.at(4000, false).t;
    expect(SkyStand.at(9000, false).t - from).toBe(5);
  });
});
