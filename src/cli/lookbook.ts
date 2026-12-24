// The lookbook (OR-543): its rows made again from the engine (web/lookbook/rows.generated.json), its specimens' markup
// as the game's components draw them (doc/lookbook/specimens.html), and what does not go through the one frame
// (doc/lookbook/frame-census.json, whose count only falls); with --html <dir>, its pages for the site
// (bin/kyrie lookbook [--html out/site/lookbook]). Run it after a change to a component of the page or the rows.
// `bin/kyrie lookbook --check` writes nothing and says where the rows or the specimens kept differ from those made now
// `bin/kyrie lookbook --watch` serves it live while a page is designed (LookbookWatch).
// (test/small/lookbook runs it in a process of its own, so that nothing another spec left drawn is drawn into them).
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { LookbookRows } from './lookbook-rows';
import { LookbookSite } from './lookbook-site';
import { LookbookWatch } from './lookbook-watch';
import { FrameCensus } from './frame-census';
import { AtomicFile } from './atomic-file';
import { Ratchets } from '../../scripts/ratchet-ledger';

export class LookbookTool {
  static readonly root = resolve(import.meta.dir, '../..');
  static async main(args: string[]): Promise<number> {
    if (args.includes('--watch')) { await LookbookWatch.main(args); return new Promise<number>(() => { /* until stopped */ }); }
    const rows = await LookbookRows.make();
    if (args.includes('--check')) { return LookbookTool.check(rows); }
    await AtomicFile.write(resolve(this.root, LookbookRows.file), LookbookRows.text(rows));
    await AtomicFile.write(resolve(this.root, LookbookSite.snapshot), LookbookSite.specimens(rows));
    if (args.includes('--build-only')) {
      await AtomicFile.write(resolve(this.root, FrameCensus.file), FrameCensus.text());
      return 0;
    }
    const found = FrameCensus.divergences().length, held = FrameCensus.kept().count;
    if (found <= held) {
      Ratchets.update({ 'frame-census': { direction: 'min', value: found } }, resolve(this.root, 'ratchets.json'));
      await AtomicFile.write(resolve(this.root, FrameCensus.file), FrameCensus.text());
    }
    const at = args.indexOf('--html');
    if (at >= 0) { await LookbookSite.site(resolve(args[at + 1] ?? 'out/site/lookbook')); }
    console.log(`The lookbook: ${rows ? Object.keys(rows.frames).length : 0} frames of rows; ${found} divergences `
      + `from the one frame (held at ${held})`);
    return found > held ? 1 : 0;
  }
  // Each record kept against the one made now: where it differs first, said, and whether any does.
  static check(rows: Awaited<ReturnType<typeof LookbookRows.make>>): number {
    const made: [string, string][] = [[LookbookRows.file, LookbookRows.text(rows)],
      [LookbookSite.snapshot, LookbookSite.specimens(rows)]];
    const stale = made.filter(([file, text]) => {
      const kept = readFileSync(resolve(this.root, file), 'utf8');
      if (kept === text) { return false; }
      const [a, b] = [kept.split('\n'), text.split('\n')], at = a.findIndex((line, i) => line !== b[i]);
      console.log(`${file} is stale at line ${at + 1}:\n  kept: ${a[at] ?? ''}\n  made: ${b[at] ?? ''}`);
      return true;
    });
    console.log(stale.length ? 'The lookbook is stale: run bin/kyrie lookbook' : 'The lookbook is fresh');
    return stale.length ? 1 : 0;
  }
}
