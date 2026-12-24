/// <reference lib="dom" />
import type { Page } from 'playwright-core';
import { FightSave } from './fight-save';
import { MonoBrowser } from './mono-browser';
import type { MonoDriver } from './mono-driver';
import { Rail } from './rail';

// A fight fought to its report, and the party's aside pressed over it (OR-11070), in either client.
export class OverReport {
  // Four against the bone hall's keeper, fallen on and fought to its end, whichever way it goes, each turn left to
  // whose it is.
  static async fought(page: Page, d: MonoDriver): Promise<void> {
    await page.waitForFunction(() => 'kyrieMono' in window, undefined, { timeout: 120000 });
    await page.evaluate(`window.kyrieMono.resume(${JSON.stringify(await FightSave.text(4, 1))})`);
    await MonoBrowser.entered(page, ['explore']);
    await d.settle();
    // A candle first, for no page is read in the pitch dark (OR-2321); its keeper may come on at the light.
    for (const row of [/^light:.*candle/, /Attack$/]) {
      const act = (await d.inspect()).choices.find(c => row.test(c.id));
      if ((await d.inspect()).mode === 'combat' || !act) { continue; }
      await page.evaluate(`window.kyrieMono.act(${JSON.stringify(act.command)}, ${JSON.stringify(act.label)})`);
      await d.settle();
    }
    for (let n = 0; n < 200 && !await OverReport.told(d); n++) {
      await page.evaluate('window.kyrieMono.auto()');
      await page.waitForTimeout(150);
    }
  }
  static async told(d: MonoDriver): Promise<boolean> { return !!(await d.inspect()).combat?.outcome; }
  // Pressed in the aside, a page opens; Escape closes it back onto the report, which has not gone on.
  static async opened(page: Page, d: MonoDriver, pressed: string): Promise<string> {
    await Rail.aside(page, true);
    await page.locator(pressed).first().click();
    await page.waitForFunction(() => (window as unknown as { kyrieMono: { inspect(): { mode: string } } })
      .kyrieMono.inspect().mode !== 'combat');
    const { mode } = await d.inspect();
    await Rail.aside(page, false);
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => (window as unknown as { kyrieMono: { inspect(): { mode: string } } })
      .kyrieMono.inspect().mode === 'combat');
    if (!await OverReport.told(d)) { throw new Error('the report went on when a page over it was closed'); }
    return mode;
  }
}
