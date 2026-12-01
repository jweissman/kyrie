import type { CountryCache } from '../campaign/country-cache';
import { CommunityWriter } from './community/community-writer';
import type { Region } from './region-writer';

// What a country's writer keeps of what it wrote, by the countries a player's starts keep (CountryCache), never by
// the process: what a country's lines read that their key does not hold (public content a spec changes in place)
// reaches no start but those. Kept with the paintings their people hung once written, so that whoever is painted after
// them (the company's part: its scrivener) is painted as after the lines written (seam-1130's CI); the last few kept,
// and each caller given its own copy.
export class CountryWritings<T> {
  private readonly kept = new WeakMap<CountryCache, Map<string, { value: T;
    hung: ReturnType<typeof CommunityWriter.hung> }>>();
  constructor(private readonly copy: (value: T) => T) {}
  take(by: CountryCache, key: string, region: Region, write: () => T): T {
    const made = this.kept.get(by) ?? this.kept.set(by, new Map()).get(by)!, had = made.get(key);
    if (had) { CommunityWriter.hang(region, had.hung); return this.copy(had.value); }
    const value = write();
    made.set(key, { value, hung: CommunityWriter.hung(region) });
    for (const oldest of made.keys()) { if (made.size <= 4) { break; } made.delete(oldest); }
    return this.copy(value);
  }
}
