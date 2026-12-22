// Git's merge driver for the files kept by key (.gitattributes; scripts/landing/merge-drivers.sh names it to git), in
// place of a merge by line, which conflicts on nearly every pair of branches:
//   ratchets   ratchets.json, key by key and by direction (scripts/ratchet-merge.ts). In a rebase, or with
//              KYRIE_RATCHET_BAR (a revision), main's own ledger is the bar a weakening is read against.
//   timings    test/timings.json: a spec's time from the side that moved it from the ancestor, the commit's being
//              applied where both did (a later reading); a spec new on either side kept, one gone from a side gone.
//   bun --config=/dev/null scripts/landing/ledger-merge.ts ratchets|timings %O %A %B      git reads the result from %A
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { RatchetMerge, type RatchetLedger } from '../ratchet-merge';
import { Ratchets } from '../ratchet-ledger';

export interface Timings { version: number; files: Record<string, number> }
export class LedgerMerge {
  static timings(base: Timings, ours: Timings, theirs: Timings): Timings {
    const files: Record<string, number> = {}, was = base.files;
    for (const file of new Set([...Object.keys(ours.files), ...Object.keys(theirs.files)])) {
      const [left, right] = [ours.files[file], theirs.files[file]];
      const kept = right === was[file] ? left : right;
      // Gone from one side and left as it was on the other: gone. Gone from one and timed again on the other: kept.
      const time = kept ?? (left === was[file] || right === was[file] ? undefined : left ?? right);
      if (time !== undefined) { files[file] = time; }
    }
    return { ...ours, files };
  }
  private static git(...args: string[]): string {
    return Bun.spawnSync(['git', ...args], { stderr: 'ignore' }).stdout.toString();
  }
  private static read<T>(file: string, none: T): T {
    const text = readFileSync(file, 'utf8');
    return text.trim() ? JSON.parse(text) as T : none;
  }
  static text(timings: Timings): string { return `${JSON.stringify(timings, null, 2)}\n`; }
  // Main's ledger as the rebase or the stack has it, or none: a merge outside them holds each side to the ancestor.
  static bar(): RatchetLedger | undefined {
    const onto = this.git('rev-parse', '--git-path', 'rebase-merge/onto').trim();
    const main = process.env.KYRIE_RATCHET_BAR || (existsSync(onto) ? readFileSync(onto, 'utf8').trim() : '');
    const text = main && this.git('show', `${main}:ratchets.json`);
    return text ? JSON.parse(text) as RatchetLedger : undefined;
  }
  static main([kind, base, ours, theirs]: string[]): number {
    if (!base || !ours || !theirs || !['ratchets', 'timings'].includes(kind!)) {
      console.error('usage: ledger-merge.ts ratchets|timings %O %A %B');
      return 2;
    }
    try {
      if (kind === 'ratchets') {
        const [b, o, t] = [base, ours, theirs].map(file => this.read<RatchetLedger>(file, {}));
        Ratchets.write(ours, RatchetMerge.merge(b!, o!, t!, this.bar()));
      } else {
        const [b, o, t] = [base, ours, theirs].map(file => this.read<Timings>(file, { version: 1, files: {} }));
        writeFileSync(ours, this.text(this.timings(b!, o!, t!)));
      }
      return 0;
    } catch (error) { console.error(`error: ${(error as Error).message}`); return 1; }
  }
}
if (import.meta.main) { process.exit(LedgerMerge.main(process.argv.slice(2))); }
