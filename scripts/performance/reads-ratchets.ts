import type { RatchetLedger } from '../ratchet-merge';

export class ReadsRatchets {
  static improvements(kept: RatchetLedger, now: Record<string, number>): RatchetLedger {
    if (now.held !== kept['reads-census.held.min']?.value || now.held !== kept['reads-census.held.max']?.value) {
      throw new Error('The rules held changed');
    }
    const out: RatchetLedger = {};
    for (const name of ['rules', 'groundings', 'nothing', 'unmet', 'attackUnmet']) {
      const key = `reads-census.${name}`, entry = kept[key], value = now[name];
      if (!entry || value === undefined || !Number.isFinite(value)) { throw new Error(`Missing census value ${name}`); }
      if (entry.direction === 'min' ? value < entry.value : value > entry.value) {
        out[key] = { direction: entry.direction, value };
      }
    }
    return out;
  }
}