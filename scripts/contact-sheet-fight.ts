/// <reference lib="dom" />
import type { Page } from 'playwright-core';
import { MonoBrowser } from '../test/support/mono-browser';
import { FightSave } from '../test/support/fight-save';
import { FightFit } from '../test/support/fight-fit';
import { SheetWalks, type SheetRun } from './contact-sheet-walks';
import type { MonoDriver } from '../test/support/mono-driver';
import type { SheetCamera } from './contact-sheet-camera';

// The fight's layout (OR-4280): fights of stated shapes as the page first draws them, a company of one to four against
// one to six, each shot and measured (FightFit: what runs past the window or is cut by its own box). KYRIE_FIGHTS
// names the shapes as company x foes (the default the owner's of 29 November, two against three, and the largest).
//   bun scripts/contact-sheets.ts --walks fight --sizes 1744x887,1366x650,1536x730,1920x960,1280x800

import { Tiny } from '../test/support/tiny';
import { ModuleWriter } from 'kyr-lang';
import { EngineHost } from '../web/engine/engine-host';
import type { PlaySession } from '../src/session/play-session';
const howe = `
  Place flutes "the fluted hall" is room at 0, 0 underground.
  Place throne "the high chamber" is room at 1, 0 underground.
  Passage high "the steps up" is steps between flutes and throne.
  Company party "You" of 1 at flutes.
  Person king "the barrow-king" at throne {
    Role "the last king of the Barrow-Kin". Species revenant. Level 1. Temperament territorial. Lair throne.
    Warns "The king on the seat lifts his skull from his chest.".
  }
  Person thane "the barrow-thane" at throne {
    Role "the king's last thane". Species revenant. Level 1. Temperament territorial. Lair throne.
    Warns "The thane by the seat turns his skull toward you.".
  }
  Goal false.`;
const checkpoint = async () => {
  const t = await Tiny.start(howe, { horizon: ['inhabitants', 'belongings'],
    party: [{ name: 'Ama', raceId: 'human', classId: 'warrior' }] });
  await t.perform('light_item(t__party_1__torch)');
  await t.perform('go(t__high,t__throne)');
  t.campaign.commitWorld(t.world.apply([{ kind: 'set', call: ModuleWriter.call('patience', 't__king'),
    value: ModuleWriter.number(0) }]));
  const host = new EngineHost(() => undefined);
  (host as unknown as { session: PlaySession }).session = t.session;
  return await host.handle({kind:'checkpoint'}) as string;
};
export class SheetFight {
  static async walk(run: SheetRun): Promise<void> {
    const text = await checkpoint();
    const { page } = await MonoBrowser.page(run.browser, run.size, {site:run.site,reduced:run.reduced});
    const cam = SheetWalks.camera(run,page,'fight-onset');
    await page.waitForFunction(()=>'kyrieMono' in window);
    await page.evaluate(`window.kyrieMono.resume(${JSON.stringify(text)})`);
    await MonoBrowser.entered(page);
    await page.evaluate("window.kyrieMono.act('light_item(t__party_1__candle)', 'Light the candle')");
    await page.locator('.fight').waitFor({timeout:30000});
    await cam.shot('king','Ama lights the candle and the king attacks');
    const arrival = page.getByText('The barrow-thane comes at you.',{exact:true});
    for (let turn=0; turn<80 && !await arrival.count(); turn++) {
      await page.evaluate('window.kyrieMono.auto()');
      await arrival.first().waitFor({state:'attached',timeout:300}).catch(()=>undefined);
    }
    if (!await arrival.count()) throw new Error('The second fight never announced the thane');
    await cam.shot('thane','The thane arrives between the two fights');
    await page.close();
  }
}
