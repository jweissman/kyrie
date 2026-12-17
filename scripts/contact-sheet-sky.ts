/// <reference lib="dom" />
import { EngineHost } from '../web/engine/engine-host';
import type { Frame } from '../src/creation/protocol';
import type { Choice } from '../src/presentation/choice-list';
import { MonoBrowser } from '../test/support/mono-browser';
import { SheetWalks, type SheetRun } from './contact-sheet-walks';

// The sky instrument opened (OR-9700): a thief on s0 at the first town's green after dark, lying back to watch the sky,
// which opens the instrument for the next frame (Instrument.open) and the page draws it as the scene's surface, the
// moon by the engine's age of it and its reading in the head; then a mage, who reads the stars, the sign's emblem
// beside the reading (bun scripts/contact-sheets.ts --walks sky --sizes 1280x800,390x844).
export class SheetSky {
  private static kept = new Map<string, Promise<string>>();
  static async walk(run: SheetRun): Promise<void> {
    for (const calling of ['thief', 'mage']) {
      const text = await SheetSky.saved(calling);
      const { page, driver: d } = await MonoBrowser.page(run.browser, run.size, { site: run.site, query: '',
        reduced: run.reduced });
      page.setDefaultTimeout(30000);
      const cam = SheetWalks.camera(run, page, `sky-${calling}`, d);
      await cam.step('open', `Lying back to watch the sky, a ${calling}: the sky instrument open`, async () => {
        await page.waitForFunction(() => 'kyrieMono' in window);
        await page.evaluate(`window.kyrieMono.resume(${JSON.stringify(text)})`);
        await page.waitForSelector('[data-mode="explore"]', { timeout: 120000 });
        await page.waitForSelector('.sky-open', { timeout: 30000 });
        await d.settle();
      });
      await page.close();
    }
  }
  static saved(calling: string): Promise<string> {
    let kept = SheetSky.kept.get(calling);
    if (!kept) { kept = SheetSky.save(calling); SheetSky.kept.set(calling, kept); }
    return kept;
  }
  // The save: a new life on s0, put on the first town's green, the day waited out, and the sky watched.
  static async save(calling: string): Promise<string> {
    const host = new EngineHost(() => undefined);
    let f = await host.handle({ kind: 'begin', campaign: 'world', seed: 's0', opening: 'none',
      party: [{ name: 'Wenna', raceId: 'human', classId: calling }] }) as Frame;
    const landing = /^To the landing at Streamhold/;
    if (SheetSky.row(f, landing)) { f = await SheetSky.to(host, f, landing); }
    for (let n = 0; n < 6 && !SheetSky.row(f, /^Lie back and watch the sky/); n++) {
      f = await SheetSky.to(host, f, /^Wait until dark/);
    }
    f = await SheetSky.to(host, f, /^Lie back and watch the sky/);
    if (!f.leaf.instruments?.some(i => i.id === 'sky' && i.open)) { throw new Error('the sky did not open'); }
    return await host.handle({ kind: 'checkpoint' }) as string;
  }
  private static rows(f: Frame): Choice[] {
    const r = f.question?.resting;
    return SheetSky.flat(r ? [...r.choices, ...r.sections.flatMap(x => x.choices),
      ...r.scene.subjects.flatMap(x => x.choices)] : []);
  }
  private static flat(cs: readonly Choice[]): Choice[] {
    return cs.flatMap(c => [c, ...SheetSky.flat(c.children ?? [])]);
  }
  private static row(f: Frame, label: RegExp) { return SheetSky.rows(f).find(c => c.command && label.test(c.label)); }
  private static async to(host: EngineHost, f: Frame, label: RegExp): Promise<Frame> {
    const row = SheetSky.row(f, label);
    if (!row?.command) { throw new Error(`no row ${label} at ${f.screen.place.id}`); }
    const asked = row.command.startsWith('travel:') ? { kind: 'travel' as const, destination: row.command.slice(7) }
      : { kind: 'perform' as const, command: row.command };
    return await host.handle(asked) as Frame;
  }
}

