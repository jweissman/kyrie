import type { Page } from 'playwright-core';

// The page of how the company stands (StandingPage, DR-630), which the Spectrum has in place of the party's aside, come
// to and left as a player does: by a press on where one is, or Escape at a place at rest; by its cross, or Escape.
export class HowStands {
  static readonly where = '.zx [data-control="where"]';
  static readonly cross = '.zx [data-action="back"]';
  static row(id: string): string { return `.zx [data-row="${id}"]`; }
  static async mode(page: Page): Promise<string> {
    return page.evaluate(() => (window as unknown as { kyrieMono: { inspect(): { mode: string } } })
      .kyrieMono.inspect().mode);
  }
  static async up(page: Page, up: boolean): Promise<void> {
    await page.waitForFunction(is => ((window as unknown as { kyrieMono: { inspect(): { mode: string } } })
      .kyrieMono.inspect().mode === 'standing') === is, up);
  }
  // Pressed at the bar's far end, where nothing is written: the whole of it is the name's.
  static async open(page: Page): Promise<void> {
    const box = (await page.locator('.zx-head').boundingBox())!;
    await page.mouse.click(box.x + box.width - 12, box.y + box.height / 2);
    await HowStands.up(page, true);
  }
  static async away(page: Page): Promise<void> {
    await page.click(HowStands.cross);
    await HowStands.up(page, false);
  }
}
