/// <reference lib="dom" />
import type { PlaySession } from '../src/session/play-session';
import { AbbeyTold } from '../test/support/abbey-told';
import { MonoBrowser } from '../test/support/mono-browser';
import { EngineHost } from '../web/engine/engine-host';
import { SheetWalks, type SheetRun } from './contact-sheet-walks';

// The story of a laid abbey (OR-13860, OR-13863): its porter and his key; the prior shown the lock; the choice between
// him and the copyist, neither of them in gold; and the gate on the next day, as each of the two leaves it. The life is
// walked headlessly to each, and the page takes up its save there (kyrieMono.resume).
//   bun scripts/contact-sheets.ts --walks abbey --sizes 1280x800,390x844
export class SheetAbbey {
  // Each page taken up, by its save, and the rows then pressed there, pictured in their turn.
  private static readonly pages: { id: string; caption: string; press: [string, string, RegExp][] }[] = [
    { id: 'gate', caption: 'The gate, and its porter', press: [['porter', 'The porter, asked about his black key', /^Talk to /]] },
    { id: 'church', caption: 'The church, with the lock', press: [['prior', 'The prior, shown the lock', /^Talk to /]] },
    { id: 'choice', caption: 'Both heard: the choice', press: [['offered', 'What the prior would have', /^Talk to /]] },
    { id: 'laid', caption: 'The gate the next day, the lock laid away', press: [] },
    { id: 'hung', caption: 'The gate the next day, the lock hung there', press: [] }];
  private static kept?: Promise<Record<string, string>>;
  private static async walked(): Promise<Record<string, string>> {
    const saves: Record<string, string> = {}, prior = await AbbeyTold.start('rowan');
    prior.follow('ask_porter');
    saves.gate = await SheetAbbey.save(prior.s);
    await prior.found();
    prior.follow('ask_prior');
    saves.church = await SheetAbbey.save(prior.s);
    await prior.shown();
    await prior.heard();
    prior.follow('choose');
    saves.choice = await SheetAbbey.save(prior.s);
    await prior.laid();
    await prior.to('gate');
    await prior.nextDay();
    saves.laid = await SheetAbbey.save(prior.s);
    const copyist = await AbbeyTold.start('holly');
    await copyist.learned();
    await copyist.heard();
    await copyist.hung();
    await copyist.to('gate');
    await copyist.nextDay();
    saves.hung = await SheetAbbey.save(copyist.s);
    return saves;
  }
  private static async save(session: PlaySession): Promise<string> {
    const host = new EngineHost(() => undefined);
    (host as unknown as { session: PlaySession }).session = session;
    return await host.handle({ kind: 'checkpoint' }) as string;
  }
  static async walk(run: SheetRun): Promise<void> {
    const saves = await (SheetAbbey.kept ??= SheetAbbey.walked());
    for (const { id, caption, press } of SheetAbbey.pages) {
      const { page, driver: d } = await MonoBrowser.page(run.browser, run.size, { site: run.site, query: '',
        reduced: run.reduced });
      page.setDefaultTimeout(30000);
      const cam = SheetWalks.camera(run, page, 'abbey', d);
      await cam.step(id, caption, async () => {
        await page.waitForFunction(() => 'kyrieMono' in window);
        await page.evaluate(`window.kyrieMono.resume(${JSON.stringify(saves[id]!)})`);
        await page.waitForSelector('.stage[data-mode]', { timeout: 120000 });
        await d.settle();
      });
      for (const [step, said, row] of press) { await cam.step(step, said, () => d.pick(c => row.test(c.label), step)); }
      await page.close();
    }
  }
}
