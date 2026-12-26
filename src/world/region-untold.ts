import { TextHash } from 'kyr-lang';
import { CommunityWriter } from './community/community-writer';
import type { Region } from './region-writer';

// What a country's writing holds that an inn's count does not change, kept for the country written again for it
// (WorldAssembler.built: the kits are placed against the country as written, and what the count says of the sites they
// made their own, region.told, is written after). Only the count reads region.told (RegionRumours.lines), so the
// country's other lines, and the deep under its woods, are taken up as they were written, never written again: every
// start had written its country twice whole, a third of a second of a fresh s0 (3 December). Kept by the country
// itself (the same object written again), and by all of it but its count (key): a country changed otherwise in
// between is written again whole. With the paintings its people hung once those lines were written, so that whoever is
// painted after them (the company's part) is painted as after the lines written (as CountryWritings keeps them).
// Kept only for one world's assembling (an instance for the files it is written into: RegionWriter.write), never by
// the process: what a country's lines read that the key does not hold (public content a spec changes in place)
// reaches no other start.
type Hung = ReturnType<typeof CommunityWriter.hung>;
type Files = [string, string][];
interface Untold { key: string; parts: Map<string, { lines: string[]; hung: Hung }> }
export class RegionUntold {
  private readonly kept = new WeakMap<Region, Untold>();
  private readonly files = new WeakMap<Region, Map<string, { lines: string[]; files: Files }>>();
  // All the country's writing reads but its count: the country but region.told, and how and with what it is written.
  static key(region: Region, ...also: unknown[]): string {
    return TextHash.of(JSON.stringify([{ ...region, told: undefined }, ...also]));
  }
  // A part of the country's lines (name) as it was written for the same key, or written now and kept: written, the
  // paintings its writing left hung after it; taken up, hung so again.
  part(region: Region, key: string, name: string, write: () => string[]): string[] {
    const had = this.kept.get(region), untold = had?.key === key ? had : { key, parts: new Map() };
    if (untold !== had) { this.kept.set(region, untold); }
    const known = untold.parts.get(name);
    if (known) { CommunityWriter.hang(region, known.hung); return known.lines; }
    const lines = write();
    untold.parts.set(name, { lines, hung: CommunityWriter.hung(region) });
    return lines;
  }
  // A file of the country made of its lines (RegionWriter.file), or as it was made of the same lines in the writing
  // before: the count is said in one file of a country's thirty or so.
  file(region: Region, name: string, lines: string[], make: (name: string, lines: string[]) => Files): Files {
    const made = this.files.get(region) ?? this.files.set(region, new Map()).get(region)!, had = made.get(name);
    if (had?.lines.length === lines.length && had.lines.every((l, i) => l === lines[i])) { return had.files; }
    const files = make(name, lines);
    made.set(name, { lines, files });
    return files;
  }
}
