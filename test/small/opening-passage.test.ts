import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Ident } from '../../web/reader/ident';
import { TitlePage } from '../../web/reader/title-page';
import { Backdrop } from '../../web/reader/embers';
import { EmberField } from '../../web/reader/ember-field';
import { Identity } from '../../src/presentation/identity';
import { ColourCensus } from '../support/colour-census';

// The opening passage, the studio's stab into the title into creation (TO-03), as the owner asked it on 25 November.
// The stab is the Atlas's indicator in heroic size, every tone in it (the owner, 26 November), still (OR-2510); the
// title's embers are tilted cool and kept on one clock, so that each page that draws them carries them on, the
// choosing's curtain among them (OR-530, OR-1800).
const frame = readFileSync('web/reader/frame.css', 'utf8');
const rule = (selector: string) => [...ColourCensus.rules(frame)].find(r => r.selector === selector)?.body ?? '';

describe('the opening passage', () => {
  it('draws the stab as the Atlas indicator in heroic size, every tone in it, nothing flowing or flashing', () => {
    const html = renderToStaticMarkup(createElement(Ident.View, { studio: Identity.studio }));
    expect(html).toContain('class="indicator"');
    const bar = rule('.ident .indicator');
    for (const t of Ident.tones) { expect(bar).toContain(`var(--tone-${t})`); }
    expect(bar).toMatch(/linear-gradient\(in oklab/);
    // Its colours stand still (the owner, 29 November: "No wavey lights/spotlights/etc"; OR-2510): no light moves.
    expect(bar).not.toMatch(/animation/);
    expect(frame).not.toContain('@keyframes indicator-flow');
  });
  it('tilts the embers cool, within grey', () => {
    expect(EmberField.cool).toEqual([212, 224, 248]);
    expect(ColourCensus.greyless(`rgb(${EmberField.cool.join(', ')})`)).toBe(false);
  });
  it('carries the embers on one field, from the title on to creation\'s curtain', () => {
    // Each page draws a canvas of the one field (EmberLoop.field), which goes on where it was whichever draws it.
    const first = renderToStaticMarkup(createElement(TitlePage.Motes));
    expect(first).toBe('<div class="motes" aria-hidden="true"><canvas></canvas></div>');
    // Creation draws them before its curtain (OR-1800), where they had gone out as its painting came up (OR-530).
    const later = renderToStaticMarkup(createElement(Backdrop.View, { kind: 'curtain' }));
    expect(later).toMatch(/^<div class="curtain"[^>]*><div class="motes"[^>]*><canvas>/);
    expect(readFileSync('web/reader/ember-loop.ts', 'utf8')).toMatch(/static readonly field = new EmberField\(\)/);
  });
});
