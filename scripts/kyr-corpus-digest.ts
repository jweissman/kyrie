#!/usr/bin/env bun
// What Kyr makes of the whole written corpus, digested (the grammars base first, OR-2156; OR-2230): every module in
// data/ parsed among the canon's kinds as `bin/kyrie lint` reads it, and every effect sentence of the catalogs
// (an ability's `effect`, an item's `use`) parsed as the canon resolves it, each kept as its text's hash and the hash
// of what it made (or of the complaint that refused it). A change to the grammars or the parser that should change
// nothing is held to this: a text kept since the digest was written must make what it made then
// (test/kyr-corpus-digest). Write it again only for a change that means to change what Kyr makes, and say so.
//   bun scripts/kyr-corpus-digest.ts            what differs from the digest kept
//   bun scripts/kyr-corpus-digest.ts --write    the digest written from today's corpus
import '../src/boot/preload';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { ModuleParser, ParseCache, parseAbility, type VocabularyContext } from 'kyr-lang';
import { CanonVocabulary } from '../src/canon/canon-vocabulary';
import { FantasyVerbs } from '../src/canon/fantasy-verbs';

type Entry = { text: string; made: string };
export class KyrCorpusDigest {
  static readonly root = join(import.meta.dir, '..');
  static readonly kept = 'test/fixtures/kyr-corpus-digest.json';
  private static hash(s: string): string { return Bun.hash(s).toString(36); }
  private static made(make: () => unknown): string {
    try { return this.hash(JSON.stringify(make())); } catch (e) { return `refused ${this.hash((e as Error).message)}`; }
  }
  private static files(dir: string, ext: RegExp): string[] {
    return readdirSync(dir, { withFileTypes: true }).flatMap(d => d.isDirectory() ? this.files(join(dir, d.name), ext)
      : ext.test(d.name) ? [join(dir, d.name)] : []).sort();
  }
  // Each module, read among the canon's kinds and those its folder's other modules declare, as a bundle reads them:
  // the folder's in order, and those refused for a kind declared later read again once all have been.
  static modules(): Record<string, Entry> {
    const out: Record<string, Entry> = {}, folders = new Map<string, string[]>();
    for (const file of this.files(join(this.root, 'data'), /\.kyr$/)) {
      const dir = dirname(file);
      folders.set(dir, [...folders.get(dir) ?? [], file]);
    }
    for (const files of folders.values()) {
      const context = CanonVocabulary.context();
      for (const file of files) { this.read(out, context, file); }
      for (const file of files.filter(f => out[relative(this.root, f)]!.made.startsWith('refused'))) {
        this.read(out, context, file);
      }
    }
    return out;
  }
  private static read(out: Record<string, Entry>, context: VocabularyContext, file: string): void {
    const text = readFileSync(file, 'utf8');
    out[relative(this.root, file)] = { text: this.hash(text),
      made: this.made(() => ModuleParser.parseWithin(context, text)) };
  }
  // Each effect sentence of the catalogs, by its file and its place there.
  static effects(): Record<string, Entry> {
    const out: Record<string, Entry> = {};
    for (const file of this.files(join(this.root, 'data/catalog'), /\.json$/)) {
      const at = relative(this.root, file);
      this.sentences(JSON.parse(readFileSync(file, 'utf8')) as unknown, '', (path, text) => {
        out[`${at}#${path}`] = { text: this.hash(text),
          made: this.made(() => parseAbility(path, path, text, FantasyVerbs.resolve)) };
      });
    }
    return out;
  }
  private static sentences(v: unknown, path: string, take: (path: string, text: string) => void): void {
    if (Array.isArray(v)) { v.forEach((x, i) => this.sentences(x, `${path}/${i}`, take)); return; }
    if (!v || typeof v !== 'object') { return; }
    for (const [k, x] of Object.entries(v)) {
      if ((k === 'effect' || k === 'use') && typeof x === 'string') { take(`${path}/${k}`, x); } else {
        this.sentences(x, `${path}/${k}`, take);
      }
    }
  }
  // Read afresh, not from a store between processes (which the parser's own sources key), the store put back after.
  static now(): Record<string, Entry> {
    const store = ParseCache.store;
    ParseCache.store = undefined;
    try { return { ...this.modules(), ...this.effects() }; } finally { ParseCache.store = store; }
  }
  // Of the texts kept since the digest, those that make something else now.
  static differ(kept: Record<string, Entry>, now: Record<string, Entry>): string[] {
    return Object.entries(kept).filter(([k, e]) => now[k]?.text === e.text && now[k].made !== e.made).map(([k]) => k);
  }
  static main(argv: string[]): number {
    const now = this.now(), path = join(this.root, this.kept);
    if (argv.includes('--write')) {
      writeFileSync(path, `${JSON.stringify({ about: 'What Kyr makes of each text of the corpus, as hashes '
        + '(scripts/kyr-corpus-digest.ts; OR-2230)', digests: now }, null, 1)}\n`);
    }
    const kept = (JSON.parse(readFileSync(path, 'utf8')) as { digests: Record<string, Entry> }).digests;
    const differ = this.differ(kept, now), refused = Object.values(now).filter(e => e.made.startsWith('refused'));
    console.log(`${Object.keys(now).length} texts, ${refused.length} refused; ${differ.length} differ`);
    for (const k of differ) { console.log(`  ${k}`); }
    return differ.length ? 1 : 0;
  }
}
if (import.meta.main) { process.exit(KyrCorpusDigest.main(process.argv.slice(2))); }
