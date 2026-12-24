/// <reference lib="dom" />
import { EngineHost } from '../web/engine/engine-host';
import { PlaySession } from '../src/session/play-session';
import { CreatureFacts } from '../src/campaign/creature-facts';
import { CreatureStore } from '../src/creature-store';
import { ItemCatalog } from '../src/item-catalog';
import { ModuleWriter, World } from 'kyr-lang';
import type { Page } from 'playwright-core';
import { MonoBrowser } from '../test/support/mono-browser';
import { FightSave } from '../test/support/fight-save';
import { SheetWalks, type SheetRun } from './contact-sheet-walks';

// The fight's turn (OR-1971; cold round F6: the hall of the bones' three swift banshees fought some 27 rounds, the way
// out never said): the reference dungeon's hall, a warrior alone in it and the long gallery's banshees come on him, as
// the save a player opens (s0's world, the company put there and the banshees with it: the walk would otherwise be an
// hour of play), then their fight fought by the company's own tactics (T) until its turn, and the turn as the page
// draws it: the words in the beat, Flee beside Attack.
//   bun scripts/contact-sheets.ts --walks turn --sizes 1280x800,390x844
export class SheetTurn {
  private static kept?: Promise<string>;
  static async walk(run: SheetRun): Promise<void> {
    const text = await (SheetTurn.kept ??= SheetTurn.save());
    const { page, driver: d } = await MonoBrowser.page(run.browser, run.size, { site: run.site, query: '',
      reduced: run.reduced });
    page.setDefaultTimeout(30000);
    const cam = SheetWalks.camera(run, page, 'turn', d);
    await cam.step('hall', 'The hall of the bones, the swift banshees come on Ulf', async () => {
      await page.waitForFunction(() => 'kyrieMono' in window);
      await page.evaluate(`window.kyrieMono.resume(${JSON.stringify(text)})`);
      await page.waitForSelector('[data-mode="explore"]', { timeout: 120000 });
      await d.settle();
    });
    // A candle lit, as Ulf's was in F6: the banshees, seen, come on him at once; a warrior made since carries none, and
    // falls on them in the dark, as the place offers.
    await cam.step('fight', 'The banshees met: a candle lit, or Ulf falling on them in the dark', async () => {
      const offered = await d.offered(), candle = offered.find(c => /^light:.*candle/.test(c.id));
      const attack = offered.find(c => /_gallery_dwellers\/0:Attack$/.test(c.id));
      const act = candle ?? attack;
      if (!act) { throw new Error('neither a candle nor the banshees to fall on'); }
      await d.pick(c => c.id === act.id, act.label);
      await page.waitForSelector('.fight', { timeout: 30000 });
    });
    // Its turn where the blows barely bite (the grind's line, Flee beside Attack), or, where the banshees overbear him
    // first (a warrior made since fights them in the dark), the fight lost and its way on: either a page of the fight.
    await cam.step('turn', 'The fight\'s turn, or its end: Flee beside Attack, or the way on', async () => {
      for (let i = 0; i < 40 && !await SheetTurn.turned(page); i++) {
        if (!await page.locator('.fight').count()) { break; }
        await d.key('t'); await d.settle();
      }
      if (!await SheetTurn.turned(page)) { throw new Error('neither the fight\'s turn nor its end'); }
    });
    await page.close();
  }
  // Whether the fight has come to its turn (the grind's line) or to its end (its way on).
  static turned(page: Page): Promise<number> {
    return page.locator('[data-region="grind"], [data-choice="onward"]').count();
  }
  // The save: a new life in s0, Ulf the warrior, put in the hall of the bones with the long gallery's banshees there,
  // its keeper gone; Ulf with a candle to light, his own or one given him (FightSave.candled),
  // and of the fourth level, who stands long enough against three banshees for the fight to come to its turn.
  private static async save(): Promise<string> {
    const host = new EngineHost(() => undefined);
    await host.handle({ kind: 'begin', campaign: 'world', seed: 's0',
      party: [{ name: 'Ulf', raceId: 'human', classId: 'warrior', level: 4 }] });
    const held = host as unknown as { session: PlaySession }, kept = held.session.checkpoint(), save = kept.save;
    const halls = 'region__s1_ud_halls', room = `${halls}_bone_hall`, band = `${halls}_gallery_dwellers`;
    const candle = FightSave.candled(save, new World(save.module, save.state.world));
    const before = new World(save.module, save.state.world);
    const world = before.apply([{ kind: 'assert', call: ModuleWriter.call('at', 'party', room) }, ...candle,
      { kind: 'retract', call: ModuleWriter.call('at', `${room}_dwellers`, room) },
      { kind: 'retract', call: ModuleWriter.call('at', band, before.one('at', band) ?? '') },
      { kind: 'assert', call: ModuleWriter.call('at', band, room) }]);
    save.state.world = CreatureFacts.project(world, save.definition!.actors,
      new CreatureStore(ItemCatalog.of(save.module.catalog), save.creatures)).snapshot;
    held.session = PlaySession.resume(JSON.parse(JSON.stringify(kept)) as typeof kept);
    return await host.handle({ kind: 'checkpoint' }) as string;
  }
}
