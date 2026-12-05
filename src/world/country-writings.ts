import type { CountryCache } from '../campaign/country-cache';
import { CommunityWriter } from './community/community-writer';
import type { Region } from './region-writer';
import { Portraits } from '../paintings/portraits';
import { TextHash } from 'kyr-lang';

// What a country's writer keeps of what it wrote, by the countries a player's starts keep (CountryCache), never by
// the process: what a country's lines read that their key does not hold (public content a spec changes in place)
// reaches no start but those. Kept with the paintings their people hung once written, so that whoever is painted after
// them (the company's part: its scrivener) is painted as after the lines written (seam-1130's CI); the last few kept,
// and each caller given its own copy.
export class CountryWritings<T> {
  private readonly kept = new WeakMap<CountryCache, Map<string, { value: T;
    hung: ReturnType<typeof CommunityWriter.hung> }>>();
  // name: what they are, for the store's key (a keeping on disk: CountryCache's store, OR-7774).
  constructor(private readonly name: string, private readonly copy: (value: T) => T) {}
  take(by: CountryCache, key: string, region: Region, write: () => T): T {
    const made = this.kept.get(by) ?? this.kept.set(by, new Map()).get(by)!, had = made.get(key) ?? this.read(by, key);
    if (had) { made.set(key, had); CommunityWriter.hang(region, had.hung); return this.copy(had.value); }
    const value = write(), hung = CommunityWriter.hung(region);
    made.set(key, { value, hung });
    this.write(by, key, value, hung);
    for (const oldest of made.keys()) { if (made.size <= 4) { break; } made.delete(oldest); }
    return this.copy(value);
  }
  private file(by: CountryCache, key: string): string {
    return `${by.store!.content}-writings-${this.name}-${TextHash.of(key)}`;
  }
  // Kept on disk where the keeping has a store: the lines and the paintings hung, by the same key, read back whole.
  private read(by: CountryCache, key: string): { value: T; hung: Portraits | undefined } | undefined {
    const text = by.store?.readNow?.(this.file(by, key));
    if (!text) { return undefined; }
    try {
      const kept = JSON.parse(text) as { key: string; value: T; hung?: { held: string[]; taken: string[] } };
      return kept.key === key ? { value: kept.value, hung: kept.hung ? Portraits.from(kept.hung) : undefined }
        : undefined;
    } catch { return undefined; }
  }
  private write(by: CountryCache, key: string, value: T, hung: Portraits | undefined): void {
    const store = by.store;
    if (!store?.write) { return; }
    by.writes(store.write(this.file(by, key), JSON.stringify({ key, value, ...hung ? { hung } : {} })));
  }
}
