/// <reference lib="dom" />
import { PlayTool } from '../src/cli/play-tool';
import { Runner, type Said } from '../src/cli/runner';
import type { PlaySession } from '../src/session/play-session';
import { MonoBrowser } from '../test/support/mono-browser';
import { RunnerFind } from '../test/support/runner-find';
import { EngineHost } from '../web/engine/engine-host';
import { SheetWalks, type SheetRun } from './contact-sheet-walks';

// The herbs' errand on s0 (OR-11051): the morning after the first descent, the one who knows herbs asked and asking
// for a bunch; the ride where it grows; and the talk where it is steeped. The life is walked headlessly to each of the
// three, and the page takes up its save there (kyrieMono.resume).
//   bun scripts/contact-sheets.ts --walks herbs --sizes 1280x800,390x844
export class SheetHerbs {
  // Each leg's save, and what the page then presses there, pictured in its turn.
  private static readonly legs: { id: string; caption: string; ways: string[]; did?: RegExp;
    press: [string, string, RegExp] }[] = [
    { id: 'morning', caption: 'The morning after the first descent', ways: [], did: /^(Talk to Finnan|Finnan: )/,
      press: ['asked', 'His talk: a bunch asked for', /^(Talk to Finnan|Finnan: )/] },
    { id: 'ride', caption: 'The old ride, the woundwort up', ways: ['wood_ride'], did: /^Pick the woundwort$/,
      press: ['picked', 'The bunch picked', /^Pick the woundwort$/] },
    { id: 'back', caption: 'Back with the bunch', ways: ['taproom'],
      press: ['steeped', 'The herbs steeped, for no coin', /^Have Finnan steep your herbs/] }];
  private static kept?: Promise<string[]>;
  static saves(): Promise<string[]> { return SheetHerbs.kept ??= SheetHerbs.walked(); }
  private static async walked(): Promise<string[]> {
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', 's0', '--as', 'human/warrior/Wenna',
      '--opening', 'none']));
    const r = new Runner(journey.session), saves: string[] = [];
    let s = await SheetHerbs.to(r, r.said('look'), ['green', 'wood_edge', 'wood_ride', 'wood_stones', 'ud',
      'wood_stones', 'taproom']);
    for (const wait of [/^Wait until dark/, /^Wait until first light/]) { s = await RunnerFind.act(r, s, wait); }
    for (const leg of SheetHerbs.legs) {
      s = await SheetHerbs.to(r, s, leg.ways);
      saves.push(await SheetHerbs.save(journey.session));
      if (leg.did) { await RunnerFind.act(r, s, leg.did); s = r.said('look'); }
    }
    return saves;
  }
  // The way out by its door, or, once been there, the road told whole.
  private static async to(r: Runner, from: Said, ways: string[]): Promise<Said> {
    let s = from;
    for (const way of ways) {
      const id = [...s.offer.primary, ...s.offer.rest].map(o => o.id)
        .find(o => o === `exit:region__s1_${way}` || o === `travel:region__s1_${way}`);
      const said = await r.ask(JSON.stringify({ act: id ?? way }));
      if ('error' in said) { throw new Error(`${way}: ${said.error}`); }
      s = await RunnerFind.heard(r, said);
    }
    return s;
  }
  private static async save(session: PlaySession): Promise<string> {
    const host = new EngineHost(() => undefined);
    (host as unknown as { session: PlaySession }).session = session;
    return await host.handle({ kind: 'checkpoint' }) as string;
  }
  static async walk(run: SheetRun): Promise<void> {
    const saves = await SheetHerbs.saves();
    for (const [n, leg] of SheetHerbs.legs.entries()) {
      const { page, driver: d } = await MonoBrowser.page(run.browser, run.size, { site: run.site, query: '', reduced: run.reduced });
      page.setDefaultTimeout(30000);
      const cam = SheetWalks.camera(run, page, 'herbs', d);
      await cam.step(leg.id, leg.caption, async () => {
        await page.waitForFunction(() => 'kyrieMono' in window);
        await page.evaluate(`window.kyrieMono.resume(${JSON.stringify(saves[n]!)})`);
        await page.waitForSelector('.stage[data-mode]', { timeout: 120000 });
        await d.settle();
      });
      const [id, caption, press] = leg.press;
      await cam.step(id, caption, () => d.pick(c => press.test(c.label), id));
      await page.close();
    }
  }
}
