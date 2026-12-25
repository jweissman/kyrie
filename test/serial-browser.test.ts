import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { MonoBrowser } from './support/mono-browser';

// The serial as it is drawn (DR-393), stepped through moment by moment on the title's set, at a desk's size and a
// telephone's (the owner, 24 December: "some kind of 'subtitle' (?) region that comes down in the middle of the screen,
// skinny but tall (taking up the entire screen) during certain (but not all) narration": a stage direction's caption
// had worn the side panel's own class, OR-11196). Whatever kind of words a moment has, they stand at the foot of the
// picture, whole and on the screen, and never the height of it.
describe.skipIf(!process.env.KYRIE_BROWSER)('the serial on the painted stage', () => {
  let browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => { browser = await MonoBrowser.launch(); });
  afterAll(async () => { await browser?.close(); });
  for (const size of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
    it(`keeps every moment's words at the foot of the picture, at ${size.width}`, async () => {
      const { page, errors } = await MonoBrowser.page(browser, size, { query: '' });
      await page.locator('[aria-label^="Westernesse, the serial"]').first().click({ timeout: 60000 });
      await page.locator('[aria-label="Pause"]').first().click();
      const stage = page.locator('.serial'), seen = new Set<string>(), wrong: string[] = [];
      await page.waitForFunction(() => document.querySelector('.serial-card h1')?.textContent, null, { timeout: 60000 });
      for (let at = 0; !await page.locator('.serial-menu').count(); at++) {
        await page.waitForFunction(n => document.querySelector('.serial')?.getAttribute('data-at') === String(n), at);
        const words = await page.evaluate(() => {
          const box = document.querySelector('.serial-words'), r = box?.getBoundingClientRect();
          return r && { kind: /heard-(\w+)/.exec(box!.className)?.[1] ?? box!.className,
            said: box!.textContent.slice(0, 60), top: r.top, bottom: r.bottom, left: r.left, right: r.right };
        });
        if (words) {
          seen.add(words.kind);
          if (words.top < size.height * 0.3 || words.bottom > size.height || words.left < 0
            || words.right > size.width) {
            wrong.push(`${at} ${JSON.stringify(words)}`);
          }
        }
        await page.keyboard.press('ArrowRight');
      }
      expect(await stage.count()).toBe(1);
      expect([wrong, [...seen].sort(), errors]).toEqual([[], ['aside', 'said', 'told'], []]);
      await page.close();
    }, 180000);
  }
});
