#!/usr/bin/env bun
// The layers as logical units, mechanically held (MT-16; the owner, 19 November, night: "force logical units we can
// mechanically verify nothing imports inaccurately", a `packages/kyr` the eventual shape). Four units, each importing
// only from those beneath it: Kyr the language (the package kyr-lang, packages/kyr-lang); the runtime (campaign,
// rules, blows, the engine's own files); a generic player that knows no setting or scenario (session, presentation, ui,
// narrative, creation); and the setting's modules (world, canon, paintings, handbook, registry, data). The clients
// (src/cli, src/autoplay, web/engine, web/reader) stand over them all. Every import that goes the wrong way is an edge;
// today's are kept in ratchets.json, and test/small/layers fails on a new one, or on
// one gone that the baseline still lists (so that it only shrinks, and on purpose).
//   bun scripts/layers.ts            the edges by kind, with counts
//   bun scripts/layers.ts --write    the baseline written from today's edges
import { readdirSync } from 'node:fs';
import { dirname, join, normalize, relative } from 'node:path';
import { Ratchets } from './ratchet-ledger';
import { RatchetEdges } from './ratchet-edges';
import { Texts } from './texts';

export type Layer = 'lang' | 'runtime' | 'player' | 'setting' | 'client';

export class Layers {
  static readonly root = join(import.meta.dir, '..');
  static readonly rank: Record<Layer, number> = { lang: 0, runtime: 1, player: 2, setting: 3, client: 4 };
  static readonly disk = 'src/campaign/node-bundle-source.ts';
  static readonly seen = ['packages/kyr-lang/src', 'src', 'web/engine'];
  // Which unit a path is of, or none (a test, a script, a type stub).
  static of(path: string): Layer | undefined {
    if (path.startsWith('packages/kyr-lang/src/')) { return 'lang'; }
    // Kyrie, the composition root, and the boots of the roots (OR-8326): above everything, the setting included, as
    // the clients are.
    // And what reads the bundles from a disk, which the boots and the tools alone give a campaign.
    if (path === 'src/Kyrie.ts' || path.startsWith('src/boot/') || path === this.disk) { return 'client'; }
    // The handbooks are a client of the installed catalogs: static reference and audit pages, not setting data. A drawn
    // world's assembly is likewise a composition helper (src/composition): it owns the hand-off from a setting to a
    // play session, and only the clients import it.
    if (/^src\/(handbook|composition)\//.test(path)) { return 'client'; }
    // The registry is the setting's too: the pipeline that makes Orsino's corpus into the setting's catalog, read by
    // the handbook, the world and the clients, the runtime reading only the files it writes (MT-16).
    if (/^src\/(world|canon|paintings|registry)\//.test(path) || path.startsWith('data/')) { return 'setting'; }
    // The ports are the runtime's (src/ports): what it asks of an installed domain, declared by the layer that asks.
    // And what a kept game must be to be read (src/kept: KeptShape), beneath every layer that reads one.
    // And its processes as values (src/process), the named contract the player reads them by (OR-10374); and beneath
    // the campaign, the record of each command and the time it keeps (src/record, src/time, OR-10487). And the graph of
    // places and ways a hex or a deep is drawn as (src/topology, DR-380): the setting draws one, the player reads it.
    if (/^src\/(campaign|process|record|time|rules|blows|ports|kept|topology|survival|virtues)\//.test(path)
      || /^src\/[^/]+$/.test(path)) { return 'runtime'; }
    // The frame's menu and its marks, worked out once a frame for every client (src/frame, OR-1071), are the player's.
    // Creation is the player's (MT-16, S5): the making of a life as a flow of questions (CreationFlow and its entries,
    // spells, defaults, rules and cards, the first choice) and the protocol the engine and the page speak, moved out
    // of web/engine so that the terminal (src/cli) and the page import one model, which imports no client.
    if (/^src\/(session|presentation|ui|frame|narrative|creation|dive)\//.test(path)) { return 'player'; }
    // Autoplay is a client: a robot that drives the player as someone at the page would, over a world it draws,
    // imported only by the clients (src/cli/reach-tool.ts), and no player imports it (MT-16). And web/engine is the
    // browser's composition root (MT-16, S5): the worker and its host, which wire a campaign or a drawn country, the
    // session, the presentation and the page's scenarios into one game (engine-host, engine-worker, engine-starts,
    // engine-creation, engine-foresight, creation.ts, which composes a setting's companies, sky and drawn world for
    // the page); and what the browser keeps of it (kept-game, parse-keep in IndexedDB, save-codec, transcript). Only
    // the clients import it (src/cli, scripts, web/reader), as src/cli is the terminal's.
    if (/^src\/(cli|autoplay)\//.test(path) || path.startsWith('web/')) { return 'client'; }
    return undefined;
  }
  // Whether one unit may import another: each from those beneath it; the setting from the language and the runtime
  // (it is written in Kyr and run by the runtime), never from the player; the clients from anything.
  static allowed(from: Layer, to: Layer): boolean {
    if (from === 'client') { return true; }
    if (from === 'setting') { return to !== 'player' && to !== 'client'; }
    return to !== 'setting' && this.rank[to] <= this.rank[from];
  }
  // Every import that goes the wrong way, as "from -> to" (each file by its path from the root, the target without its
  // extension).
  static edges(): string[] {
    const out = new Set<string>();
    for (const file of this.seen.flatMap(d => this.files(join(this.root, d)))) {
      const rel = relative(this.root, file), from = this.of(rel);
      if (!from) { continue; }
      for (const spec of this.imports(Texts.read(file))) {
        const target = normalize(join(dirname(rel), spec)).replace(/\.(tsx?|js)$/, '');
        const to = this.of(target.startsWith('data/') ? target : `${target}.ts`) ?? this.of(target);
        if (to && !this.allowed(from, to)) { out.add(`${rel} -> ${target}`); }
      }
    }
    return [...out].sort();
  }
  // What a package that stands alone imports from outside its own folder: a file of another, or a package by its name.
  static outside(dir: string): string[] {
    return this.files(join(this.root, dir)).flatMap(file => {
      const rel = relative(this.root, file), named = [...Texts.read(file).matchAll(this.named)].map(m => m[1]!);
      return named.filter(spec => !spec.startsWith('.') || !normalize(join(dirname(rel), spec)).startsWith(`${dir}/`))
        .map(spec => `${rel} -> ${spec}`);
    }).sort();
  }
  private static readonly named = /(?:\bfrom|\bimport\s*\(?|\brequire\s*\()\s*['"]([^'"]+)['"]/g;
  static kinds(edges: string[]): Record<string, number> {
    const out: Record<string, number> = {};
    for (const e of edges) {
      const [a, b] = e.split(' -> ') as [string, string];
      const key = `${this.of(a)} -> ${this.of(b.startsWith('data/') ? b : `${b}.ts`) ?? this.of(b)}`;
      out[key] = (out[key] ?? 0) + 1;
    }
    return out;
  }
  // Imported from, imported when wanted, and imported for what loading it does (`import '../canon/canon-vocabulary'`).
  private static readonly importing =
    /(?:import|export)[^'"]*?from\s+['"](\.[^'"]+)['"]|import\(\s*['"](\.[^'"]+)['"]|^import\s+['"](\.[^'"]+)['"]/gm;
  static imports(text: string): string[] {
    return [...text.matchAll(this.importing)].map(m => (m[1] ?? m[2] ?? m[3])!);
  }
  static files(dir: string): string[] {
    return readdirSync(dir, { withFileTypes: true }).flatMap(d => d.isDirectory() ? this.files(join(dir, d.name))
      : /\.tsx?$/.test(d.name) && !d.name.endsWith('.d.ts') ? [join(dir, d.name)] : []);
  }
  static main(argv: string[]): number {
    const edges = this.edges();
    if (argv.includes('--write')) {
      Ratchets.update(Ratchets.falling('layers', RatchetEdges.measure(Ratchets.group('layers'), edges)));
    }
    console.log(Object.entries(this.kinds(edges)).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${n}\t${k}`).join('\n'));
    console.log(`${edges.length} edges`);
    return 0;
  }
}

if (import.meta.main) { process.exit(Layers.main(process.argv.slice(2))); }
