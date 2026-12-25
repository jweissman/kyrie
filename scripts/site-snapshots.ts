#!/usr/bin/env bun
// The worlds the page's New Game draws first, made ahead for the site (EngineAhead, OR-2711): for each seed of the
// pool, the country as creation reads it and the start Set out now asks, drawn by the page's own engine (EngineStarts)
// and kept beside the engine's script under the content hash the build wrote in, with the index the worker reads.
//   bun scripts/site-snapshots.ts <dir> [--seeds a,b,c]   (each seed in a process of its own)
// And the parses every new world asks for (ParsePack, OR-1138): what two or more of the seeds' processes parsed alike,
// each process drawing its world from nothing; with fewer than two seeds, as many census seeds besides.
// The pool: the first seeds FreshSeeds takes of a fixed draw, so that every build makes the same worlds.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { ParseCache, TextHash } from 'kyr-lang';
import { HeadsMade } from '../src/cli/heads-made';
import { ParseRecord } from '../src/cli/parse-record';
import { join } from 'node:path';
import { StartSnapshotFiles } from '../src/cli/start-snapshot-files';
import { StartSnapshots } from '../src/session/start-snapshots';
import { MenuTree } from '../src/frame/menu-tree';
import { Narrator } from '../src/presentation/narrator';
import { ScreenModel } from '../src/ui/screen-model';
import { FreshSeeds } from '../src/world/fresh-seeds';
import { Creation } from '../web/engine/creation';
import { EngineAhead } from '../web/engine/engine-ahead';
import { EngineHost } from '../web/engine/engine-host';
import { FirstKept, type AheadIndex, type FirstAsk } from '../web/engine/first-kept';
import { EngineCreation } from '../web/engine/engine-creation';
import { EngineStarts } from '../web/engine/engine-starts';
import type { CountryStore } from '../src/campaign/country-cache';
import { WorldDrawings } from '../src/world/world-drawings';
import { Scenarios } from '../web/scenarios';

export class SiteSnapshots {
  static readonly pool = 4;
  // The seeds a pack is drawn from besides the pool's, where it has fewer than two.
  static readonly census = ['kite', 'thorn'];
  // The seeds made ahead: syllables drawn from a fixed sequence, as the title draws them (FirstChoice.seed), taken by
  // FreshSeeds as a new life's seed is.
  static seeds(n = this.pool): string[] {
    const out: string[] = [];
    for (let i = 0; out.length < n && i < 64; i++) {
      let draws = 0;
      const seed = FreshSeeds.seed(() => this.drawn(`${i}:${draws++}`));
      if (!out.includes(seed)) { out.push(seed); }
    }
    return out;
  }
  private static drawn(at: string): string {
    const h = StartSnapshots.hash(`ahead ${at}`);
    return [...h.slice(0, 4)].map((c, i) => 'bcdfghjklmnprstvwz'[(c.charCodeAt(0) + i) % 18]!
      + 'aeiou'[(c.charCodeAt(0) >> 1) % 5]!).join('');
  }
  // One seed made ahead, in this process: its setting, and its Set out now start; what its index entry is.
  // parses: where what this process parsed is written (see ParseRecord); census: only drawn, nothing kept.
  static async made(seed: string, dir: string, parses?: string, census = false):
    Promise<AheadIndex['seeds'][string] | undefined> {
    const record = parses ? new ParseRecord(ParseCache.store) : undefined;
    if (record) { ParseCache.store = record; }
    try { return await this.making(seed, dir, census); } finally {
      if (record && parses) { writeFileSync(parses, JSON.stringify(Object.fromEntries(record.kept))); }
    }
  }
  private static async making(seed: string, dir: string, census: boolean):
    Promise<AheadIndex['seeds'][string] | undefined> {
    const store = StartSnapshotFiles.plain(dir, StartSnapshotFiles.hash(process.cwd())), countries: string[] = [];
    // The seed's country kept beside its start, with its drawing and its kits' placing (CountryCache's store,
    // OR-7850): a life made at creation for the seed comes into it, not into a country drawn and composed again.
    if (!census) { EngineStarts.countryStore = this.recorded(store, countries); }
    const creation = new Creation(), made = new EngineCreation(), starts = new EngineStarts(creation, () => undefined);
    const setting = await creation.generate(seed), settingKey = StartSnapshots.key(EngineAhead.settingAsk(seed),
      store.content);
    if (!census) { await store.write(settingKey, JSON.stringify(setting)); }
    made.begun(setting, { campaign: Creation.generated, seed });
    // The country drawn again by the start, so that its drawing is kept beside it (WorldDrawings, by its store).
    if (!census) { WorldDrawings.forget(Scenarios.source()); }
    const r = made.rolled(), session = await starts.made(r);
    await starts.countries.written();
    if (census) { return undefined; }
    // What the world holds only through a first frame, which here is told ahead, taken up now by the step every client
    // takes before the first command (PlaySession.soon): the same game, its first press not waiting on it (OR-7110).
    await session.soon();
    // And its first screen told once, of a copy, so that the fights it warns of are reckoned and kept with it.
    const beside = session.copy().campaign, screen = ScreenModel.build(beside);
    MenuTree.of({ screen, leaf: Narrator.leaf(beside, screen) });
    const key = (await StartSnapshots.keep(EngineAhead.ask(EngineStarts.key(r)), session, store))!;
    return { setting: settingKey, starts: [key], ...countries.length ? { countries } : {} };
  }
  // The engine's own answers to Set out now on a seed made ahead, in this process: its start taken up as the page's
  // worker takes it, and its first frame told, for a page that tells its opening apart and one that does not; the keys
  // they are kept by (FirstKept).
  static async told(seed: string, dir: string): Promise<Record<'apart' | 'plain', string>> {
    const store = StartSnapshotFiles.plain(dir, StartSnapshotFiles.hash(process.cwd()));
    EngineAhead.store = store; EngineStarts.countryStore = store; EngineHost.keeps = false;
    const apart = await this.first({ seed, apart: true }, store);
    return { apart, plain: await this.first({ seed, apart: false }, store) };
  }
  private static async first(of: FirstAsk, store: StartSnapshotFiles): Promise<string> {
    const host = new EngineHost(() => undefined), key = StartSnapshots.key(['first', of], store.content);
    await store.write(key, FirstKept.written(of, await FirstKept.asked(of, r => host.handle(r))));
    await host.letGo();
    return key;
  }
  // The store, each key written to it kept in the order written: what the index names for the worker to fetch.
  private static recorded(store: StartSnapshotFiles, keys: string[]): CountryStore {
    return { content: store.content, read: store.read.bind(store), readNow: store.readNow.bind(store),
      write: this.write.bind(this, store, keys) };
  }
  private static async write(store: StartSnapshotFiles, keys: string[], key: string, text: string): Promise<void> {
    keys.push(key);
    await store.write(key, text);
  }
  static async main(args: string[]): Promise<number> {
    const dir = args[0];
    if (!dir) { console.log('usage: bun scripts/site-snapshots.ts <dir> [--seeds a,b]'); return 1; }
    if (args[1] === 'one' || args[1] === 'census') {
      console.log(JSON.stringify(await this.made(args[2]!, dir, args[3], args[1] === 'census') ?? null));
      return 0;
    }
    if (args[1] === 'told') { console.log(JSON.stringify(await this.told(args[2]!, dir))); return 0; }
    const i = args.indexOf('--seeds'), seeds = i >= 0 ? args[i + 1]!.split(',') : this.seeds();
    const index: AheadIndex = { content: StartSnapshotFiles.hash(process.cwd()), seeds: {} };
    mkdirSync(dir, { recursive: true });
    // Before any world: made within the first, they would be part of its start and of its parses.
    await HeadsMade.sure();
    const census = this.census.filter(s => !seeds.includes(s)).slice(0, Math.max(0, 2 - seeds.length));
    const parsed: string[] = [];
    for (const seed of [...seeds, ...census]) {
      const t = performance.now(), parses = join(dir, `.parses-${seed}.json`), how = seeds.includes(seed) ? 'one' : 'census';
      const r = Bun.spawnSync(['bun', import.meta.path, dir, how, seed, parses], { stderr: 'inherit' });
      if (r.exitCode) { return r.exitCode; }
      parsed.push(parses);
      if (how === 'census') { console.log(`drawn for the parses ${seed} in ${Math.round(performance.now() - t)} ms`); continue; }
      index.seeds[seed] = JSON.parse(r.stdout.toString().trim().split('\n').at(-1)!) as AheadIndex['seeds'][string];
      console.log(`made ahead ${seed} in ${Math.round(performance.now() - t)} ms`);
    }
    index.parses = await this.pack(parsed, StartSnapshotFiles.plain(dir, index.content));
    // Written first without the first frames, which are told from the starts it names; then with them.
    const at = join(dir, `${EngineAhead.indexKey}.json`);
    writeFileSync(at, JSON.stringify(index));
    for (const seed of seeds) {
      const t = performance.now();
      const r = Bun.spawnSync(['bun', import.meta.path, dir, 'told', seed], { stderr: 'inherit' });
      if (r.exitCode) { return r.exitCode; }
      index.seeds[seed]!.first = JSON.parse(r.stdout.toString().trim().split('\n').at(-1)!) as
        Record<'apart' | 'plain', string>;
      console.log(`its first frame told ${seed} in ${Math.round(performance.now() - t)} ms`);
    }
    writeFileSync(at, JSON.stringify(index));
    return 0;
  }
  // The parses two or more of the processes made alike (each by its key's hash, as ParsePack asks), kept beside the
  // worlds under the content hash; the processes' own let go. None where nothing was alike.
  private static async pack(parsed: string[], store: StartSnapshotFiles): Promise<string | undefined> {
    const seen = new Map<string, { n: number; json: string }>();
    for (const file of parsed) {
      for (const [key, json] of Object.entries(JSON.parse(readFileSync(file, 'utf8')) as Record<string, string>)) {
        const was = seen.get(key);
        seen.set(key, { n: (was?.n ?? 0) + 1, json: was?.json ?? json });
      }
      rmSync(file, { force: true });
    }
    const alike = [...seen].filter(([, v]) => v.n > 1).sort(([a], [b]) => a.localeCompare(b));
    if (!alike.length) { return undefined; }
    const key = StartSnapshots.key(['parses'], store.content);
    await store.write(key, `{${alike.map(([k, v]) => `${JSON.stringify(TextHash.of(k))}:${v.json}`).join(',')}}`);
    console.log(`the parses every world asks: ${alike.length} of ${seen.size}`);
    return key;
  }
}
if (import.meta.main) { process.exit(await SiteSnapshots.main(process.argv.slice(2))); }
