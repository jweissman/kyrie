import { MonoBrowser } from '../test/support/mono-browser';
import { SheetWalks, type SheetRun } from './contact-sheet-walks';
import { shrine } from './performance/decision-quarters-trial';
let saved: Promise<string> | undefined;
export async function shrineWalk(run: SheetRun) {
  saved ??= shrine().then(({checkpoint}) => JSON.stringify({checkpoint}));
  const { page, driver } = await MonoBrowser.page(run.browser, run.size, {site:run.site, query:'', pointer:run.size.width===390});
  const cam = SheetWalks.camera(run,page,'shrine-trial',driver);
  await page.waitForFunction(() => 'kyrieMono' in window);
  await page.evaluate('window.kyrieMono.resume(' + JSON.stringify(await saved) + ')');
  await cam.step('leave','Clovis has answered the ranger’s questions', async () => {
    await page.getByText('Take your leave of Clovis', {exact:true}).first().waitFor({timeout:30000});
  });
  await cam.step('more','The old questions and the counter remain available', async () => {
    await page.getByText('Something else…',{exact:true}).first().click();
    await page.getByText('Ask Clovis again what lies past the porch',{exact:true}).first().waitFor();
  });
  await page.close();
}
