#!/usr/bin/env bun
import '../src/boot/preload';
import { PlayTool } from '../src/cli/play-tool';
import { Countries } from '../src/world/countries';
import { AdventureHeads, type Mends } from '../src/world/adventure-heads';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import type { Campaign } from '../src/campaign/campaign';

// Each adventure's head fitted (AdventureHeads, OR-9541): installed into a copy of an s0 world,
// and what its compiling refuses left out, or declared as a fact, until it is taken; written to
// data/adventures/heads.json with --write, else compared with it (exit 1 where they differ: the file is stale).
//   bun scripts/adventure-heads.ts [--write]
export class HeadsFitted {
  static readonly path = 'data/adventures/heads.json';
  static async fitted(): Promise<Record<string, Mends>> {
    // Against a world that has none: each is installed as the first of itself.
    AdventureHeads.drawing = false;
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', 's0', '--as', 'human/warrior/Wenna']));
    const world = journey.session.campaign as Campaign, base = NodeBundleSource.shared;
    const out: Record<string, Mends> = {};
    for (const country of Countries.provinces) {
      const mends = await AdventureHeads.fit(base, country,
        (request, source) => world.copy().install({ ...request, id: `fit${request.id}` }, source, false, false));
      if (mends.drop.length || mends.facts.length) { out[country.id] = mends; }
    }
    return out;
  }
}
if (import.meta.main) {
  const path = HeadsFitted.path, now = `${JSON.stringify(await HeadsFitted.fitted(), null, 1)}\n`;
  if (process.argv.includes('--write')) { await Bun.write(path, now); console.log(`wrote ${path}`); }
  else if (now !== await Bun.file(path).text()) {
    console.error(`${path} is stale: bun scripts/adventure-heads.ts --write`); process.exit(1);
  } else { console.log(`${path} is current`); }
}
