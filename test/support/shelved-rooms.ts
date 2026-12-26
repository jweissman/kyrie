import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Scenarios } from '../../web/scenarios';
import { KeptFile } from '../../src/cli/service/kept-file';
import { PlayService } from '../../src/cli/service/play-service';
import type { PlaySession } from '../../src/session/play-session';
import { RoomHours } from './room-hours';
import { RoomShelf } from './room-shelf';
import { TownRoom } from './town-room';
import { TwoRoads, type TownAsked } from './two-roads';

// A play service's rooms with their files to be read (RoomShelf), in the town of two roads: the service can be begun
// again on the same files, and stopped at any one of its writes.
export class ShelvedRooms {
  private static readonly shelves: RoomShelf[] = [];
  service: PlayService;
  constructor(readonly shelf = new RoomShelf()) {
    ShelvedRooms.shelves.push(shelf);
    this.service = PlayService.files(shelf.directory);
  }
  // The town written out and listed for a service to open, and all of it taken away again once the specs are done.
  static town(asked: TownAsked): { manifest: string; clear(): void } {
    const directory = mkdtempSync(join(tmpdir(), 'kyrie-room-town-')), manifest = TwoRoads.written(directory, asked);
    Scenarios.list.push({ manifest, title: 'Oakhythe', seed: 'oak', note: '', detail: '' });
    return { manifest, clear: () => {
      Scenarios.list.splice(Scenarios.list.findIndex(s => s.manifest === manifest), 1);
      for (const shelf of this.shelves.splice(0)) { shelf.clear(); }
      rmSync(directory, { recursive: true, force: true });
    } };
  }
  room(id: string): TownRoom { return new TownRoom(this.service, this.shelf.directory, id); }
  // The service stopped, and another begun on the same files.
  again(): this { this.service = PlayService.files(this.shelf.directory); return this; }
  call(operation: string, input: Record<string, unknown>): Promise<unknown> {
    return this.service.call({ operation, input }, { role: 'dm' });
  }
  async offers(sessionId: string): Promise<{ actions: { id: string; label: string }[] }> {
    return await this.call('available_actions', { sessionId }) as { actions: { id: string; label: string }[] };
  }
  async hour(sessionId: string, at: number): Promise<unknown> {
    const { actions } = await this.offers(sessionId), { id } = actions.find(a => a.label === 'Wait an hour')!;
    return this.service.call(RoomHours.asked(sessionId, at, id), { role: 'dm' });
  }
  async revision(sessionId: string): Promise<number> {
    return (await this.call('observe', { sessionId }) as { revision: number }).revision;
  }
  // The game a room holds, once anything has been asked of it.
  session(id: string): PlaySession {
    const live = Reflect.get(this.service, 'live') as Map<string, { runner: { session: PlaySession } }>;
    return live.get(id)!.runner.session;
  }
  // The live game, written out whole as every room was before.
  live(id: string): string { return JSON.stringify(this.session(id).checkpoint()); }
  // While this is done, the first write of each file named so stops with half of its text on the disk, as the service
  // ending there leaves it.
  async stopped(at: RegExp, work: () => Promise<unknown>): Promise<unknown> {
    const write = KeptFile.write;
    KeptFile.write = async (path, text, flush) => {
      if (!at.test(path)) { return write.call(KeptFile, path, text, flush); }
      this.shelf.put(`${path.slice(this.shelf.directory.length + 1)}.stopped.tmp`, text.slice(0, text.length / 2));
      throw new Error('stopped');
    };
    try { return await work(); } finally { KeptFile.write = write; }
  }
}
