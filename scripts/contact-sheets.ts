/// <reference lib="dom" />
// Contact sheets of the app, for reviews of its composition and design alone (the owner, 20 November): every page a
// player reaches in the first hour, pictured in the built site at a phone's size (390×844) and an upright iPad's
// (820×1180), one PNG a page a size, then a captioned grid of each size (sheet-<size>.png) and index.html. The world
// is a1, the walk test/safe-zone-browser's, the animations run to their end: two runs' sheets can be compared. What
// could not be reached is said in index.html and shots.json, with a picture of where the page stood; it fails no
// one. CI keeps it as the contact-sheets workflow's artifact (doc/architecture/verification.md).
//   bun scripts/contact-sheets.ts [--out dir] [--sizes 390x844,820x1180] [--motion full|reduce|both]
//     [--walks title,make,kept,hour,books] (some of the walks only, for a page change's own sheet: OR-508) [--update]
//     [--core] (the core pages alone, full size, at 1280×800, 820×1180 and 390×844: OR-1091)
// A whole run holds the lines below AA to a ratchet that may only fall (OR-506: SheetRatchet), and the frame's
// geometry, its breaches by page and size, to another (OR-8297: SheetGeometry, geometry.json).
// Needs a Playwright Chromium (KYRIE_CHROMIUM may name it) and, on this machine, LD_LIBRARY_PATH for NSS.
import '../src/boot/preload';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from '../test/support/mono-browser';
import type { SheetMiss, SheetShot } from './contact-sheet-camera';
import { SheetCompose } from './contact-sheet-compose';
import { SheetHour } from './contact-sheet-hour';
import { SheetRatchet } from './contact-sheet-ratchet';
import { SheetCore } from './contact-sheet-core';
import { SheetAbbey } from './contact-sheet-abbey';
import { SheetLake } from './contact-sheet-lake';
import { SheetWalks, type SheetRun } from './contact-sheet-walks';
import { SheetRail } from './contact-sheet-rail';
import { SheetTurn } from './contact-sheet-turn';
import { SheetHerbs } from './contact-sheet-herbs';
import { SheetHome } from './contact-sheet-home';
import { SheetSure } from './contact-sheet-sure';
import { SheetFight } from './contact-sheet-fight';
import { SheetUndercroft } from './contact-sheet-undercroft';
import { SheetDark } from './contact-sheet-dark';
import { SheetDiffers } from './contact-sheet-differs';
import { SheetOpenings } from './contact-sheet-openings';
import { SheetCallings } from './contact-sheet-callings';
import { SheetClasses } from './contact-sheet-classes';
import { SheetStandings } from './contact-sheet-standings';
import { SheetWayOut } from './contact-sheet-wayout';
import { SheetAside } from './contact-sheet-aside';
import { SheetStanding } from './contact-sheet-standing';
import { SheetBallBack } from './contact-sheet-ballback';
import { SheetBackstage } from './contact-sheet-backstage';
import { SheetEncyclopedia } from './contact-sheet-encyclopedia';
import { SheetCharacter } from './contact-sheet-character';
import { SheetSky } from './contact-sheet-sky';
import { SheetPlayed } from './contact-sheet-played';
import { SheetMap } from './contact-sheet-map';

export class ContactSheets {
  static option(args: string[], name: string, fallback: string): string {
    const at = args.indexOf(`--${name}`);
    return at >= 0 && args[at + 1] ? args[at + 1]! : fallback;
  }
  static readonly walks: [string, (run: SheetRun) => Promise<void>][] = [
    ['title', SheetWalks.title], ['make', SheetWalks.creation], ['kept', SheetWalks.kept], ['hour', SheetHour.walk],
    ['books', SheetWalks.books], ['turn', SheetTurn.walk]];
  // The fight's turn (OR-1971) is among the whole run's walks since OR-8307 (its hall had held the narrative over
  // the place's head at 1280, unheld). Walked only when asked for by name, held to no ratchet: the rail's own pages
  // (OR-1880), the fight's layout (OR-4280), the undercroft's first minutes (OR-2320), the hole's and the ravine's
  // (OR-2310), the callings' pages and figures (OR-2512, OR-2513, OR-2514); the way out of play and the Spectrum's
  // embers (OR-4480, OR-4490); the backstage as a new life first sees it (OR-5140); a line known for sure, its deep
  // blue mark (OR-4916); the title and the class page in both renderings, attention moving across the callings
  // (OR-7190..7192); the encyclopedia by the owner's emblems, its book in both renderings and its pages apart
  // (OR-7170, OR-7171); the character's page with a company of one, three and five, hurt and at act II (OR-7410,
  // OR-7412); the sky instrument opened by lying back, to one who cannot read the stars and one who can (OR-9700);
  // a lake and the hut by it (OR-10375); the herbs' errand, its asking, its picking and its steeping (OR-11051);
  // what two lives of one country meet for who they are (OR-11380); the first pages in the default dress (OR-12349);
  // the map with a place chosen, the Options and the letters at Larger (DR-639);
  // the lock of a laid abbey, its choice and the gate after either end (OR-13863).
  static readonly asked: [string, (run: SheetRun) => Promise<void>][] = [['rail', SheetRail.walk],
    ['home', SheetHome.walk], ['fight', SheetFight.walk], ['undercroft', SheetUndercroft.walk],
    ['hole', SheetOpenings.walkHole], ['ravine', SheetOpenings.walkRavine], ['coast', SheetOpenings.walkCoast],
    ['oubliette', SheetOpenings.walkOubliette], ['collect', SheetOpenings.walkCollect], ['callings', SheetCallings.walk],
    ['standings', SheetStandings.walk], ['wayout', SheetWayOut.walk], ['aside', SheetAside.walk], ['standing', SheetStanding.walk], ['ballback', SheetBallBack.walk], ['backstage', SheetBackstage.walk],
    ['sure', SheetSure.walk], ['classes', SheetClasses.walk], ['schools', SheetClasses.schools], ['encyclopedia', SheetEncyclopedia.walk],
    ['character', SheetCharacter.walk], ['sky', SheetSky.walk], ['dark', SheetDark.walk],
    ['lake', SheetLake.walk], ['herbs', SheetHerbs.walk], ['differs', SheetDiffers.walk],
    ['played', SheetPlayed.walk], ['map', SheetMap.walk], ['abbey', SheetAbbey.walk]];
  // --core: the core pages alone, each at its full resolution, at a desk's, an upright tablet's and a phone's size, for
  // a design review (OR-1091: SheetCore); held to no ratchet, the whole run's to hold.
  static readonly core = '1280x800,820x1180,390x844';
  static async main(args: string[]): Promise<number> {
    const core = args.includes('--core');
    const out = resolve(ContactSheets.option(args, 'out', core ? 'contact-sheets-core' : 'contact-sheets'));
    // --motion full (the default), reduce, or both: each size walked again as for one who asks for less motion.
    const motion = ContactSheets.option(args, 'motion', 'full'), passes = motion === 'both' ? [false, true]
      : [motion === 'reduce'];
    const asked = ContactSheets.option(args, 'walks', ContactSheets.walks.map(([w]) => w).join(',')).split(',');
    const walks: typeof ContactSheets.walks = core ? [['core', SheetCore.walk]]
      : [...ContactSheets.walks, ...ContactSheets.asked].filter(([w]) => asked.includes(w));
    const sizes = ContactSheets.option(args, 'sizes', core ? ContactSheets.core : '390x844,820x1180').split(',')
      .flatMap(s => passes.map(r => (r ? `${s}-reduced` : s)));
    await rm(out, { recursive: true, force: true });
    await mkdir(out, { recursive: true });
    const site = await mkdtemp(join(tmpdir(), 'kyrie-sheets-site-'));
    await SiteBuild.site(site, {});
    const browser = await MonoBrowser.launch(MonoBrowser.pictures);
    const shots: SheetShot[] = [], misses: SheetMiss[] = [];
    try {
      for (const size of sizes) {
        const [width, height] = size.split('x').map(n => parseInt(n, 10)) as [number, number];
        const run: SheetRun = { browser, site, out, size: { width, height }, shots, misses,
          ...size.endsWith('-reduced') ? { reduced: true } : {} };
        for (const [walk, go] of walks) {
          await go(run).catch((e: unknown) => {
            misses.push({ size, walk, step: '(the walk)', why: String(e).split('\n')[0]!.slice(0, 240) });
          });
        }
      }
      const meta = `${ContactSheets.commit()} · built ${new Date().toISOString()} · world a1 · ${shots.length} pictures`
        + `, ${misses.length} not reached`;
      await SheetCompose.write(browser, out, { sizes, shots, misses, meta });
    } finally {
      await browser.close();
      await rm(site, { recursive: true, force: true });
    }
    console.log(`${shots.length} pictures, ${misses.length} not reached: ${join(out, 'index.html')}`);
    for (const m of misses) { console.log(`  not reached ${m.size} ${m.walk}/${m.step}: ${m.why}`); }
    const failing = shots.reduce((n, s) => n + (s.contrast?.failing ?? 0), 0);
    const at = { whole: walks.length === ContactSheets.walks.length && motion === 'full' && !misses.length,
      update: args.includes('--update') };
    const held = SheetRatchet.hold(sizes.join(','), failing, at);
    const breaches = shots.reduce((n, s) => n + (s.geometry?.breaches.length ?? 0), 0);
    const framed = SheetRatchet.hold(sizes.join(','), breaches, at, SheetRatchet.geometry);
    return shots.length && held && framed && SheetRatchet.heads(shots) ? 0 : 1;
  }
  static commit(): string {
    const git = Bun.spawnSync(['git', 'rev-parse', '--short', 'HEAD']);
    return git.success ? git.stdout.toString().trim() : 'unknown commit';
  }
}

if (import.meta.main) { process.exit(await ContactSheets.main(process.argv.slice(2))); }
