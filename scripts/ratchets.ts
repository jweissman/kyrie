import { readFileSync, writeFileSync } from 'node:fs';
import { SpecHorizons } from './spec-horizons';
import { RatchetMerge, type RatchetLedger } from './ratchet-merge';
import { WorldStarters } from './world-starters';

export class Ratchets {
  static read(file: string): RatchetLedger { return JSON.parse(readFileSync(file, 'utf8')) as RatchetLedger; }
  static untimed(): number {
    const kept = (JSON.parse(readFileSync('test/timings.json', 'utf8')) as { files: Record<string, number> }).files;
    const specs = [...new Bun.Glob('test/**/*.test.ts').scanSync('.')]
      .filter(s => !s.startsWith('test/small/') && !s.startsWith('test/support/') && !/-(?:browser|images)\.test\.ts$/.test(s));
    return specs.filter(s => kept[s] === undefined).length;
  }
  static write(file: string, ledger: RatchetLedger): void {
    const rows = Object.entries(ledger).sort(([first], [second]) => first.localeCompare(second));
    writeFileSync(file, `{\n${rows.map(([key, value]) => `  ${JSON.stringify(key)}: ${JSON.stringify(value)}`).join(',\n')}\n}\n`);
  }
}

if (import.meta.main) {
  const [command, ...args] = process.argv.slice(2);
  if (command === 'merge' && args.length === 3) {
    const [base, ours, theirs] = args as [string, string, string];
    Ratchets.write(ours, RatchetMerge.merge(Ratchets.read(base), Ratchets.read(ours), Ratchets.read(theirs)));
  } else if (command === 'update' && args.length === 0) {
    const file = 'ratchets.json', kept = Ratchets.read(file), counts = SpecHorizons.census();
    const measured = { ...kept,
      'spec-horizons.horizon': { direction: 'max' as const, value: counts.horizon },
      'spec-horizons.rules': { direction: 'min' as const, value: counts.rules },
      'untimed-specs': { direction: 'min' as const, value: Ratchets.untimed() },
      'world-starters': { direction: 'min' as const, value: WorldStarters.list().length } };
    Ratchets.write(file, RatchetMerge.merge(kept, kept, measured));
  } else {
    throw new Error('Usage: bun scripts/ratchets.ts merge <base> <ours> <theirs> | update');
  }
}