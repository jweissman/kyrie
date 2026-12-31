#!/usr/bin/env bun
// The modernity census of the Kyr corpus (the owner, 28 November: "modernizing old Kyr code if things could be
// expressed more nicely"): where data/'s Kyr and templates write by hand what the language now says plainly, by kind
// (scripts/kyr-modern/census.ts), ready to write so or left with why, and by file. Held as a ratchet that may only
// fall (test/small/kyr-modern.test.ts, ratchets.json).
//   bun scripts/kyr-modern.ts                 the counts, by kind and by the files with most
//   bun scripts/kyr-modern.ts --left          each one left, and why
//   bun scripts/kyr-modern.ts --write         the baseline written again (it may only fall)
//   bun scripts/kyr-modern.ts --convert=once  the ready ones of those kinds written so, each file proved the same
//     [--under=data/adventures,…]             module but for its latch against HEAD (scripts/kyr-modern/verify.ts);
//                                             only those under the paths given, if any
import '../src/boot/preload';
import { KyrCensus, type Found, type Kind } from './kyr-modern/census';
import { KyrConvert } from './kyr-modern/convert';
import { KyrVerify } from './kyr-modern/verify';
import { Ratchets } from './ratchet-ledger';
import type { RatchetLedger } from './ratchet-merge';

export interface Counted { kinds: Record<Kind, { all: number; ready: number }>; files: Record<string, number> }
export class KyrModern {
  static readonly kinds: Kind[] = ['once', 'double', 'pair', 'legacy'];
  static counted(found: Found[]): Counted {
    const kinds = Object.fromEntries(this.kinds.map(k => [k, { all: 0, ready: 0 }])) as Counted['kinds'];
    const files: Record<string, number> = {};
    for (const f of found) {
      kinds[f.kind].all++;
      if (!f.left) { kinds[f.kind].ready++; }
      files[f.file] = (files[f.file] ?? 0) + 1;
    }
    return { kinds, files: Object.fromEntries(Object.entries(files).sort(([a], [b]) => a.localeCompare(b))) };
  }
  static kept(): Counted {
    const ledger = Ratchets.read('ratchets.json');
    const kinds = Object.fromEntries(this.kinds.map(kind => {
      const all = ledger[`kyr-modern.kinds.${kind}.all`], ready = ledger[`kyr-modern.kinds.${kind}.ready`];
      if (!all || !ready || all.direction !== 'min' || ready.direction !== 'min') {
        throw new Error(`Missing Kyr modernity ratchet ${kind}`);
      }
      return [kind, { all: all.value, ready: ready.value }];
    })) as Counted['kinds'];
    const files = Object.fromEntries(Object.entries(Ratchets.group('kyr-modern.files')).filter(([, value]) => value > 0));
    return { kinds, files };
  }
  static improvements(now: Counted): RatchetLedger {
    const kept = this.kept();
    const more = [...this.kinds.filter(kind => now.kinds[kind].all > kept.kinds[kind].all
      || now.kinds[kind].ready > kept.kinds[kind].ready),
    ...Object.entries(now.files).filter(([file, value]) => value > (kept.files[file] ?? 0)).map(([file]) => file)];
    if (more.length) { throw new Error(`Kyr modernity counts increased: ${more.join(', ')}`); }
    const kinds = Object.fromEntries(this.kinds.flatMap(kind => [
      [`kyr-modern.kinds.${kind}.all`, { direction: 'min' as const, value: now.kinds[kind].all }],
      [`kyr-modern.kinds.${kind}.ready`, { direction: 'min' as const, value: now.kinds[kind].ready }],
    ]));
    return { ...Ratchets.falling('kyr-modern.files', now.files), ...kinds };
  }
  static update(now: Counted): void { Ratchets.update(this.improvements(now)); }
  private static report(found: Found[]) {
    const { kinds, files } = this.counted(found);
    for (const k of this.kinds) { console.log(`${k.padEnd(7)} ${kinds[k].all} (${kinds[k].ready} ready)`); }
    const top = Object.entries(files).sort(([, a], [, b]) => b - a).slice(0, 15);
    console.log(`\n${Object.keys(files).length} files; the most:`);
    for (const [file, n] of top) { console.log(`  ${String(n).padStart(4)}  ${file}`); }
  }
  private static async convert(found: Found[], kinds: string[]): Promise<number> {
    const files = KyrConvert.apply(found, kinds);
    const latched = found.filter(f => kinds.includes(f.kind) && !f.left && f.edit)
      .map(f => ({ file: f.file, rule: f.id, latch: f.latch!, once: f.kind === 'once' }));
    let bad = 0;
    for (const file of files) {
      const why = file.endsWith('.kyr') ? await KyrVerify.file(file, latched) : 'a template: proved by the drawn worlds';
      if (why) { console.log(`${file}: ${why}`); }
      if (why && why !== 'unparsed alone' && !why.startsWith('a template')) { bad++; }
    }
    console.log(`${latched.length} written in ${files.length} files; ${bad} differ`);
    return bad ? 1 : 0;
  }
  static async main(args: string[]): Promise<number> {
    const found = KyrCensus.run();
    const convert = args.find(a => a.startsWith('--convert='))?.slice('--convert='.length);
    const under = args.find(a => a.startsWith('--under='))?.slice('--under='.length).split(',');
    const within = found.filter(f => !under || under.some(u => f.file.startsWith(u)));
    if (convert) { return this.convert(within, convert.split(',')); }
    if (args.includes('--left')) {
      for (const f of found.filter(x => x.left)) { console.log(`${f.kind}\t${f.file}:${f.line}\t${f.id}\t${f.left}`); }
      return 0;
    }
    if (args.includes('--write')) { this.update(this.counted(found)); }
    this.report(found);
    return 0;
  }
}
if (import.meta.main) { process.exitCode = await KyrModern.main(process.argv.slice(2)); }
