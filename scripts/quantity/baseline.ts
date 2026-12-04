import { readFileSync } from 'node:fs';
import { Ratchets } from '../ratchet-ledger';
import { AtomicFile } from '../../src/cli/atomic-file';

export class QuantityBaseline {
  static read(): { bands: Record<string, { floor?: number; ceiling?: number }>; ratchets: Record<string, number> } {
    const { bands } = JSON.parse(readFileSync('scripts/quantity/bands.json', 'utf8')) as
      { bands: Record<string, { floor?: number; ceiling?: number }> };
    return { bands, ratchets: Ratchets.group('quantity') };
  }
  static async write(): Promise<void> {
    await AtomicFile.write('scripts/quantity/baseline.json', `${JSON.stringify(this.read(), null, 1)}\n`);
  }
}