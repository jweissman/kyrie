import type { RatchetLedger } from './ratchet-merge';
import type { DoorCounts, DoorKind } from './knowledge-door';

export class KnowledgeRatchets {
  static key(file: string, kind: string): string { return `knowledge-door.${JSON.stringify([file, kind])}`; }
  static counts(ledger: RatchetLedger): DoorCounts {
    const counts: DoorCounts = {};
    for (const [key, entry] of Object.entries(ledger).filter(([name]) => name.startsWith('knowledge-door.'))) {
      const [file, kind] = JSON.parse(key.slice('knowledge-door.'.length)) as [string, DoorKind];
      if (entry.direction !== 'min' || !Number.isSafeInteger(entry.value) || entry.value < 0) {
        throw new Error(`Invalid knowledge ratchet ${key}`);
      }
      if (entry.value > 0) { (counts[file] ??= {})[kind] = entry.value; }
    }
    return counts;
  }
  static improvements(ledger: RatchetLedger, counts: DoorCounts): RatchetLedger {
    const values: Record<string, number> = {};
    for (const [file, kinds] of Object.entries(counts)) {
      for (const [kind, value] of Object.entries(kinds)) {
        const key = this.key(file, kind), kept = ledger[key];
        if (!kept || kept.direction !== 'min' || !Number.isSafeInteger(value) || value < 0 || value > kept.value) {
          throw new Error(`New or invalid knowledge read ${key}`);
        }
        values[key] = value;
      }
    }
    const out: RatchetLedger = {};
    for (const [key, entry] of Object.entries(ledger).filter(([name]) => name.startsWith('knowledge-door.'))) {
      if (entry.direction !== 'min') { throw new Error(`Invalid knowledge ratchet ${key}`); }
      out[key] = { direction: 'min', value: values[key] ?? 0 };
    }
    return out;
  }
}