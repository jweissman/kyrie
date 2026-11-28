import type { Page } from 'playwright-core';

// One life measured at several sizes, the screen turned between them as a tablet is turned (a world begun is most of
// a browser case's cost: a spec that began one life for each size paid it once a size). What is asked is asked at each
// size in order, the page left to lay itself out again first, and the page is put back at the first size after, so
// that what the spec does next (a press, a tap at a point) is done where it had been done.
export class Turned {
  static async each<T>(page: Page, sizes: readonly (readonly [number, number])[], ask: (size: string) => Promise<T>):
    Promise<T[]> {
    const out: T[] = [];
    for (const [width, height] of sizes) {
      await Turned.to(page, width, height);
      out.push(await ask(`${width}x${height}`));
    }
    if (sizes.length > 1) { await Turned.to(page, sizes[0]![0], sizes[0]![1]); }
    return out;
  }
  // At a size, laid out again: a frame for the page's own measures (ResizeObserver, matchMedia) and a moment after.
  static async to(page: Page, width: number, height: number): Promise<void> {
    const now = page.viewportSize();
    if (now?.width === width && now.height === height) { return; }
    await page.setViewportSize({ width, height });
    await page.evaluate(() => new Promise(r => requestAnimationFrame(() => setTimeout(r, 300))));
  }
}
