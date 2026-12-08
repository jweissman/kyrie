/// <reference lib="dom" />
// The minimal Studio's demonstration (OR-8136), measured: the oubliette begun on the page at ?studio, the pit lit and
// the straw felt through; a question added to Wenna in the scene script and saved; the save linted by the studio's
// server and the game's commands replayed to the same point in the page; the question asked. Prints each stage's wall
// time from the save, and takes the desk open at 1280 and 390 (contact sheets) before and after. Needs `bin/kyrie
// studio --port <port>` running from this tree; restores the script after.
//   bun scripts/studio-demo.ts [--port 8099] [--out <dir>]
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import type { Page } from 'playwright-core';
import { MonoBrowser } from '../test/support/mono-browser';

interface Shape { label: string; command?: string }
class StudioDemo {
  static readonly scene = resolve(import.meta.dir, '../data/openings/oubliette/opening.scene');
  static readonly question = 'Ask Wenna why the wheel stands still';
  static readonly added = `---
SCENE wenna-wheel with wenna
> [id wenna_wheel] [once] ${StudioDemo.question}
WENNA. Morrow's men drove a spoke through the paddles at midnight. Father says it cracks the axle if they turn it.
`;
  static readonly lit = ['oubliette__strike_light', 'oubliette__strike_second', 'oubliette__strike_last',
    'oubliette__feel_straw'];
  constructor(private readonly page: Page, private readonly out: string) {}
  static async main(args: string[]) {
    const port = Number(args[args.indexOf('--port') + 1] ?? 0) || 8099;
    const out = resolve(args[args.indexOf('--out') + 1] ?? 'out/studio-demo');
    await mkdir(out, { recursive: true });
    const browser = await MonoBrowser.launch(), was = await readFile(StudioDemo.scene, 'utf8');
    try {
      const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
      await page.goto(`http://localhost:${port}/mono.html?studio`);
      await new StudioDemo(page, out).run(was);
    } finally {
      await writeFile(StudioDemo.scene, was);
      await browser.close();
    }
  }
  private async run(was: string) {
    const page = this.page;
    await page.waitForFunction(() => 'kyrieMono' in window);
    await page.evaluate(`window.kyrieMono.begin(${JSON.stringify({ campaign: 'world', seed: 's0', origin: 'order',
      opening: 'oubliette', party: [{ name: 'Aud', raceId: 'human', classId: 'warrior' }] })})`);
    await page.waitForFunction(() => (window as unknown as { kyrieMono: { inspect(): { mode: string } } }).kyrieMono
      .inspect().mode === 'explore', undefined, { timeout: 180000 });
    for (const command of StudioDemo.lit) { await this.act(command); }
    // The game said to the server, and its world's errors read, before the save.
    await page.waitForTimeout(12000);
    await this.sheets('before');
    const edited = was.replace('cast: captain (Captain Morrow)', 'cast: captain (Captain Morrow), wenna (Wenna Hale)')
      + StudioDemo.added;
    const saved = Date.now();
    await writeFile(StudioDemo.scene, edited);
    await page.waitForFunction(() => !!(window as unknown as { kyrieStudio?: unknown }).kyrieStudio, undefined,
      { timeout: 120000 });
    const replayed = Date.now() - saved;
    const studio = await page.evaluate(() => (window as unknown as { kyrieStudio: Record<string, number> }).kyrieStudio);
    // Turned to Wenna, as a player would, and the question asked in her talk.
    const talk = (await this.choices()).find(c => c.label === 'Talk to Wenna Hale');
    if (talk?.command) { await this.act(talk.command); }
    let offered = await this.choices(), row = offered.find(c => c.label.startsWith(StudioDemo.question));
    // Four rows to a page: the rest turned to by the page's own Something else….
    for (let n = 0; !row && n < 4; n++) {
      const more = offered.find(c => c.label.startsWith('Something else'));
      if (!more?.command) { break; }
      await this.act(more.command);
      offered = await this.choices(); row = offered.find(c => c.label.startsWith(StudioDemo.question));
    }
    if (!row?.command) { throw new Error(`the question is not offered after the replay: ${offered.map(c => c.label).join('; ')}`); }
    await this.act(row.command);
    const asked = Date.now() - saved;
    await page.waitForTimeout(1500);
    const told = await page.evaluate(() => document.body.innerText);
    console.log(JSON.stringify({ lint: studio.lint, replay: Math.round(studio.replay ?? 0),
      page: Math.round(studio.page ?? 0), steps: `${studio.steps}/${studio.of}`, saveToReplayedFrame: replayed,
      saveToAnswered: asked, answered: told.includes('drove a spoke') }));
    await this.sheets('after');
  }
  private async choices(): Promise<Shape[]> {
    return this.page.evaluate(() => (window as unknown as { kyrieMono: { inspect(): { choices: Shape[] } } })
      .kyrieMono.inspect().choices);
  }
  private async act(command: string) {
    await this.page.evaluate(c => (window as unknown as { kyrieMono: { act(c: string, s: string): void } })
      .kyrieMono.act(c, ''), command);
    await this.page.waitForFunction(() => !(window as unknown as { kyrieMono: { inspect(): { pending?: boolean } } })
      .kyrieMono.inspect().pending);
    await this.page.waitForTimeout(400);
  }
  // The desk open at both sizes.
  private async sheets(name: string) {
    for (const [w, h] of [[1280, 800], [390, 844]] as const) {
      await this.page.setViewportSize({ width: w, height: h });
      await this.page.waitForTimeout(400);
      await this.page.screenshot({ path: join(this.out, `${name}-${w}-closed.png`) });
      await this.page.click('.studio-mark');
      await this.page.waitForTimeout(1200);
      await this.page.screenshot({ path: join(this.out, `${name}-${w}.png`) });
      await this.page.click('.studio-mark');
    }
    await this.page.setViewportSize({ width: 1280, height: 800 });
  }
}
await StudioDemo.main(process.argv.slice(2));
