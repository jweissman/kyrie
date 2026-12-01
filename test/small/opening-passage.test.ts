import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Ident } from '../../web/reader/ident';
import { TitlePage } from '../../web/reader/title-page';
import { Backdrop } from '../../web/reader/embers';
import { EmberField } from '../../web/reader/ember-field';
import { ColourCensus } from '../support/colour-census';

// The opening passage, the studio's stab into the title into creation (TO-03), as the owner asked it on 25 November.
// The stab is the prismatic wizard alone (the owner, 30 November, night; OR-4851), every tone of the Atlas in it, its
// prism turning slowly by layers crossed by their opacity, never a light that flows or flashes (OR-2510); the title's
// embers are tilted cool and kept on one clock, so that each page that draws them carries them on, the choosing's
// curtain among them (OR-530, OR-1800).
const frame = readFileSync('web/reader/frame.css', 'utf8');

describe('the opening passage', () => {
  it('draws the stab as the wizard in every tone, its prism turned by layers, nothing flowing or flashing', () => {
    const html = renderToStaticMarkup(createElement(Ident.View, {}));
    const layers = [...html.matchAll(/<linearGradient id="ident-prism-(\d)"[^>]*>([^]*?)<\/linearGradient>/g)];
    expect(layers.map(l => Number(l[1]))).toEqual(Ident.turns.map((_, i) => i));
    for (const [, , stops] of layers) {
      expect([...stops!.matchAll(/stop-color:var\(--tone-(\w+)\)/g)].map(m => m[1])).toEqual([...Ident.tones]);
    }
    // No light flows through it: its colours are crossed by the layers' opacity alone (frame.css: prism-turn).
    expect(/@keyframes prism-turn \{([^@]*?)\}\s*\n/.exec(frame)?.[1]).not.toMatch(/color|background|filter|shadow/);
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
