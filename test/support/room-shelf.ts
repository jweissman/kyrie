import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Campaign } from '../../src/campaign/campaign';
import type { RoomCountry } from '../../src/cli/service/room-country';
import { FileSessionRepository } from '../../src/cli/service/session-repository';

// The files a play service keeps its rooms in, as they stand on the disk: each room's own, and the countries beside
// them (RoomCountries), read apart from any service.
export class RoomShelf {
  readonly directory = mkdtempSync(join(tmpdir(), 'kyrie-room-shelf-'));
  readonly repository = new FileSessionRepository(this.directory);
  get countries(): string[] {
    return existsSync(join(this.directory, 'countries'))
      ? readdirSync(join(this.directory, 'countries')).map(f => join('countries', f)).sort() : [];
  }
  // What is there, the index apart: a write stopped halfway leaves a name of its own.
  get files(): string[] {
    return [...readdirSync(this.directory).filter(f => f !== 'index.json' && f !== 'countries').sort(), ...this.countries];
  }
  text(file: string): string { return readFileSync(join(this.directory, file), 'utf8'); }
  put(file: string, text: string): void { writeFileSync(join(this.directory, file), text); }
  remove(file: string): void { rmSync(join(this.directory, file)); }
  // Which writing of a file stands: another, once it is written again, were it to say the same.
  written(file: string): string {
    const { ino, mtimeMs, size } = statSync(join(this.directory, file));
    return `${ino} ${mtimeMs} ${size}`;
  }
  // A campaign kept as a room's, in the country it was prepared from.
  async keep(id: string, campaign: Campaign, country: RoomCountry): Promise<void> {
    const at = new Date().toISOString(), { seed } = campaign.state;
    await this.repository.write({ version: 1, id, createdAt: at, updatedAt: at, receipts: [], requests: {}, country,
      manifest: { seed, specified: [], generated: [], unsupported: [] }, checkpoint: { version: 2,
        save: campaign.save(true, true), transcript: { version: 1, scenario: id, seed, steps: [], complete: true } } });
  }
  // The room taken up from its file, and the country as it was read with it.
  async opened(id: string): Promise<{ campaign: Campaign; country: RoomCountry }> {
    const { checkpoint, country } = (await new FileSessionRepository(this.directory).read(id))!;
    return { campaign: Campaign.restore(checkpoint.save, { owned: true, trusted: true }), country: country! };
  }
  clear(): void { rmSync(this.directory, { recursive: true, force: true }); }
}
