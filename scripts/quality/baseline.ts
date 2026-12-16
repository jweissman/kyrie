import { Ratchets } from '../ratchet-ledger';
import type { RatchetLedger } from '../ratchet-merge';
import { AtomicFile } from '../../src/cli/atomic-file';
import { QualityBands } from './bands';

export class QualityBaseline {
  static read(): Record<'ci' | 'local', Record<string, number>> {
    return { ci: Ratchets.group('quality.ci'), local: Ratchets.group('quality.local') };
  }
  static improvements(environment: 'ci' | 'local', kept: Record<string, number | undefined>,
    readings: Record<string, number | null>): RatchetLedger {
    return Object.fromEntries(Object.entries(readings).flatMap(([key, value]) =>
      value !== null && Number.isFinite(value) && !QualityBands.reported.has(key)
      && (kept[key] === undefined || value < kept[key]!)
      ? [[`quality.${environment}.${key}`, { direction: 'min', value }]] : []));
  }
  static async write(): Promise<void> {
    await AtomicFile.write('scripts/quality/baseline.json', `${JSON.stringify(this.read(), null, 1)}\n`);
  }
}