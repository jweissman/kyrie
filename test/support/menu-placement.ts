/// <reference lib="dom" />
import type { Page } from 'playwright-core';
import { MonoDriver } from './mono-driver';
import { Rail } from './rail';
import { SetOut } from './set-out';

// Where each page draws its primary action menu (OR-305, the owner's cold play of 24 November: "the global page
// template owns the primary action menu's placement, layout and behaviour; no screen decides it for itself"). The
// menu is the page's one [data-menu] in view that holds rows; its place is the box of its visible rows, named by the
// side of the screen it stands on and the band it ends in, so that two pages drawing it alike read as one placement.
export interface Placed {
  surface: string; side: 'left' | 'centre' | 'right'; band: 'top' | 'middle' | 'bottom';
  box: { x: number; y: number; width: number; height: number };
}
export class MenuPlacement {
  static name(p: Placed): string { return `${p.side}-${p.band}`; }
  // The distinct columns the menus stand in: two menus whose rows begin and end within a few pixels of each other's
  // stand in one; each column named by the surfaces in it.
  static columns(placed: Placed[], within = 4): string[][] {
    const columns: { x: number; right: number; surfaces: string[] }[] = [];
    for (const p of placed) {
      const right = p.box.x + p.box.width;
      const at = columns.find(c => Math.abs(c.x - p.box.x) <= within && Math.abs(c.right - right) <= within);
      if (at) { at.surfaces.push(p.surface); } else { columns.push({ x: p.box.x, right, surfaces: [p.surface] }); }
    }
    return columns.map(c => c.surfaces);
  }
  static of(page: Page, surface: string): Promise<Placed | undefined> {
    return page.evaluate(surface => {
      const W = innerWidth, H = innerHeight;
      const menus = Array.from(document.querySelectorAll('[data-menu]')).filter(m =>
        !m.parentElement?.closest('[data-menu]') && !m.closest('[aria-hidden="true"]'));
      // The × a page is left by stands in the page's corner, no row of its column (DR-540).
      const rows = menus.flatMap(m => Array.from(m.querySelectorAll('.choice-row, [data-act], button')))
        .filter(e => !e.matches('[data-control="page-away"]')).map(e => e.getBoundingClientRect()).filter(r => r.width > 2 && r.height > 2 && r.bottom > 0 && r.top < H
          && r.right > 0 && r.left < W);
      if (!rows.length) { return undefined; }
      const x = Math.min(...rows.map(r => r.left)), y = Math.min(...rows.map(r => r.top));
      const right = Math.max(...rows.map(r => r.right)), bottom = Math.max(...rows.map(r => r.bottom));
      const mid = (x + right) / 2;
      // A menu across most of a narrow screen stands in its middle, whatever its edges.
      const side = right - x > W * 0.8 ? 'centre' : mid < W * 0.42 ? 'left' : mid > W * 0.58 ? 'right' : 'centre';
      const band = bottom > H * 0.7 ? 'bottom' : y < H * 0.3 && bottom < H * 0.6 ? 'top' : 'middle';
      return { surface, side, band, box: { x, y, width: right - x, height: bottom - y } } as const;
    }, surface);
  }
  // The pages a player meets, from the title to the Book: the title, how a life begins, a step of a life, the opening,
  // the scene, its lenses, someone talked to, the map, the Book and the game's Options; each page's menu where it
  // stands.
  // shots: a folder each page is photographed into as it is measured, for whoever looks.
  static async walk(page: Page, site: string, shots?: string): Promise<Placed[]> {
    const found: Placed[] = [], d = new MonoDriver(page), at = async (s: string) => {
      await page.waitForTimeout(700);
      if (shots) { await page.screenshot({ path: `${shots}/${s.replace(':', '-')}-${page.viewportSize()?.width}.png` }); }
      const placed = await MenuPlacement.of(page, s);
      if (placed) { found.push(placed); }
    };
    await page.goto(`file://${site}/mono.html?render=painted`); await page.waitForSelector('[data-action="begin"]'); await at('title');
    await MonoDriver.enter(page, '[data-action="begin"]'); await page.waitForSelector('[data-mode="begin"]');
    await at('begin');
    await page.goto(`file://${site}/mono.html?world=kite&render=painted`); await page.waitForSelector('[data-mode="create"]');
    // Its first page, three large cards across the page (OR-13304), and the first of its pages that has rows.
    await at('presenting');
    await page.click('[data-option="she"]'); await page.waitForSelector('.creation[data-page="sign"]');
    await at('creation');
    // The opening, asked for as automation is otherwise spared it: its first beat, once its way on has appeared.
    await page.goto(`file://${site}/mono.html?world=kite&opening&render=painted`); await page.waitForSelector('[data-mode="create"]');
    await SetOut.now(page);
    await page.waitForSelector('[data-mode="prologue"]', { timeout: 120000 });
    await page.waitForSelector('[data-action="beat"]', { state: 'attached' }); await page.waitForTimeout(2000);
    await at('opening');
    // The game the opening began let go of, so that the next country is made afresh (a kept game is taken up).
    await page.evaluate(() => localStorage.clear());
    await page.goto(`file://${site}/mono.html?world=a1&origin=kin&render=painted`); await page.waitForSelector('[data-mode="create"]');
    await SetOut.now(page);
    await page.waitForSelector('[data-mode="explore"]', { timeout: 120000 }); await d.settle();
    await at('scene');
    // The surfaces a player earns (the lenses, the map, the book: OR-1245, hidden under compactification until found)
    // taken up, so that each page of them is measured.
    await Rail.earn(page);
    for (const part of ['talk', 'go'] as const) {
      const mark = page.locator(`.rail-mark.opens-${part}`);
      if (!await mark.count() || !await mark.isEnabled()) { continue; }
      // Put away by a second press on its mark: Escape with nothing nearer to go back to is the way out of play now
      // (the game's own page, e45d964d0), and had ended the walk there.
      await Rail.open(page, part); await d.settle(); await at(`lens:${part}`);
      await page.click(`.rail-mark.opens-${part}`); await d.settle();
    }
    const talk = page.locator('[data-act$="#talk"]').first();
    if (await talk.count()) { await talk.click(); await d.settle(); await at('talk'); await d.away(); }
    for (const s of ['map', 'book'] as const) {
      // The map by its mark on the rail, the book by the aim in the party's aside (DR-389).
      const map = page.locator('.rail-mark[aria-label="The map"]');
      if (s === 'map' ? !await map.count() : !await Rail.read(page)) { continue; }
      if (s === 'map') { await map.click(); }
      await d.settle(); await page.waitForTimeout(1200); await at(s);
      if (s === 'book') {
        // Options is the party's aside's alone (DR-382), whose mark stands on the book too.
        await Rail.aside(page, true); await page.click('.aside [data-action="options"]');
        await page.waitForSelector('[data-mode="options"]'); await at('options');
        await page.click('.options-page [data-action="back"]');
        // Back in play with the aside as it was left, beside the scene: put away, for the scene's own width.
        await page.waitForSelector('.aside'); await Rail.aside(page, false);
      } else { await page.keyboard.press('Escape'); }
      await d.settle();
    }
    return found;
  }
}
