import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { Campaign } from '../../src/campaign/campaign';
import type { Apart } from '../../src/kept/kept-apart';
import type { RoomGround } from '../../src/cli/service/room-ground';
import { FileSessionRepository } from '../../src/cli/service/session-repository';

// The files a play service keeps its rooms in, as they stand on the disk: each room's own, and beside them the
// countries (RoomCountries) and what was installed there in each room (RoomInstalls), read apart from any service.
export class RoomShelf {
  readonly directory = mkdtempSync(join(tmpdir(), 'kyrie-room-shelf-'));
  readonly repository = new FileSessionRepository(this.directory);
  get countries(): string[] { return this.within('countries'); }
  get installed(): string[] { return this.within('installed'); }
  private within(name: string): string[] {
    const directory = join(this.directory, name);
    return existsSync(directory) ? readdirSync(directory).map(f => join(name, f)).sort() : [];
  }
  // What is there, the index apart: a write stopped halfway leaves a name of its own.
  get files(): string[] {
    return [...readdirSync(this.directory).filter(f => !['index.json', 'countries', 'installed'].includes(f)).sort(),
      ...this.countries, ...this.installed];
  }
  text(file: string): string { return readFileSync(join(this.directory, file), 'utf8'); }
  put(file: string, text: string): void {
    mkdirSync(dirname(join(this.directory, file)), { recursive: true });
    writeFileSync(join(this.directory, file), text);
  }
  remove(file: string): void { rmSync(join(this.directory, file)); }
  // What a room's own file holds of a module and its definition, told apart from what is kept beside it (KeptApart).
  own(file: string): unknown[] {
    const { checkpoint: { save } } = JSON.parse(this.text(file)) as { checkpoint: { save: Record<string, Apart> } };
    return [save.module!, save.definition!].flatMap(part => RoomShelf.told(part));
  }
  private static told(apart: Apart): unknown[] {
    if (apart === 0) { return []; }
    if ('is' in apart) { return [apart.is]; }
    if ('list' in apart) { return apart.list.flatMap(run => Array.isArray(run) ? [] : run.own); }
    return Object.values(apart.parts).flatMap(part => this.told(part));
  }
  // Which writing of a file stands: another, once it is written again, were it to say the same.
  written(file: string): string {
    const { ino, mtimeMs, size } = statSync(join(this.directory, file));
    return `${ino} ${mtimeMs} ${size}`;
  }
  // A campaign kept as a room's, in the country it was prepared from.
  async keep(id: string, campaign: Campaign, country: RoomGround): Promise<void> {
    const at = new Date().toISOString(), { seed } = campaign.state;
    await this.repository.write({ version: 1, id, createdAt: at, updatedAt: at, receipts: [], requests: {}, country,
      manifest: { seed, specified: [], generated: [], unsupported: [] }, checkpoint: { version: 2,
        save: campaign.save(true, true), transcript: { version: 1, scenario: id, seed, steps: [], complete: true } } });
  }
  // The room taken up from its file, and the country as it was read with it.
  async opened(id: string): Promise<{ campaign: Campaign; country: RoomGround }> {
    const { checkpoint, country } = (await new FileSessionRepository(this.directory).read(id))!;
    return { campaign: Campaign.restore(checkpoint.save, { owned: true, trusted: true }), country: country! };
  }
  clear(): void { rmSync(this.directory, { recursive: true, force: true }); }
}
