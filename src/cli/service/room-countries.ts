import { mkdir, readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import type { Campaign } from '../../campaign/campaign';
import { KeptShape } from '../../kept/kept-shape';
import { KeptFile } from './kept-file';
import { RoomCountry } from './room-country';

// The countries a play service's rooms were opened in, each kept once beside them (`countries/<digest>.json`) and named
// by what is in it, however many lives are led there (OR-7740). One is on the disk before any room that names it, and
// is never written over with another: what a room is given after is the room's own, in its own file. A room is opened
// with the very country it names or not at all, and never with one drawn again in its place.
export class RoomCountries {
  // The last one asked for: a room opened in it again has it neither written out nor read.
  private last?: { prepared: Campaign; country: RoomCountry };
  private readonly directory: string;
  constructor(private readonly rooms: string) { this.directory = join(rooms, 'countries'); }
  private path(digest: string): string { return join(this.directory, `${digest}.json`); }
  // The country as it was prepared, for a room to be kept against: written, unless it is there already as it should be.
  async of(prepared: Campaign): Promise<RoomCountry> {
    const known = this.last?.prepared === prepared ? this.last.country : undefined;
    if (known && await stat(this.path(known.digest)).then(() => true, () => false)) { return known; }
    const { country, text } = RoomCountry.of(prepared.save(true, true));
    if (await this.text(country.digest) !== text) {
      await mkdir(this.directory, { recursive: true });
      await KeptFile.write(this.path(country.digest), text);
      for (const directory of [this.directory, this.rooms]) { await KeptFile.settled(directory); }
    }
    this.last = { prepared, country };
    return country;
  }
  async read(digest: string): Promise<RoomCountry> {
    if (!/^[0-9a-f]{64}$/.test(digest)) { throw KeptShape.refused('room', 'it does not say which country it is in'); }
    const text = await this.text(digest), file = `countries/${digest}.json`;
    if (text === undefined) {
      throw KeptShape.refused('room', `the country it is in (${file}) is missing, and no other will do`);
    }
    if (RoomCountry.named(text) !== digest) {
      throw KeptShape.refused('room', `the country kept beside it (${file}) is not the one it was opened in`);
    }
    return RoomCountry.read(text);
  }
  private async text(digest: string): Promise<string | undefined> {
    try { return await readFile(this.path(digest), 'utf8'); } catch (error) {
      if (KeptFile.absent(error)) { return undefined; }
      throw error;
    }
  }
}
