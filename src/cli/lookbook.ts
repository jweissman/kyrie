// The lookbook (OR-543): its rows made again from the engine (web/lookbook/rows.generated.json), its specimens' markup
// as the game's components draw them (doc/lookbook/specimens.html), and what does not go through the one frame
// (doc/lookbook/frame-census.json, whose count only falls); with --html <dir>, its pages for the site
// (bin/kyrie lookbook [--html out/site/lookbook]). Run it after a change to a component of the page or the rows.
import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { LookbookRows } from './lookbook-rows';
import { LookbookSite } from './lookbook-site';
import { FrameCensus } from './frame-census';

export class LookbookTool {
  static readonly root = resolve(import.meta.dir, '../..');
  static async main(args: string[]): Promise<number> {
    const rows = await LookbookRows.make();
    await writeFile(resolve(this.root, LookbookRows.file), LookbookRows.text(rows));
    await writeFile(resolve(this.root, LookbookSite.snapshot), LookbookSite.specimens(rows));
    const found = FrameCensus.divergences().length, held = FrameCensus.kept().count;
    // The census written only where it has fallen (or with --census, to hold a new one): it never rises unseen.
    if (found <= held || args.includes('--census')) { await writeFile(resolve(this.root, FrameCensus.file), FrameCensus.text()); }
    const at = args.indexOf('--html');
    if (at >= 0) { await LookbookSite.site(resolve(args[at + 1] ?? 'out/site/lookbook')); }
    console.log(`The lookbook: ${rows ? Object.keys(rows.frames).length : 0} frames of rows; ${found} divergences `
      + `from the one frame (held at ${held})`);
    return found > held && !args.includes('--census') ? 1 : 0;
  }
}
