/// <reference lib="dom" />
// The second expedition's pages as the page draws them (the owner's focus strike, 29 November, late night): the
// checkpoints the two-expedition walk keeps (test/support/two-expeditions.ts, SCENES=<dir>) just before each moment,
// the town's recognition of the first return, the choice the Company stands, and the second descent's new problem for
// each choice, opened in the built page as a save file is and the act taken there (JourneyScene), pictured at a desk
// and a phone.
//   bun run web:build
//   SCENES=<dir> bun scripts/two-expeditions.ts hand; SCENES=<dir> bun scripts/two-expeditions.ts bless
//   LD_LIBRARY_PATH=… KYRIE_BROWSER=1 bun scripts/expedition-sheets.ts <dir> [--site out/site]
import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { MonoBrowser } from '../test/support/mono-browser';
import { JourneyScene } from './journey-scene';

export class ExpeditionSheets {
  static readonly sizes = [{ width: 1366, height: 650 }, { width: 390, height: 844 }];
  static async main(args: string[]): Promise<number> {
    const dir = args[0], site = resolve(args.includes('--site') ? args[args.indexOf('--site') + 1]! : 'out/site');
    if (!dir) { console.error('usage: bun scripts/expedition-sheets.ts <scenes dir> [--site dir]'); return 2; }
    const browser = await MonoBrowser.launch();
    try {
      for (const file of readdirSync(dir).filter(f => f.endsWith('.checkpoint.json')).sort()) {
        const text = readFileSync(join(dir, file), 'utf8'), name = file.replace(/\.checkpoint\.json$/, '');
        for (const size of ExpeditionSheets.sizes) {
          const { page, errors } = await MonoBrowser.page(browser, size, { site, query: '' });
          const shown = await JourneyScene.show(page, text);
          await page.waitForTimeout(1500);
          const shot = join(dir, `${name}-${size.width}x${size.height}.png`);
          await page.screenshot({ path: shot });
          console.log(`${shot}\n  before: ${shown.before.replace(/\s+/g, ' ').slice(0, 400)}\n  after: ${shown.after.replace(/\s+/g, ' ').slice(0, 400)}`);
          if (errors.length) { console.error(errors.join('\n')); }
          await page.close();
        }
      }
      return 0;
    } finally { await browser.close(); }
  }
}
if (import.meta.main) { process.exit(await ExpeditionSheets.main(process.argv.slice(2))); }
