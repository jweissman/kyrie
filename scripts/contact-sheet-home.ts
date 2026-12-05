/// <reference lib="dom" />
import { EngineHost } from '../web/engine/engine-host';
import { PlaySession } from '../src/session/play-session';
import { CreatureFacts } from '../src/campaign/creature-facts';
import { CreatureStore } from '../src/creature-store';
import { ItemCatalog } from '../src/item-catalog';
import { ModuleWriter, World } from 'kyr-lang';
import { MonoBrowser } from '../test/support/mono-browser';
import { SheetWalks, type SheetRun } from './contact-sheet-walks';

// The home (OR-7713, the found family): the loft over the herb-wife's house in s0's reference town, bought outright,
// as the save a player opens (the company put up in it, the loft its own: the walk would otherwise be an expedition),
// and the loft's page as it is drawn: the shelf, the chest, the night in one's own bed.
//   bun scripts/contact-sheets.ts --walks home --sizes 1280x800,390x844
export class SheetHome {
  private static kept?: Promise<string>;
  static async walk(run: SheetRun): Promise<void> {
    const text = await (SheetHome.kept ??= SheetHome.save());
    const { page, driver: d } = await MonoBrowser.page(run.browser, run.size, { site: run.site, query: '',
      reduced: run.reduced });
    page.setDefaultTimeout(30000);
    const cam = SheetWalks.camera(run, page, 'home', d);
    await cam.step('loft', 'The loft, the company\'s own', async () => {
      await page.waitForFunction(() => 'kyrieMono' in window);
      await page.evaluate(`window.kyrieMono.resume(${JSON.stringify(text)})`);
      await page.waitForSelector('[data-mode="explore"]', { timeout: 120000 });
      await d.settle();
    });
    await page.close();
  }
  // The save: a new life in s0, put up in the reference town's loft, bought.
  private static async save(): Promise<string> {
    const host = new EngineHost(() => undefined);
    await host.handle({ kind: 'begin', campaign: 'world', seed: 's0',
      party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] });
    const held = host as unknown as { session: PlaySession }, kept = held.session.checkpoint(), save = kept.save;
    const before = new World(save.module, save.state.world);
    // The loft's own relation, beside its rent (others end in _home too: a merchant's heard_home).
    const names = new Set(save.module.relations.map(r => r.name));
    const home = [...names].find(p => /_home$/.test(p) && names.has(p.replace(/_home$/, '_rented'))) ?? '';
    const t = home.replace(/_home$/, ''), room = `${t}_room`;
    if (!t) { throw new Error('no home in s0'); }
    const world = before.apply([{ kind: 'assert', call: ModuleWriter.call('at', 'party', room) },
      { kind: 'assert', call: ModuleWriter.call(`${t}_rented`, 'party') },
      { kind: 'assert', call: ModuleWriter.call('keepsRoom', 'party', room) },
      { kind: 'assert', call: ModuleWriter.call(home, 'party') }]);
    save.state.world = CreatureFacts.project(world, save.definition!.actors,
      new CreatureStore(ItemCatalog.of(save.module.catalog), save.creatures)).snapshot;
    held.session = PlaySession.resume(JSON.parse(JSON.stringify(kept)) as typeof kept);
    return await host.handle({ kind: 'checkpoint' }) as string;
  }
}
