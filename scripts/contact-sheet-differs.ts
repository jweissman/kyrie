/// <reference lib="dom" />
import type { Page } from 'playwright-core';
import { GeneratedWorld } from '../test/support/generated';
import { MonoBrowser } from '../test/support/mono-browser';
import type { MonoDriver } from '../test/support/mono-driver';
import { EngineHost } from '../web/engine/engine-host';
import { SheetWalks, type SheetRun } from './contact-sheet-walks';

// What two lives of one country meet on s0 for who they are (OR-11380), as standing-starts.pin walks them: a
// thief who was a sailor and a commoner (the old hand of the barges at the inn, the scratched lock, the store that
// will not serve him and the water carried for it, the mark by the way to the robbers' camp), and a mage who was a
// scribe and an aristocrat (the store open to her, the wrong jar, the shrine's library). Each is walked headlessly to
// where a leg begins, and the page takes up its save there and presses what a player would.
//   bun scripts/contact-sheets.ts --walks differs --sizes 1280x800,390x844
type Press = [name: string, caption: string, row: RegExp];
interface Leg { id: string; caption: string; life: Record<string, string>; to: string; put?: true; presses: Press[] }
export class SheetDiffers {
  static readonly thief = { standing: 'commoner', trade: 'sailor', calling: 'thief' };
  static readonly mage = { standing: 'aristocrat', trade: 'scribe', calling: 'mage' };
  static readonly legs: Leg[] = [
    { id: 'thief-inn', caption: 'The thief on the landing', life: this.thief, to: 'green', presses: [
      ['in', 'Into the inn', /^exit:region__s1_taproom$/],
      ['known', 'Thea, who worked the same barges', /^(Talk to Thea|Thea: )/],
      ['helped', 'Her ring fetched', /^Fetch Thea/],
      ['left', 'Thea left', /^(Take your leave|Leave it there)/],
      ['innkeeper', 'Finnan, of the scratched lock', /^(Talk to Finnan|Finnan: )/],
      ['bound', 'Finnan answered', /^Say you are going up to the old stones/],
      ['alone', 'Finnan answered again', /^Say you go better alone/],
      ['shown', 'The lock shown', /^Tell Finnan the lock/]] },
    { id: 'thief-store', caption: 'The thief on the landing', life: this.thief, to: 'green', presses: [
      ['in', 'Into the store, which will not serve him', /^exit:region__s1_shop$/],
      ['refused', 'Levan, asked', /^(Talk to Levan|Levan: )/],
      ['trade', 'Trade with her', /^trade$/],
      ['shut', 'Why nothing is sold', /^Buy…$/],
      ['carried', 'The water carried', /^Carry water for/]] },
    { id: 'mage-store', caption: 'The mage on the landing', life: this.mage, to: 'green', presses: [
      ['in', 'Into the store, open to her', /^exit:region__s1_shop$/],
      ['served', 'Levan, to whom she is good custom', /^(Talk to Levan|Levan: )/],
      ['jar', 'The wrong jar, pointed out', /^Tell \w+ a jar is marked wrong/]] },
    { id: 'mage-shrine', caption: 'The mage on the landing', life: this.mage, to: 'green', presses: [
      ['in', 'Into the shrine', /^exit:region__s1_shrine$/],
      ['letter', 'Samwise, given the letter', /^(Talk to Samwise|Samwise: |Give Samwise)/],
      ['known', 'Answered, whose library she read in', /^Tell Samwise how far you have come/],
      ['cheese', 'What the cheese came in, read', /^Read the wrapping/]] },
    { id: 'thief-deep', caption: 'The thief at the stair under the stones', life: this.thief, to: 'ud', put: true, presses: [
      ['light', 'A candle lit', /^Light a candle$/],
      ['noticed', 'The mark by the way to the robbers', /^exit:region__s1_ud_barrow_mouth$/],
      ['band', 'The robbers, and the sign he can give them', /^exit:region__s1_ud_barrow_robbers$/]] }];
  private static kept?: Promise<string[]>;
  static saves(): Promise<string[]> { return SheetDiffers.kept ??= SheetDiffers.walked(); }
  private static async walked(): Promise<string[]> {
    const saves: string[] = [];
    for (const leg of SheetDiffers.legs) {
      const host = new EngineHost(() => undefined);
      await host.handle({ kind: 'world', seed: 's0' });
      for (const [step, value] of Object.entries(leg.life)) { await host.handle({ kind: 'creation', step, value } as never); }
      await host.handle({ kind: 'set-out', opening: 'none' } as never);
      // Nobody has told of the way down yet: the company is stood by it.
      if (leg.put) { GeneratedWorld.put(host.played!, `s1_${leg.to}`); } else { await GeneratedWorld.travel(host.played!, `s1_${leg.to}`); }
      saves.push(await host.handle({ kind: 'checkpoint' }) as string);
    }
    return saves;
  }
  static async walk(run: SheetRun): Promise<void> {
    const saves = await SheetDiffers.saves();
    for (const [n, leg] of SheetDiffers.legs.entries()) {
      const { page, driver: d } = await MonoBrowser.page(run.browser, run.size, { site: run.site, query: '', reduced: run.reduced });
      page.setDefaultTimeout(30000);
      const cam = SheetWalks.camera(run, page, 'differs', d);
      await cam.step(leg.id, leg.caption, async () => {
        await page.waitForFunction(() => 'kyrieMono' in window);
        await page.evaluate(`window.kyrieMono.resume(${JSON.stringify(saves[n]!)})`);
        await page.waitForSelector('.stage[data-mode]', { timeout: 120000 });
        await d.settle();
      });
      for (const [id, caption, press] of leg.presses) {
        await cam.step(`${leg.id}-${id}`, caption, () => SheetDiffers.press(page, d, press, id));
      }
      await page.close();
    }
  }
  // A row pressed where the page has it; the trade opened from whichever page of the talk it is on, and put by; and
  // the compass, where a way was taken from it, put away, so that the place come into is pictured at rest.
  private static async press(page: Page, d: MonoDriver, row: RegExp, id: string): Promise<void> {
    const back = '[data-action="trade-back"]', trade = '[data-action="trade"]', more = '[data-action="more-talk"]';
    // Put by before anything but its own Buy… and Sell….
    if (id !== 'shut') { while (await page.locator(back).count()) { await d.click(back); await d.settle(); } }
    if (id === 'trade') {
      for (let n = 0; n < 4 && !await page.locator(trade).count(); n++) { await d.click(more); await d.settle(); }
      return d.click(trade);
    }
    // Left by the cross in the corner, where no row of the talk is its leave.
    const cross = page.locator('[data-control="talk-away"]');
    if (id === 'left' && await cross.count()) { return cross.first().click(); }
    if (id === 'shut') { return d.click('.trading .choice-row >> nth=0'); }
    await d.pick(c => row.test(c.id) || row.test(c.label), id);
    if (await page.locator('.opens-compass[aria-expanded="true"]').count()) { await d.click('.opens-compass'); }
  }
}
