/// <reference lib="dom" />
import { EngineHost } from '../web/engine/engine-host';
import { PlaySession } from '../src/session/play-session';
import { DrawnWorld } from '../src/composition/drawn-world';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { CreatureFacts } from '../src/campaign/creature-facts';
import { CreatureStore } from '../src/creature-store';
import { ItemCatalog } from '../src/item-catalog';
import { ModuleWriter, World } from 'kyr-lang';
import { MonoBrowser } from '../test/support/mono-browser';
import { SheetWalks, type SheetRun } from './contact-sheet-walks';

// A line known for sure, marked in the Atlas's deep blue (OR-4916, OR-4915): the first hour's old woods, a keen
// seventeenth-level ranger put at the boar's wallow (s0's world, the company put there: the wallow is found by its
// tracks, a walk away), as the painted page draws it and as the Spectrum does; the bristles' and the bed's lines marked
// beside them, the mud's not.
//   bun scripts/contact-sheets.ts --walks sure --sizes 1366x650,390x844
export class SheetSure {
  private static kept?: Promise<string>;
  static async walk(run: SheetRun): Promise<void> {
    const text = await (SheetSure.kept ??= SheetSure.save());
    for (const [render, query] of [['mono', ''], ['spectrum', '?render=spectrum']] as const) {
      const { page, driver: d } = await MonoBrowser.page(run.browser, run.size, { site: run.site, query,
        reduced: run.reduced });
      page.setDefaultTimeout(30000);
      const cam = SheetWalks.camera(run, page, `sure-${render}`, d);
      // A painted page on a phone tells a place at rest by its first line (Told.room), so the wallow's sure lines,
      // its second and third, are not told there (OR-4919): pictured as it stands.
      const told = render === 'spectrum' || run.size.width >= 600;
      await cam.step('wallow', `The boar's wallow to a keen ranger, ${render}: ${told ? 'the bristles and the bed known for sure'
        : 'the place by its first line, the sure lines untold (OR-4919)'}`, async () => {
        await page.waitForFunction(() => 'kyrieMono' in window);
        await page.evaluate(`window.kyrieMono.resume(${JSON.stringify(text)})`);
        await page.waitForSelector('[data-mode="explore"], [data-region="box"]', { timeout: 120000 });
        if (told) { await page.waitForSelector('.sure-mark', { timeout: 30000 }); }
        await d.settle();
      });
      await page.close();
    }
  }
  // The save: a new life in s0, Ione the ranger, keen (wisdom 18, seventeenth level: her watch
  // 20, the bristles' line in s0 at 15), put at the old woods' wallow.
  static async save(): Promise<string> {
    const host = new EngineHost(() => undefined);
    await host.handle({ kind: 'begin', campaign: 'world', seed: 's0',
      party: [{ name: 'Ione', raceId: 'human', classId: 'ranger', level: 17, rolled: { strength: 10, dexterity: 10,
        constitution: 10, intelligence: 10, wisdom: 18, charisma: 10 } }] });
    const held = host as unknown as { session: PlaySession }, kept = held.session.checkpoint(), save = kept.save;
    const wallow = save.module.entities.find(e => e.id.endsWith('_wood_wallow'))?.id;
    if (!wallow) { throw new Error('no wallow in s0'); }
    const world = new World(save.module, save.state.world).apply([
      { kind: 'assert', call: ModuleWriter.call('at', 'party', wallow) }]);
    save.state.world = CreatureFacts.project(world, save.definition!.actors,
      new CreatureStore(ItemCatalog.of(save.module.catalog), save.creatures)).snapshot;
    held.session = DrawnWorld.again(PlaySession.resume(JSON.parse(JSON.stringify(kept)) as typeof kept),
      NodeBundleSource.shared);
    return await host.handle({ kind: 'checkpoint' }) as string;
  }
}
