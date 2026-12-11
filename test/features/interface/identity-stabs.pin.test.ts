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

// Feature pins: see test/features/choice/consequence.pin.test.ts. Interface › The studio's stab, the prismatic wizard
// (the owner, 28 November, evening: "the wizard from these icons in prismatic colors and 'Westernesse' below it, plain
// white … we should really only show the studio stab if there's some useful precomputation we can do"; 30 November,
// night: "The wizard is aces; we should make that the entire studio stab (Westernesse guy, maybe some juice around
// some of it)"; OR-2252, OR-4851). The Kyr studio's indicator and console, and the Spectrum's boot, are gone.
const frame = readFileSync('web/reader/frame.css', 'utf8');
const html = renderToStaticMarkup(createElement(Ident.View, {}));
// Each keyframes' body in the sheet, by its name.
const keyframes = new Map([...frame.matchAll(/@keyframes ([\w-]+) \{([\s\S]*?\})\s*\}/g)].map(m => [m[1]!, m[2]!]));
describe('Interface › The studio\'s stab, the prismatic wizard', () => {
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
  it('draws the mage\'s figure alone, in the five tones, the game\'s name under it and no studio\'s mark', () => {
    const mage = Creation.catalog().callings.find(c => c.id === 'mage')!.figure!;
    expect(Identity.figure).toEqual(mage);
    expect(html).toContain(`<image href="${Figures.src('callings')}" x="0" y="0" width="64" height="448">`);
    expect(html).toContain(`fill="url(#${Ident.prism}-0)"`);
    expect(html).toContain(`<p class="game" style="animation-delay:${Ident.at.game}ms">${Identity.game}</p>`);
    expect(html).not.toMatch(/class="(indicator|facet|spark|studio)"/);
    expect(html).not.toContain(Identity.studio);
    // The page's own stab before its script is this one, for both clients (SiteBuild.mark).
    expect(SiteBuild.mark()).toContain(`fill="url(#${Ident.prism}-0)"`);
  });
  it('turns its prism slowly, a layer at a time, and goes out to the dark before the title is cut to', () => {
    // Each layer the gradient a step further round, each next coming up over the last after it has risen.
    const turns = [...html.matchAll(/data-turn="(\d)"(?: style="animation-delay:(\d+)ms")?/g)];
    expect(turns.map(t => Number(t[1]))).toEqual(Ident.turns.map((_, i) => i));
    const delays = turns.slice(1).map(t => Number(t[2]));
    expect(delays).toEqual([...delays].sort((a, b) => a - b));
    expect(delays[0]).toBeGreaterThanOrEqual(Ident.at.figure + Ident.rising);
    expect(delays.at(-1)! + Ident.turning).toBeLessThanOrEqual(Ident.at.gone);
    // Out before its end, the dark held under it; its ground cut away, never faded (ident-out holds to its last step).
    expect(Ident.at.gone + 600).toBeLessThanOrEqual(Ident.length);
    expect(keyframes.get('ident-out')).toMatch(/99\.9% \{ opacity: 1; \}/);
  });
  it('moves every part by its opacity and transform alone, which no script beneath it can hold', () => {
    const used = [...frame.matchAll(/^\.ident[^{]*\{[^}]*?animation: ([\w-]+)/gm)].map(m => m[1]!);
    expect(used.length).toBeGreaterThanOrEqual(5);
    const moved = used.flatMap(name => [...(keyframes.get(name) ?? 'missing: x').matchAll(/([\w-]+)\s*:/g)]
      .map(m => `${name} ${m[1]}`)).filter(p => !/ (opacity|transform)$/.test(p));
    expect(moved).toEqual([]);
  });
});
