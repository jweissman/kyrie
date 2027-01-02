import { cp, mkdir, readdir, rename, rm } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import type { ArenaSheet } from '../../src/topology/arenas/arena-types';
import { ArenaBook } from './arena-book';
import { ArenaRules } from './arena-rules';
import { ArenaTiles } from './arena-tiles';
import { DoveDrawn } from './dove-drawn';
import { FlameDrawn } from './flame-drawn';
import { LetterDrawn } from './letter-drawn';
import { Pictures } from './pictures';
import { SeenBelow, type Flat } from './seen-below';
import { ArenaTellings } from './arena-told';

// The arenas the site has behind the title's sword (OR-14119), drawn as it is built and never checked in: each is drawn
// from a kind and a key, so it is kept by a digest of all it is drawn from, which is the code that draws and the arena
// as it is told, in plain values; and one unchanged since costs nothing, whatever becomes of another.
export class ArenasKept {
  private static readonly root = resolve(import.meta.dir, '../..');
  static readonly dir = join(this.root, 'node_modules/.cache/kyrie-arenas');
  // Those shown, in the order they are offered.
  static readonly shown = [{ kind: 'hall-of-the-tree', key: 'one' }, { kind: 'great-hall', key: 'one' },
    { kind: 'the-undercroft', key: 'one' }, { kind: 'under-the-hall', key: 'one' }, { kind: 'over-the-gate', key: 'one' },
    { kind: 'the-kings-road', key: 'one' }, { kind: 'palace-court', key: 'one' },
    { kind: 'palace-court-terrace', key: 'one' }, { kind: 'gatehouse', key: 'one' },
    { kind: 'gatehouse-over', key: 'one' }, { kind: 'gatehouse-under', key: 'one' },
    { kind: 'harbour-bay', key: 'one' }, { kind: 'harbour-bay-gallery', key: 'one' },
    { kind: 'wending-cross', key: 'one' }, { kind: 'wending-cross-above', key: 'one' },
    { kind: 'forest-road', key: 'one' }] as const;
  private static readonly from = ['packages/kyr-cartographer/src', 'scripts/arenas'];
  private static readonly sheets = 'src/topology/arenas/arena-sheets.ts';
  static async digest(told: unknown, root = this.root): Promise<string> {
    const hash = new Bun.CryptoHasher('sha256');
    for (const from of this.from) {
      const files = await readdir(join(root, from), { recursive: true });
      for (const file of files.filter(f => f.endsWith('.ts')).sort()) {
        hash.update(`${from}/${file}\n`).update(await Bun.file(join(root, from, file)).text());
      }
    }
    hash.update(await Bun.file(join(root, this.sheets)).text()).update(JSON.stringify(told));
    return hash.digest('hex').slice(0, 16);
  }
  // Put beside a site's arenas' page: the pictures, and every sheet in one script the page reads them from.
  // places: which of them, where not all that are shown.
  static async put(site: string, places: readonly { kind: string; key: string }[] = this.shown): Promise<void> {
    const made = join(site, 'arenas/made'), sheets: string[] = [], letter = LetterDrawn.strip(), flame = FlameDrawn.strip(), dove = DoveDrawn.strip();
    await mkdir(made, { recursive: true });
    await Pictures.clear({ ...letter, box: [0, 0, 0, 0] }, join(made, ArenaTellings.letter), 90);
    await Pictures.clear({ ...flame, box: [0, 0, 0, 0] }, join(made, ArenaTellings.flame), 90);
    await Pictures.clear({ ...dove, box: [0, 0, 0, 0] }, join(made, ArenaTellings.dove), 80);
    for (const { kind, key } of places) {
      const laid = ArenaBook.all.laid(kind, key);
      const at = await this.drawn(kind, key, await this.digest([laid, SeenBelow.under(laid)]));
      await cp(join(at, kind), join(made, kind), { recursive: true });
      const { below, ...sheet } = await Bun.file(join(at, `${kind}.json`)).json() as ArenaSheet & { below?: Flat };
      // A floor that there is no going down to is not seen either.
      const goes = below && places.some(s => s.kind === below.arena);
      const told = ArenaTellings.of(sheet), takes = told.errands?.filter(e => e.does === 'takes');
      const more = { ...takes?.some(e => !e.within) && { letter: ArenaTellings.pictured(letter) },
        ...takes?.some(e => e.within) && { flame: ArenaTellings.pictured(flame, ArenaTellings.flame) },
        ...told.roosts?.length && { dove: ArenaTellings.pictured(dove, ArenaTellings.dove) } };
      const kinds = Object.keys(more).length && { kinds: { ...told.kinds, ...more } };
      sheets.push(JSON.stringify({ ...told, ...kinds, ...goes && { below } }));
    }
    await Bun.write(join(made, 'arenas.js'), `self.kyrieArenas=[${sheets.join(',')}];\nself.kyrieRules=${
      JSON.stringify(await ArenaRules.all())};`);
  }
  // Drawn apart and moved to its place whole, so that a build cut short leaves no half of one; those of older digests
  // go.
  private static async drawn(kind: string, key: string, digest: string): Promise<string> {
    const name = `${kind}-${key}`, at = join(this.dir, `${name}-${digest}`), began = performance.now();
    if (await Bun.file(join(at, `${kind}.json`)).exists()) { return at; }
    const part = `${at}.part-${process.pid}`;
    await mkdir(part, { recursive: true });
    await ArenaTiles.write(part, kind, key);
    for (const old of (await readdir(this.dir)).filter(f => /-[0-9a-f]{16}$/.test(f) && f.startsWith(`${name}-`))) {
      await rm(join(this.dir, old), { recursive: true });
    }
    await rename(part, at);
    console.log(`Drew the arena ${kind} in ${((performance.now() - began) / 1000).toFixed(0)} s`);
    return at;
  }
}
