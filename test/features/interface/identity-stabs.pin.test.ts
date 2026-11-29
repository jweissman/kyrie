import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Ident } from '../../../web/reader/ident';
import { Identity } from '../../../src/presentation/identity';
import { OpeningPages, type Starting } from '../../../src/creation/opening-pages';
import { SiteBuild } from '../../../src/cli/site-build';
import { EngineClient } from '../../../web/reader/engine-client';
import { Creation } from '../../../web/engine/creation';
import { Figures } from '../../../web/reader/creation/figures';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Interface › The studio's stab and the game's (the
// owner, 28 November, evening: "I like the idea of Kyr having it's own studio stab and then 'Westernesse' having a
// tiny stab afterwards … we should really only show the studio stab if there's some useful precomputation we can do;
// if everything is already built we should just go … 'kyr studios' -> kyr console lights up, does basic startup …
// then the wizard from these icons in prismatic colors and 'Westernesse' below it, plain white"; OR-2252, OR-2253).
const frame = readFileSync('web/reader/frame.css', 'utf8');
const html = renderToStaticMarkup(createElement(Ident.View, { studio: Identity.studio }));
// Each keyframes' body in the sheet, by its name.
const keyframes = new Map([...frame.matchAll(/@keyframes ([\w-]+) \{([\s\S]*?\})\s*\}/g)].map(m => [m[1]!, m[2]!]));
describe('Interface › The studio\'s stab and the game\'s', () => {
  it('is played only while the engine is starting, once a session, never to less motion', () => {
    const at = (o: Partial<Starting>): boolean => OpeningPages.stabbed({ starting: true, seen: false, asked: false,
      still: false, automation: false, ...o });
    expect([at({}), at({ seen: true }), at({ starting: false }), at({ still: true }), at({ automation: true })])
      .toEqual([true, false, false, false, false]);
    // Asked for by the address, it plays whenever the engine is starting, though seen or driven, never to less motion.
    expect([at({ asked: true, seen: true, automation: true }), at({ asked: true, starting: false }),
      at({ asked: true, still: true })]).toEqual([true, false, false]);
  });
  it('is decided by the page\'s first words of script by the engine\'s rule itself, which begin the engine there', () => {
    expect(SiteBuild.early).toContain(`(${OpeningPages.stabbed.toString()})({starting:true`);
    expect(SiteBuild.early).toContain(`new Worker("${EngineClient.script}")`);
    expect(SiteBuild.early).toContain(`window.${EngineClient.begun}=w`);
  });
  it('lights Kyr\'s console at the indicator\'s tip, facet by facet in the Atlas\'s tones, under the studio\'s name', () => {
    const facets = [...html.matchAll(/class="facet" style="animation-delay:(\d+)ms;--facet:var\(--tone-(\w+)\)"/g)];
    expect(facets.map(f => f[2])).toEqual(['gold', 'red', 'green', 'blue']);
    const delays = facets.map(f => Number(f[1]));
    expect(delays).toEqual([...delays].sort((a, b) => a - b));
    expect(delays[0]).toBeGreaterThan(Ident.at.rise);
    expect(html).toContain(`<p class="studio" style="animation-delay:${Ident.at.name}ms">${Identity.studio}</p>`);
    expect(Identity.studio).toBe('KYR STUDIOS');
  });
  it('then draws the mage\'s figure in the five tones, and the game\'s name under it', () => {
    const mage = Creation.catalog().callings.find(c => c.id === 'mage')!.figure!;
    expect(Identity.figure).toEqual(mage);
    expect(html).toContain(`<image href="${Figures.src('callings')}" x="0" y="0" width="64" height="384">`);
    expect(html).toContain(`fill="url(#${Ident.prism})"`);
    expect([...html.matchAll(/stop-color:var\(--tone-(\w+)\)/g)].map(m => m[1])).toEqual([...Ident.tones]);
    expect(html).toContain(`<p class="game" style="animation-delay:${Ident.at.game}ms">${Identity.game}</p>`);
    expect([Ident.at.gone < Ident.at.figure, Ident.at.game < Ident.length * 0.85]).toEqual([true, true]);
  });
  it('moves every part by its opacity and transform alone, which no script beneath it can hold', () => {
    const used = [...frame.matchAll(/^\.ident[^{]*\{[^}]*?animation: ([\w-]+)/gm)].map(m => m[1]!);
    // Eight since OR-2510 (the owner, 29 November: no light moves): the indicator's flow and the console's glow gone.
    expect(used.length).toBeGreaterThanOrEqual(8);
    const moved = used.flatMap(name => [...(keyframes.get(name) ?? 'missing: x').matchAll(/([\w-]+)\s*:/g)]
      .map(m => `${name} ${m[1]}`)).filter(p => !/ (opacity|transform)$/.test(p));
    expect(moved).toEqual([]);
  });
});
