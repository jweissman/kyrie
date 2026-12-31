#!/usr/bin/env bun
// The adventures' heads made (HeadDrafts, OR-9541) and kept for this tree (HeadsFile), for its every start and every
// engine built from it to read: a world drawn with all of them, which makes those not made. Some twenty seconds where
// nothing of the adventures' scripts is kept, three where their lowerings are, a tenth of one where all are made.
//   bun scripts/heads-build.ts
import '../src/boot/preload';
import { HeadDrafts } from '../src/campaign/head-drafts';
import { HeadsFile } from '../src/campaign/heads-file';
import { PlayTool } from '../src/cli/play-tool';
import { Countries } from '../src/world/countries';
import { Provinces } from '../src/world/provinces';

export class HeadsBuild {
  // A country that has every province in it.
  static readonly world = 's0';
  private static missing(): string[] {
    const made = HeadDrafts.ahead();
    return Countries.provinces.map(c => Provinces.install(c.id)).filter(id => !made.has(id));
  }
  static async main(): Promise<void> {
    if (!this.missing().length) { console.log('The heads are made'); return; }
    await PlayTool.start(PlayTool.parse(['--world', this.world, '--as', 'human/warrior/Wenna']));
    const missing = this.missing();
    if (missing.length) { throw new Error(`No head was made of ${missing.join(', ')}`); }
    console.log(`The heads made: ${Math.round(new HeadsFile().read()!.length / 1024)} KB`);
  }
}
if (import.meta.main) { await HeadsBuild.main(); }
