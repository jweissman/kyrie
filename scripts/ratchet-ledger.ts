import { readFileSync, writeFileSync } from 'node:fs';
import { RatchetMerge, type RatchetLedger } from './ratchet-merge';

export class Ratchets {
  static read(file: string): RatchetLedger { return JSON.parse(readFileSync(file, 'utf8')) as RatchetLedger; }
  static untimed(): number {
    const kept = (JSON.parse(readFileSync('test/timings.json', 'utf8')) as { files: Record<string, number> }).files;
    const specs = [...new Bun.Glob('test/**/*.test.ts').scanSync('.')]
      .filter(s => !s.startsWith('test/small/') && !s.startsWith('test/support/') && !/-(?:browser|images)\.test\.ts$/.test(s));
    return specs.filter(s => kept[s] === undefined).length;
  }
  static write(file: string, ledger: RatchetLedger): void {
    writeFileSync(file, this.text(ledger));
  }
  static text(ledger: RatchetLedger): string {
    const rows = Object.entries(ledger).filter(([key, kept]) => !RatchetMerge.ruled(key, kept))
      .sort(([first], [second]) => first < second ? -1 : first > second ? 1 : 0);
    return `{\n${rows.map(([key, value]) => `  ${JSON.stringify(key)}: ${JSON.stringify(value)}`).join(',\n')}\n}\n`;
  }
  static group(prefix: string, file = 'ratchets.json'): Record<string, number> {
    return Object.fromEntries(Object.entries(this.read(file)).filter(([key]) => key.startsWith(`${prefix}.`))
      .map(([key, entry]) => [key.slice(prefix.length + 1), entry.value]));
  }
  static update(measurements: RatchetLedger, file = 'ratchets.json'): void {
    const kept = this.read(file), now = { ...kept, ...measurements }, brought = RatchetMerge.brought(kept, now);
    if (brought.length) { throw new Error(`New where the census is held at none: ${brought.join('; ')}`); }
    this.write(file, RatchetMerge.merge(kept, kept, now));
  }
  static falling(prefix: string, counts: Record<string, number>): RatchetLedger {
    const keys = new Set([...Object.keys(this.group(prefix)), ...Object.keys(counts)]);
    return Object.fromEntries([...keys].map(key => [`${prefix}.${key}`, { direction: 'min', value: counts[key] ?? 0 }]));
  }
}