import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Ident } from '../../../web/reader/ident';
import { TitlePlate } from '../../../web/reader/title-plate';
import { Identity } from '../../../src/presentation/identity';
import { OpeningPages, type Starting } from '../../../src/creation/opening-pages';
import { SiteBuild } from '../../../src/cli/site-build';
import { EngineClient } from '../../../web/reader/engine-client';
import { Creation } from '../../../web/engine/creation';
import { Figures } from '../../../web/reader/creation/figures';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Interface › The studio's stab, the wizard and his
// ring (the owner, 28 November, evening: "we should really only show the studio stab if there's some useful
// precomputation we can do"; 30 November, night: "The wizard is aces; we should make that the entire studio stab"; 28
// December: "maybe the studio stabs too which seem a bit tired to me now"; OR-2252, OR-4851, OR-11139): the figure of
// the title's plate, in the page's one ivory where the plate has him, the studio's name and the game's struck in a ring
// about him.
const frame = readFileSync('web/reader/frame.css', 'utf8');
const html = renderToStaticMarkup(createElement(Ident.View, {}));
// Each keyframes' body in the sheet, by its name.
const keyframes = new Map([...frame.matchAll(/@keyframes ([\w-]+) \{([\s\S]*?\})\s*\}/g)].map(m => [m[1]!, m[2]!]));
describe('Interface › The studio\'s stab, the wizard and his ring', () => {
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
  it('draws the mage\'s figure in one ink, the studio\'s name and the game\'s in a ring about him', () => {
    const mage = Creation.catalog().callings.find(c => c.id === 'mage')!.figure!;
    expect(Identity.figure).toEqual(mage);
    expect(html).toContain(`<image href="${Figures.src('callings')}" x="0" y="0" width="64" height="448">`);
    expect(html).toContain(Ident.words(Identity.studio, Identity.game));
    // No tone of the Atlas, which means an opportunity, here or in the sheet.
    expect(html).not.toMatch(/--tone-|gradient/i);
    expect([...frame.matchAll(/^\.ident[^{]*\{[^}]*\}/gm)].filter(m => /--tone-/.test(m[0]))).toEqual([]);
    // The page's own stab before its script is this one, for both clients (SiteBuild.mark).
    expect(SiteBuild.mark()).toContain(Ident.words(Identity.studio, Identity.game));
    // The studio's name over the top, whatever the names' lengths.
    expect(Ident.lean('ABCDEF', 'ABCDEF')).toBeCloseTo(90 - 360 * 3 / 18, 1);
  });
  it('strikes the ring once he has come up, and leaves him alone where the title\'s plate has him', () => {
    const { figure, ring, gone } = Ident.at;
    expect(figure).toBeLessThan(ring);
    expect(ring).toBeLessThan(figure + Ident.rising);
    // Out before its end, he alone held under it; its ground cut away, never faded (ident-out holds to its last step).
    expect(gone + Ident.going + 300).toBeLessThanOrEqual(Ident.length);
    expect(keyframes.get('ident-out')).toMatch(/99\.9% \{ opacity: 1; \}/);
    // His place and size by the plate's own numbers (TitlePlate), as shares of its width.
    const { w, y, figure: side } = TitlePlate.plate, share = (n: number) => String(+(n / w).toFixed(6)).replace(/^0/, '');
    expect(frame).toContain(`.ident .stab { position: absolute; left: 50%; top: calc(var(--title-top) + var(--title-w) * ${share(y - 2)});`);
    expect(frame).toContain(`.ident .game-figure { position: absolute; width: calc(var(--title-w) * ${share(side)});`);
  });
  it('moves every part by its opacity and transform alone, which no script beneath it can hold', () => {
    const used = [...frame.matchAll(/^\.ident[^{]*\{[^}]*?animation: ([\w-]+)/gm)].map(m => m[1]!);
    expect(used.length).toBeGreaterThanOrEqual(4);
    const moved = used.flatMap(name => [...(keyframes.get(name) ?? 'missing: x').matchAll(/([\w-]+)\s*:/g)]
      .map(m => `${name} ${m[1]}`)).filter(p => !/ (opacity|transform)$/.test(p));
    expect(moved).toEqual([]);
  });
});
