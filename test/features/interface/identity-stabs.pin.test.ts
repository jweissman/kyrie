import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Ident } from '../../../web/reader/ident';
import { IssueCover } from '../../../web/reader/issue-cover';
import { Identity } from '../../../src/presentation/identity';
import { OpeningPages, type Starting } from '../../../src/creation/opening-pages';
import { SiteBuild } from '../../../src/cli/site-build';
import { EngineClient } from '../../../web/reader/engine-client';
import { Creation } from '../../../web/engine/creation';
import { Figures } from '../../../web/reader/creation/figures';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Interface › The studio's stab, a seal and then a
// cover (the owner, 28 November, evening: "we should really only show the studio stab if there's some useful
// precomputation we can do"; 30 November, night: "The wizard is aces; we should make that the entire studio stab"; 28
// December: "maybe the studio stabs too which seem a bit tired to me now"; 27 December, of the title: "some of those
// elements (rays, 'cover' styling) could go into a sequence for the studio stab"; OR-2252, OR-4851, OR-11139,
// OR-12572): the wizard in the page's one ivory, the studio's name and the game's struck in a ring about him; then he
// is the figure on the cover of an issue.
const frame = readFileSync('web/reader/frame.css', 'utf8');
const html = renderToStaticMarkup(createElement(Ident.View, {}));
// Each keyframes' body in the sheet, by its name.
const keyframes = new Map([...frame.matchAll(/@keyframes ([\w-]+) \{([\s\S]*?\})\s*\}/g)].map(m => [m[1]!, m[2]!]));
describe('Interface › The studio\'s stab, a seal and then a cover', () => {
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
  it('strikes the seal about the wizard, puts it out, and has him the figure of the cover', () => {
    const { figure, ring, gone, cover, words } = Ident.at;
    expect(figure).toBeLessThan(ring);
    expect(ring).toBeLessThan(figure + Ident.rising);
    // The seal is out as the cover comes, its words after its paper, and the cover held a second at the least; the
    // whole no longer than it was; its ground cut away, never faded (ident-out holds to its last step).
    expect(gone + Ident.going).toBeLessThanOrEqual(cover);
    expect(cover).toBeLessThan(words);
    expect(Ident.length - words).toBeGreaterThanOrEqual(1000);
    expect(Ident.length).toBeLessThanOrEqual(3700);
    expect(keyframes.get('ident-out')).toMatch(/99\.9% \{ opacity: 1; \}/);
    // He does not move as it comes: his place and size are the cover's own numbers (IssueCover), as shares of its
    // sheet.
    const { w, h, x, y, figure: side } = IssueCover.sheet;
    const share = (n: number) => String(+n.toFixed(6)).replace(/^0/, '');
    expect(x / w).toBe(1 / 2);
    const low = share((y - h / 2) / w);
    expect(frame).toContain(`.ident .stab { position: absolute; left: 50%; top: calc(50% + var(--issue-w) * ${low});`);
    expect(frame).toContain(`.ident .game-figure { position: absolute; width: calc(var(--issue-w) * ${share(side / w)});`);
    expect(frame).toContain(`translate: -50% -${+(y / h * 100).toFixed(4)}%;`);
  });
  it('sets the cover as an issue: its number, its name, the wizard in the clear of his rays, and what the game is', () => {
    const cover = html.slice(html.indexOf('class="issue"'));
    const words = [...cover.matchAll(/<text[^>]*>([^<]*)</g)].map(m => m[1]);
    expect(words).toEqual([...Identity.edition, `${Identity.game.toLowerCase()}.`, Identity.line]);
    expect(cover).toContain(IssueCover.rays().slice(0, 40));
    // No ray comes nearer to him than the clear middle, and a longer name is set smaller, never off the sheet.
    const { figure, clear, name, sheet } = { ...IssueCover.sheet, sheet: IssueCover.sheet };
    expect(clear).toBeGreaterThan(figure / 2);
    expect(IssueCover.size(`${'x'.repeat(Identity.game.length * 2)}.`)).toBe(Math.floor(name / 2));
    expect(sheet.w / sheet.h).toBe(3 / 4);
  });
  it('moves every part by its opacity and transform alone, which no script beneath it can hold', () => {
    const used = [...frame.matchAll(/^\.ident[^{]*\{[^}]*?animation: ([\w-]+)/gm)].map(m => m[1]!);
    expect(used.length).toBeGreaterThanOrEqual(4);
    const moved = used.flatMap(name => [...(keyframes.get(name) ?? 'missing: x').matchAll(/([\w-]+)\s*:/g)]
      .map(m => `${name} ${m[1]}`)).filter(p => !/ (opacity|transform)$/.test(p));
    expect(moved).toEqual([]);
  });
});
