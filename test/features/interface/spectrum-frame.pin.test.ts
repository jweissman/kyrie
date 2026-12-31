import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ZxScreen, type ZxKind, type ZxParts } from '../../../web/reader/spectrum/zx-screen';
import { ZxGrids } from '../../../web/reader/spectrum/zx-grid';
import { ZxConsole } from '../../../web/reader/spectrum/zx-console';
import { ZxTemplates } from '../../../web/reader/spectrum/zx-templates';
import type { ReaderApp } from '../../../web/reader/reader-app';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Interface › The Spectrum's frame (the owner, 29
// November, having played it: "can we get rid of the numbers and make the
// indicator/atlas sigil just the simple left bar"; "make the image take up the entire background. No transparency or
// any effects that couldn't be made on ZX spectrum"; OR-2222, OR-2552): in every template the diamond is the one
// character cell at the screen's bottom right; a row draws no digit, only a one-cell bar in its tone's ink (a plain
// row none) beside its words; the painting fills the screen and the words stand on a solid box of whole cells; and
// the Spectrum's stylesheet draws nothing a Spectrum could not: no alpha, no gradient, no blur, no shadow, no
// rounding, no opacity.
class Frame {
  static readonly css = readFileSync(join(import.meta.dir, '../../../web/reader/spectrum.css'), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '');
  static parts(kind: ZxKind): ZxParts {
    return { kind, id: kind, head: ['WHERE'], lines: [{ text: 'Words.' }], picture: { src: 'paintings/large/x.webp' },
      rows: [{ id: 'plain', label: 'A plain row', go: () => undefined },
        { id: 'gold', label: 'The aim', tone: 'gold', go: () => undefined }], lit: 0 };
  }
  static html(kind: ZxKind): string {
    return renderToStaticMarkup(createElement(ZxScreen.View, { parts: Frame.parts(kind) }));
  }
  // A rule's body by its selector, as written.
  static rule(selector: string): string {
    const at = Frame.css.indexOf(`${selector} {`);
    return at < 0 ? '' : Frame.css.slice(at, Frame.css.indexOf('}', at));
  }
}

describe('Interface › The Spectrum\'s frame', () => {
  const kinds: ZxKind[] = ['page', 'scene', 'talk', 'trade', 'fight', 'book'];
  // The diamond had stood here in the screen's last cell (the owner, 29 November: "diamond should still be at bottom
  // right"). The lead's call of 30 December (DR-631, narrowing DR-035 in this dress alone): the row that says there is
  // more is marked with what is under it, and a second mark of the same thing was a fourth place to look.
  it('draws no diamond, in any template, and one mark at the most in the console line', () => {
    for (const kind of kinds) {
      const html = Frame.html(kind);
      expect(html).toContain(`data-template="${kind}"`);
      expect(html).not.toMatch(/diamond|◆/);
      expect([...html.matchAll(/data-control="rail-mark"/g)]).toHaveLength(0);
    }
    expect(Frame.css).not.toContain('diamond');
  });
  it('draws no digit on a row, only a one-cell bar in its tone\'s ink, a plain row none', () => {
    const html = Frame.html('scene');
    expect(html).not.toContain('zx-key');
    expect(html).toContain('<i class="row-mark zx-bar" aria-hidden="true"></i><span class="zx-words">A plain row</span>');
    expect(html).toContain('<i class="row-mark zx-bar tone-gold" aria-hidden="true"></i><span class="zx-words">The aim</span>');
    expect(Frame.rule('.row-mark.zx-bar.tone-gold')).toContain('background: #FFFF00');
    // The words in a column that wraps, never wider than its cells.
    expect(Frame.rule('.zx-row')).toContain('grid-template-columns: 1ch minmax(0, 1fr) auto');
  });
  it('fills the screen with the painting, the words on a solid box of whole cells', () => {
    const html = Frame.html('scene');
    // The painting a cell past the screen each side (its bleed to the window's edges): 39 by 24 cells and two more.
    expect(html).toMatch(/<canvas class="zx-canvas" width="328" height="208"/);
    expect(Frame.rule('.zx-canvas')).toMatch(/width: calc\(100% \+ 2 \* var\(--zx-cell\)\)/);
    expect(Frame.rule('.zx-box')).toContain('background: var(--zx-paper)');
    // A desk's 1280 by 800: thirty-nine cells by twenty-four (a cell's worth of the console's border about it), the box
    // beside the painting at the right, a cell in, a cell over the console's line (OR-8548); a phone's 390 by 844 at
    // three device pixels: seventeen by thirty-eight, the box the whole width at the foot, a cell over it too.
    const desk = ZxGrids.of(1280, 800, 1), phone = ZxGrids.of(390, 844, 3);
    expect([desk.cols, desk.rows, desk.cell]).toEqual([39, 24, 32]);
    expect(ZxGrids.place(desk, true, 10)).toEqual({ left: 18, width: 20, top: 12, most: 21 });
    expect([phone.cols, phone.rows, phone.phone]).toEqual([17, 38, true]);
    expect(ZxGrids.place(phone, true, 10)).toEqual({ left: 0, width: 17, top: 26, most: 23 });
  });
  // The owner, 30 December: "ideally I'd like to get rid of that zone entirely and just take up the whole screen real
  // estate" (DR-630).
  it('has no bar across the top of any template: the painting from the top edge, and its heading among the words', () => {
    for (const kind of kinds) {
      const html = Frame.html(kind);
      expect(html).not.toMatch(/<header|zx-head|zx-status/);
      expect([...html.matchAll(/data-slot="header"/g)]).toHaveLength(1);
      expect(html.indexOf('data-slot="header"')).toBeGreaterThan(html.indexOf('</canvas>'));
    }
    expect(Frame.css).not.toMatch(/zx-head|zx-status/);
    for (const [w, h, dpr] of [[1280, 800, 1], [1366, 650, 1], [390, 844, 3]] as const) {
      expect(ZxGrids.clear(ZxGrids.of(w, h, dpr)).top).toBe(0);
    }
  });
  it('stands the menu in one place on every page: the right column at a desk, the foot on a phone', () => {
    // The owner, 29 November: "We shouldn't flip between full screen menus and side menus; let's choose one menu style
    // and stick to it" (OR-3053). Pictured or not (the title, Options, the making of a life), and the fight's actions.
    const sizes = [[1280, 800, 1], [1024, 768, 1], [1920, 1080, 1], [390, 844, 3], [360, 740, 2]] as const;
    for (const [w, h, dpr] of sizes) {
      const grid = ZxGrids.of(w, h, dpr), places = [ZxGrids.place(grid, true, 6), ZxGrids.place(grid, false, 6),
        ZxGrids.place(grid, true, 30), ZxGrids.place(grid, false, 30)];
      const columns = new Set(places.map(p => `${p.left}+${p.width}`));
      expect(columns.size).toBe(1);
      // Its foot a cell above the console's line, whatever its height (OR-8548: it had stood hard on it).
      expect(places.every(p => p.top + Math.min(p.most, p === places[0] || p === places[1] ? 6 : 30) === grid.rows - 2))
        .toBe(true);
      if (!grid.phone) {
        const actions = ZxGrids.field(grid).actions;
        expect([...columns]).toEqual([`${actions.left}+${actions.width}`]);
        expect(ZxGrids.field(grid).foes.width).toBeGreaterThanOrEqual(10);
      } else { expect(places[0]!.width).toBe(grid.cols); }
    }
  });
  it('draws nothing a Spectrum could not: no alpha, gradient, blur, shadow, rounding or opacity', () => {
    const banned: [string, RegExp][] = [
      ['an alpha colour', /rgba\(|hsla\(|#[0-9a-f]{8}\b|#[0-9a-f]{4}\b/i],
      ['a gradient', /gradient\(/],
      ['a blur or filter', /(?:^|[;{\s])(?:backdrop-)?filter:\s*(?![\snone])/],
      ['a shadow', /(?:box|text)-shadow:\s*(?![\snone])/],
      ['rounding', /border-radius:\s*(?![\s0])/],
      ['opacity under one', /opacity:\s*(?![\s1])/],
      ['a blend', /mix-blend-mode/],
      // Transparent only where the browser's own tap mark is put away (no colour drawn).
      ['transparency', /(?<!tap-highlight-color:\s*)transparent/]];
    expect(banned.filter(([, re]) => re.test(Frame.css)).map(([what]) => what)).toEqual([]);
  });
  // The KYR console (the owner, 29 November, late: "we start thematizing the virtual console a bit more"): no border
  // about its screen (the owner, 1 December: "the systemwide 1-cell boundary round the viewport ... thought we were
  // getting rid of it"): the painting bleeds a cell past the screen each side and the console line reaches
  // across the window; its status line the screen's bottom row, its ROM's line its own.
  it('is the KYR console: no border about its screen, its own status line and ROM, never Sinclair\'s', () => {
    for (const [w, h, dpr] of [[1366, 650, 1], [390, 844, 3], [1280, 800, 1]] as const) {
      const grid = ZxGrids.of(w, h, dpr), bleed = ZxGrids.bleed(grid);
      // What the cells leave each side is under the bleed's cell, so the painting reaches the window's edges.
      expect(grid.sx! * 2 + grid.cols * grid.cell).toBeCloseTo(w, 5);
      expect(grid.sy! * 2 + grid.rows * grid.cell).toBeCloseTo(h, 5);
      expect(Math.max(grid.sx!, grid.sy!)).toBeLessThanOrEqual(grid.cell);
      expect([bleed.cols, bleed.rows]).toEqual([grid.cols + 2, grid.rows + 2]);
    }
    expect(Frame.rule('.zx-canvas')).toContain('left: calc(-1 * var(--zx-cell))');
    expect(Frame.rule('.zx-console')).toContain('bottom: calc(-1 * var(--zx-sy))');
    // No mood's border: the window's ground black, every page; and no boot of its own (OR-4851).
    expect(Frame.css.match(/\.zx-app\[data-border="\w+"\]/g) ?? []).toEqual([]);
    expect(Frame.css).not.toMatch(/zx-boot|data-border/);
    expect(renderToStaticMarkup(createElement(ZxScreen.View, { parts: Frame.parts('scene') }))).not.toContain('data-border');
    expect(ZxConsole.rom).not.toMatch(/KYR-1|Sinclair/);
    expect(`${ZxConsole.rom} ${ZxConsole.maker}`).not.toMatch(/sinclair|research ltd|amstrad/i);
    expect(Frame.css).not.toMatch(/@keyframes|animation:/);
    const html = renderToStaticMarkup(createElement(ZxConsole.Line.Provider, { value: 'LOADING' },
      createElement(ZxScreen.View, { parts: Frame.parts('scene') })));
    expect(html).toContain('<p class="zx-console" data-region="console"><span class="zx-console-line">LOADING</span></p>');

  });
  // A template of its own, registered by its file (the tarot's table: the owner, 29 November, "Let's get cards in
  // there"): drawn in play before the Spectrum's own, in the one frame, its kind its id, its body laid out in the box.
  // SCENE, FIGHT, BOOK or PAGE stood there, which the page shows by being it (DR-631).
  // The day stood on all five pages counted and the weather on four (DR-631): both are had on the page of how one stands.
  it('says nothing in its console line in play, neither the hour nor what kind of page it is', () => {
    const of = (state: object) => ZxConsole.status({ state, shown: {} } as unknown as ReaderApp);
    expect(of({ phase: 'play', frame: { screen: { clock: 'Day 1, 9:40 a.m.' } } })).toBe('');
    expect(of({ phase: 'title' })).toBe('READY');
  });
  it('lets a template of its own be registered, drawn in the one frame with a body of its own', () => {
    const playing = { state: { phase: 'play', table: true } } as unknown as ReaderApp;
    ZxTemplates.register({ id: 'pin-cards', draws: a => !!(a.state as { table?: boolean }).table,
      View: () => createElement(ZxScreen.View, { parts: { ...Frame.parts('pin-cards'),
        body: createElement('div', { className: 'zx-spread' }, 'THE TOWER') } }) });
    expect(ZxTemplates.for(playing)?.id).toBe('pin-cards');
    expect(ZxTemplates.for({ state: { phase: 'play' } } as unknown as ReaderApp)).toBeUndefined();
    const html = renderToStaticMarkup(createElement(ZxTemplates.for(playing)!.View, { app: playing }));
    expect(html).toContain('data-template="pin-cards"');
    expect(html).toContain('<div class="zx-spread">THE TOWER</div>');
  });
});
