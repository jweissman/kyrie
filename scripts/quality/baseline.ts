import { Ratchets } from '../ratchet-ledger';
import type { RatchetLedger } from '../ratchet-merge';
import { AtomicFile } from '../../src/cli/atomic-file';
import { QualityBands } from './bands';

export class QualityBaseline {
  static read(): Record<'ci' | 'local', Record<string, number>> {
    return { ci: Ratchets.group('quality.ci'), local: Ratchets.group('quality.local') };
  }
  // A measure with no limit kept is held by none, and gets one only where it is asked for by name (begun: --only=): an
  // update of every reading had begun to hold thirty that are read and not held, the milliseconds of a leg among them.
  static improvements(environment: 'ci' | 'local', kept: Record<string, number | undefined>,
    readings: Record<string, number | null>, begun: readonly string[] = []): RatchetLedger {
    return Object.fromEntries(Object.entries(readings).flatMap(([key, value]) =>
      value !== null && Number.isFinite(value) && !QualityBands.reported.has(key)
      && (kept[key] === undefined ? begun.includes(key) : value < kept[key]!)
      ? [[`quality.${environment}.${key}`, { direction: 'min', value }]] : []));
  }
  static async write(): Promise<void> {
    await AtomicFile.write('scripts/quality/baseline.json', `${JSON.stringify(this.read(), null, 1)}\n`);
  }
}