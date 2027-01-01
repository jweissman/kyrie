#!/usr/bin/env bun
// Builds the static site. `--serve` is a local preview convenience only; playing needs no server.
import '../src/boot/preload';
import { resolve } from 'node:path';
import { writeFile } from 'node:fs/promises';
import { SiteBuild } from '../src/cli/site-build';
import { LookbookSite } from '../src/cli/lookbook-site';
import { ArenasKept } from './arenas/kept';
import { FeatureMapPage } from './feature-map-page';
import { LightNet } from './light-net';
import { SolidLights } from './solid-lights';

const out = resolve(SiteBuild.root, process.env.KYRIE_SITE_DIR ?? 'out/site');
const size = await SiteBuild.site(out);
console.log(`Built ${out} (${(size / 1024).toFixed(0)} KiB of scripts and maps)`);
// Beside the handbooks, the lookbook (OR-543) and the feature map as a page (OR-2102): tool pages, never reached from
// play, drawn from the rows and the register as they are now.
await LookbookSite.site(resolve(out, 'lookbook'));
await writeFile(resolve(out, 'lookbook/feature-map.html'), FeatureMapPage.html());
// The arenas behind the title's sword (OR-14119), drawn once and kept until what they are drawn from changes.
await ArenasKept.put(out);
await LightNet.put(out);
await SolidLights.put(out, ArenasKept.shown);
// The worlds the page's New Game draws first, made ahead (EngineAhead, OR-2711), unless KYRIE_AHEAD=0: a cache the
// page does without.
if (process.env.KYRIE_AHEAD !== '0' && !process.argv.includes('--serve')) {
  const made = Bun.spawnSync(['bun', resolve(SiteBuild.root, 'scripts/site-snapshots.ts'), resolve(out, 'snapshots')],
    { cwd: SiteBuild.root, stdout: 'inherit', stderr: 'inherit' });
  if (made.exitCode) { process.exit(made.exitCode); }
}
if (process.argv.includes('--serve')) {
  const port = Number(process.env.PORT ?? 8080);
  Bun.serve({ port, fetch: SiteBuild.serve.bind(SiteBuild, out) });
  console.log(`Previewing http://localhost:${port}/ — static files only.`);
}
