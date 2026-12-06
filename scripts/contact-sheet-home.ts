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
// and the loft's page as it is drawn: the shelf (a find set on it), the chest, the night in one's own bed.
//   bun scripts/contact-sheets.ts --walks home --sizes 1280x800,390x844
export class SheetHome {
  private static kept?: Promise<string>; private static healed?: Promise<string>;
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
    // The rows of rest and of healing, each with its sign (the owner, 6 December, R2; OR-7898): the night in one's own
    // bed under the moon, above; the town's healer's care under the cross, where she is.
    const healer = await (SheetHome.healed ??= SheetHome.healer());
    await cam.step('healer', 'The healer, her care marked with the cross', async () => {
      await page.evaluate(`window.kyrieMono.resume(${JSON.stringify(healer)})`);
      await page.waitForSelector('[data-mode="explore"]', { timeout: 120000 });
      await d.settle();
    });
    await cam.step('healer-talk', 'Talking with the healer: her care under the cross', async () => {
      await page.locator('.choice-row', { hasText: /^Talk to / }).first().click();
      await d.settle();
    });
    await cam.step('healer-care', 'What she offers: her care under the cross', async () => {
      await page.locator('.choice-row', { hasText: /^Something else/ }).first().click();
      await d.settle();
      await page.locator('.choice-row', { hasText: /^Trade/ }).first().click();
      await d.settle();
    });
    await page.close();
  }
  // A new life in s0 standing where the town's healer offers her care, hurt.
  private static async healer(): Promise<string> {
    const host = new EngineHost(() => undefined);
    await host.handle({ kind: 'begin', campaign: 'world', seed: 's0', opening: 'none',
      party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] });
    const held = host as unknown as { session: PlaySession }, w = held.session.campaign.world;
    const care = new Set(w.related('serviceOf').filter(r => r.args[1] === 'healing').map(r => r.args[0]!));
    const who = w.related('offers').find(r => care.has(r.args[1]!))?.args[0];
    const at = who && w.one('at', who);
    if (!at) { throw new Error('no healer in s0'); }
    const kept = held.session.checkpoint(), save = kept.save;
    const world = new World(save.module, save.state.world).apply([{ kind: 'assert',
      call: ModuleWriter.call('at', 'party', at) }]);
    save.state.world = world.snapshot;
    held.session = PlaySession.resume(JSON.parse(JSON.stringify(kept)) as typeof kept);
    return await host.handle({ kind: 'checkpoint' }) as string;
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
      { kind: 'assert', call: ModuleWriter.call(home, 'party') },
      // Bought, the rent never lapses (as the buying sets it): unset, it lapsed at once, and the room was kept no more.
      { kind: 'set', call: ModuleWriter.call(`${t}_rent_until`, 'party'), value: ModuleWriter.number(1000000) }]);
    save.state.world = CreatureFacts.project(world, save.definition!.actors,
      new CreatureStore(ItemCatalog.of(save.module.catalog), save.creatures)).snapshot;
    held.session = PlaySession.resume(JSON.parse(JSON.stringify(kept)) as typeof kept);
    // A find set on the shelf over the bed, as a player sets it, so that the shelf shows its keeping.
    const w = held.session.campaign.world;
    const owned = w.related('ownedItem').filter(r => w.test(ModuleWriter.call('memberOf', r.args[1]!, 'party')))
      .map(r => r.args[0]!);
    const find = owned.find(i => /axe|sword|mace|spear|bow/.test(i)) ?? owned[0];
    const shelf = `${t}_room_shelf`;
    if (find) { await host.handle({ kind: 'perform', command: `put_in(${find},${shelf})` }); }
    return await host.handle({ kind: 'checkpoint' }) as string;
  }
}
