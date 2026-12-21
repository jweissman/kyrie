import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { MonoBrowser } from '../../test/support/mono-browser';
import { FightSave } from '../../test/support/fight-save';
import { SheetFight } from '../contact-sheet-fight';
import { SiteBuild } from '../../src/cli/site-build';
import { FightPress } from './fight-press';

const site = await mkdtemp(join(tmpdir(), 'clock-')), browser = await MonoBrowser.launch();
await SiteBuild.site(site, {});
try {
  for (const width of [1280, 390]) {
    for (const foes of [1, 3]) {
      const save = await FightSave.text(2, foes);
      const { page, driver, errors } = await MonoBrowser.page(browser, {width, height: width === 390 ? 844 : 800},
        { site, query: '', pointer: width === 390 });
      await page.waitForFunction(() => 'kyrieMono' in window);
      await page.evaluate('window.kyrieMono.resume(' + JSON.stringify(save) + ')');
      await page.waitForSelector('[data-mode="explore"]', {timeout: 120000});
      await driver.settle();
      if ((await driver.offered()).some(SheetFight.candle)) { await driver.pick(SheetFight.candle,'candle'); }
      if (!await page.waitForSelector('.fight', {timeout: 3000}).catch(() => undefined)) {
        await driver.pick(c => /:Attack$/.test(c.id) && !c.id.startsWith('exit:'), 'attack');
      }
      await page.waitForSelector('.fight [data-action="attack"]');
      const presses = await FightPress.fight(page);
      console.log('FIGHT SHAPE', width, foes, JSON.stringify(presses), errors);
      if (!presses.length || errors.length) { throw new Error('No usable reading'); }
      await page.close();
    }
  }
} finally { await browser.close(); }
