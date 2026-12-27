import { mkdir, readdir, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { KeptShape } from '../../kept/kept-shape';
import { KeptFile } from './kept-file';
import { RoomCountry } from './room-country';

// What each room of a play service has had installed in its country (`installed/<room>.<digest>.json`, OR-12121): the
// country as it has grown there, told apart from the one the room was opened in, and named by what is in it. It is
// written when something is installed, and by no command after it; it is on the disk before the room's file that names
// it, and is never written over. It is one room's alone, by its name, so that once that room's file names another it
// can be cleared without asking what any other room has.
export class RoomInstalls {
  private readonly directory: string;
  constructor(private readonly rooms: string) { this.directory = join(rooms, 'installed'); }
  private static file(room: string, digest: string): string { return `${room}.${digest}.json`; }
  async keep(room: string, digest: string, text: string): Promise<void> {
    const path = join(this.directory, RoomInstalls.file(room, digest));
    if (await KeptFile.text(path) === text) { return; }
    await mkdir(this.directory, { recursive: true });
    await KeptFile.write(path, text);
    for (const directory of [this.directory, this.rooms]) { await KeptFile.settled(directory); }
  }
  async read(room: string, digest: string, on: RoomCountry): Promise<RoomCountry> {
    if (!KeptFile.digest.test(digest)) { throw KeptShape.refused('room', 'it does not say what was installed in it'); }
    const file = RoomInstalls.file(room, digest), text = await KeptFile.text(join(this.directory, file));
    if (text === undefined) {
      throw KeptShape.refused('room',
        `what was installed in it (installed/${file}) is missing, and nothing else will do`);
    }
    if (RoomCountry.named(text) !== digest) {
      throw KeptShape.refused('room', `what was installed in it (installed/${file}) is not as it was written`);
    }
    return RoomCountry.read(text, digest, on);
  }
  // Once a room's file names this one (or none), whatever else was kept for it goes: the one before, and any that a
  // stop left with no room naming it. The room's own file is put on the disk first, by its name, or a stop here would
  // leave it naming one that is gone.
  async clear(room: string, digest = ''): Promise<void> {
    await KeptFile.settled(this.rooms);
    const kept = RoomInstalls.file(room, digest);
    for (const name of await readdir(this.directory)) {
      if (name.startsWith(`${room}.`) && name !== kept) { await rm(join(this.directory, name), { force: true }); }
    }
  }
}
