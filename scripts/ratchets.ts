import { readFileSync, writeFileSync } from 'node:fs';
import { SpecHorizons } from './spec-horizons';
import { RatchetMerge, type RatchetLedger } from './ratchet-merge';
import { WorldStarters } from './world-starters';
import { CanonPorts } from './canon-ports';
import { CanonReads } from './canon-reads';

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
  static group(prefix: string): Record<string, number> {
    return Object.fromEntries(Object.entries(this.read('ratchets.json')).filter(([key]) => key.startsWith(`${prefix}.`))
      .map(([key, entry]) => [key.slice(prefix.length + 1), entry.value]));
  }
  static update(measurements: RatchetLedger): void {
    const file = 'ratchets.json', kept = this.read(file);
    this.write(file, RatchetMerge.merge(kept, kept, { ...kept, ...measurements }));
  }
  static falling(prefix: string, counts: Record<string, number>): RatchetLedger {
    const keys = new Set([...Object.keys(this.group(prefix)), ...Object.keys(counts)]);
    return Object.fromEntries([...keys].map(key => [`${prefix}.${key}`, { direction: 'min', value: counts[key] ?? 0 }]));
  }
}

if (import.meta.main) {
  const [command, ...args] = process.argv.slice(2);
  if (command === 'merge' && args.length === 3) {
    const [base, ours, theirs] = args as [string, string, string];
    Ratchets.write(ours, RatchetMerge.merge(Ratchets.read(base), Ratchets.read(ours), Ratchets.read(theirs)));
  } else if (command === 'update' && args.length === 0) {
    const counts = SpecHorizons.census();
    const measured: RatchetLedger = { ...Ratchets.falling('canon-ports', CanonPorts.count()),
      ...Ratchets.falling('canon-reads', CanonReads.count()),
      'spec-horizons.horizon': { direction: 'max' as const, value: counts.horizon },
      'spec-horizons.rules': { direction: 'min' as const, value: counts.rules },
      'untimed-specs': { direction: 'min' as const, value: Ratchets.untimed() },
      'world-starters': { direction: 'min' as const, value: WorldStarters.list().length } };
    Ratchets.update(measured);
  } else {
    throw new Error('Usage: bun scripts/ratchets.ts merge <base> <ours> <theirs> | update');
  }
}