import { MonoBrowser } from '../test/support/mono-browser';
import type { MonoDriver } from '../test/support/mono-driver';
import { SheetWalks, type SheetRun } from './contact-sheet-walks';

// A lake in a generated country and somebody living by it (OR-10375): out from the first town across country to the
// lake's shore, the fishing-hut on it, its fisher asked, and the map with the hut on it.
//   bun scripts/contact-sheets.ts --walks lake --sizes 1280x800,390x844
export class SheetLake {
  // A country whose lake lies a stretch from its first town, its hut's fisher with the lamp (test/lake-elements holds
  // that such countries are; this one is only pictured).
  static readonly world = 'c3';
  static readonly ways = ['s1_green', 't188', 't209', 'lk210_lakeside', 'lk210_lakeside_hut'];
  private static to(d: MonoDriver, place: string): Promise<void> {
    return d.pick(c => c.id === `exit:region__${place}`, `the way to ${place}`);
  }
  static async walk(run: SheetRun): Promise<void> {
    const { page, driver: d } = await MonoBrowser.page(run.browser, run.size, { site: run.site,
      query: `?world=${SheetLake.world}&origin=wanderer`, reduced: run.reduced });
    page.setDefaultTimeout(30000);
    const cam = SheetWalks.camera(run, page, 'lake', d);
    await cam.step('start', 'The first town', async () => {
      await page.waitForSelector('[data-mode="create"]', { timeout: 120000 });
      await page.click('[data-action="start"]');
      await page.waitForSelector('[data-mode="explore"]', { timeout: 120000 });
    });
    await cam.step('country', 'The country beside the lake', async () => {
      for (const place of SheetLake.ways.slice(0, 3)) {
        if ((await d.offered()).some(c => c.id === `exit:region__${place}`)) { await SheetLake.to(d, place); }
      }
    });
    await cam.step('lakeside', 'The lakeside', () => SheetLake.to(d, SheetLake.ways[3]!));
    await cam.step('hut', 'The fishing-hut, the ring over its door', () => SheetLake.to(d, SheetLake.ways[4]!));
    await cam.step('fisher', 'Its fisher, talked to', () => d.pick(c => /^Talk to /.test(c.label), 'the fisher'));
    await d.back().catch(() => undefined);
    await cam.step('map', 'The map, the hut on it', async () => { await page.keyboard.press('Escape'); await d.key('m'); });
    await page.close();
  }
}
