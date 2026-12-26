import { afterAll, beforeAll, describe, expect, it, spyOn } from 'bun:test';
import { createHash } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Scenarios } from '../web/scenarios';
import { KeptFile } from '../src/cli/service/kept-file';
import { PlayService } from '../src/cli/service/play-service';
import { PlaySituation } from '../src/cli/service/play-situation';
import type { StoredSession } from '../src/cli/service/session-repository';
import { RoomHours } from './support/room-hours';
import { RoomShelf } from './support/room-shelf';
import { TownRoom } from './support/town-room';
import { TwoRoads } from './support/two-roads';

// A play service's rooms on the disk (OR-7740): the country they were opened in kept once beside them, by what is in
// it, and each room's file its own life, which is all a command writes. The town is the one test/two-rooms plays.
const town = mkdtempSync(join(tmpdir(), 'kyrie-room-files-')), manifest = TwoRoads.written(town, { placed: true });
const shelves: RoomShelf[] = [];
class Rooms {
  service: PlayService;
  constructor(readonly shelf = new RoomShelf()) {
    shelves.push(shelf);
    this.service = PlayService.files(shelf.directory);
  }
  room(id: string): TownRoom { return new TownRoom(this.service, this.shelf.directory, id); }
  // The service stopped, and another begun on the same files.
  again(): this { this.service = PlayService.files(this.shelf.directory); return this; }
  call(operation: string, input: Record<string, unknown>): Promise<unknown> {
    return this.service.call({ operation, input }, { role: 'dm' });
  }
  async hour(sessionId: string, at: number): Promise<unknown> {
    const { actions } = await this.call('available_actions', { sessionId }) as { actions: { id: string; label: string }[] };
    const { id } = actions.find(a => a.label === 'Wait an hour')!;
    return this.service.call(RoomHours.asked(sessionId, at, id), { role: 'dm' });
  }
  async revision(sessionId: string): Promise<number> {
    return (await this.call('observe', { sessionId }) as { revision: number }).revision;
  }
  // The live game, written out whole as every room was before.
  live(id: string): string {
    const live = Reflect.get(this.service, 'live') as Map<string, { runner: { session: { checkpoint(): unknown } } }>;
    return JSON.stringify(live.get(id)!.runner.session.checkpoint());
  }
}
beforeAll(() => { Scenarios.list.push({ manifest, title: 'Oakhythe', seed: 'oak', note: '', detail: '' }); });
afterAll(() => {
  Scenarios.list.splice(Scenarios.list.findIndex(s => s.manifest === manifest), 1);
  for (const shelf of shelves) { shelf.clear(); }
  rmSync(town, { recursive: true, force: true });
});
describe('the files of a play service\'s rooms', () => {
  it('are one country, written once, and a life each, which is all a command writes', async () => {
    const rooms = new Rooms(), { shelf } = rooms;
    await rooms.room('a').open(manifest);
    const [country] = shelf.countries as [string], once = shelf.written(country);
    expect(country).toBe(`countries/${createHash('sha256').update(shelf.text(country)).digest('hex')}.json`);
    await rooms.room('b').open(manifest);
    const first = await rooms.hour('a', 0), b = shelf.written('b.json');
    await rooms.hour('a', 1);
    expect(shelf.files).toEqual(['a.json', 'b.json', country]);
    expect([shelf.written(country), shelf.written('b.json')]).toEqual([once, b]);
    // Nothing of the country's in a room's file; and the two together are the room as it stands, to the letter.
    const own = JSON.parse(shelf.text('a.json')) as { version: number; checkpoint: { save: { module: unknown } } };
    expect(own.version).toBe(2);
    expect(shelf.text('a.json').length * 4).toBeLessThan(shelf.text(country).length);
    expect(JSON.stringify(own.checkpoint.save.module)).not.toContain('"easton"');
    expect(JSON.stringify((await shelf.repository.read('a'))!.checkpoint)).toBe(rooms.live('a'));
    // Begun again on the files, a request made before is answered as it was, and one behind the times refused.
    rooms.again();
    expect(await rooms.hour('a', 0)).toEqual(first);
    await expect(rooms.call('command', { sessionId: 'a', expectedRevision: 1, requestId: 'late', actionId: 'wait_hour' }))
      .rejects.toThrow('Revision conflict: current 2');
    await rooms.hour('a', 2);
    expect([shelf.written(country), shelf.written('b.json')]).toEqual([once, b]);
    expect(shelf.text('a.json').length * 4).toBeLessThan(shelf.text(country).length);
    expect(JSON.stringify((await shelf.repository.read('a'))!.checkpoint)).toBe(rooms.live('a'));
  }, 30000);
  it('have what their host set up in them as their own, one country beside them all', async () => {
    const rooms = new Rooms(), { shelf } = rooms, relief = { id: 'merrow_relief', pressure: 'lean' };
    const setups = { a: { situation: { ...relief, need: 'bread', deadline: 'ten' } },
      b: { situation: { ...relief, need: 'wages', deadline: 'noon' } }, c: {} };
    for (const [sessionId, setup] of Object.entries(setups)) {
      await rooms.call('start_session', { sessionId, seed: 'rain', campaign: PlaySituation.campaign, ...setup });
    }
    expect(shelf.files).toEqual(['a.json', 'b.json', 'c.json', shelf.countries[0]!]);
    expect(shelf.files.map(f => /reliefAsked/.test(shelf.text(f)))).toEqual([true, true, false, false]);
    rooms.again();
    const drawn = await Promise.all(Object.keys(setups).map(sessionId =>
      rooms.call('inspect', { sessionId, view: 'situation' }) as Promise<{ situation: unknown }>));
    expect(drawn.map(d => d.situation)).toEqual([expect.objectContaining({ need: 'bread' }),
      expect.objectContaining({ need: 'wages' }), null]);
  }, 30000);
  it('open with the very country they name or not at all, and none is made in its place', async () => {
    const rooms = new Rooms(), { shelf } = rooms;
    await rooms.room('a').open(manifest);
    await rooms.hour('a', 0);
    const [country] = shelf.countries as [string], text = shelf.text(country), life = shelf.text('a.json');
    const refused = async (why: string) => {
      const files = shelf.files;
      rooms.again();
      for (const [operation, input] of [['resume_session', {}], ['start_session', { campaign: manifest }]] as const) {
        await expect(rooms.call(operation, { sessionId: 'a', ...input })).rejects.toThrow(
          `This room cannot be opened: the country ${why}. Nothing of it was read.`);
      }
      expect([shelf.files, shelf.text('a.json')]).toEqual([files, life]);
    };
    shelf.remove(country);
    await refused(`it is in (${country}) is missing, and no other will do`);
    // Another country under its name, a word of it changed.
    shelf.put(country, text.replace('Easton', 'Weston'));
    await refused(`kept beside it (${country}) is not the one it was opened in`);
    shelf.put(country, text);
    expect(await rooms.again().revision('a')).toBe(1);
  }, 30000);
  it('kept whole by an earlier build, stand alone and are read as they are', async () => {
    const rooms = new Rooms(), old = new Rooms();
    await rooms.room('a').open(manifest);
    await rooms.hour('a', 0);
    const { country, ...whole } = (await rooms.shelf.repository.read('a'))!;
    expect(country).toBeDefined();
    old.shelf.put('a.json', JSON.stringify(whole satisfies StoredSession));
    rooms.again();
    for (const operation of ['history', 'teleplay', 'resume_session', 'list_sessions']) {
      const input = operation === 'list_sessions' ? {} : { sessionId: 'a' };
      expect(await old.call(operation, input)).toEqual(await rooms.call(operation, input));
    }
    await old.hour('a', 1);
    expect(old.shelf.files).toEqual(['a.json']);
  }, 30000);
});
describe('a play service stopped as it writes', () => {
  // Each write in turn stopped with half of its text on the disk, as the service ending there leaves it.
  it('leaves what stood last, whether at the country, between it and the room, or at the room', async () => {
    const rooms = new Rooms(), { shelf } = rooms, write = KeptFile.write.bind(KeptFile);
    let stop: RegExp | undefined;
    const stopped = spyOn(KeptFile, 'write').mockImplementation(async (path, text, flush) => {
      if (!stop?.test(path)) { return write(path, text, flush); }
      shelf.put(`${path.slice(shelf.directory.length + 1)}.stopped.tmp`, text.slice(0, text.length / 2));
      throw new Error('stopped');
    });
    try {
      stop = /countries/;
      await expect(rooms.room('a').open(manifest)).rejects.toThrow('stopped');
      expect(shelf.files.map(f => f.replace(/[0-9a-f]{64}/, 'it'))).toEqual(['countries/it.json.stopped.tmp']);
      // The country written, and the room not: no room is there, and the next one opened takes the country up.
      stop = /a\.json$/;
      await expect(rooms.again().room('a').open(manifest)).rejects.toThrow('stopped');
      const country = shelf.countries.find(f => f.endsWith('.json'))!, once = shelf.written(country);
      expect(await rooms.again().call('list_sessions', {})).toEqual({ sessions: [] });
      stop = undefined;
      await rooms.room('a').open(manifest);
      expect(shelf.written(country)).toBe(once);
      await rooms.hour('a', 0);
      // A command's own write: the hour is not passed, for the service going on or for another, and may be asked again.
      stop = /a\.json$/;
      await expect(rooms.hour('a', 1)).rejects.toThrow('stopped');
      stop = undefined;
      expect([await rooms.revision('a'), await rooms.again().revision('a')]).toEqual([1, 1]);
      expect(await rooms.hour('a', 1)).toMatchObject({ revision: 2 });
      expect(shelf.written(country)).toBe(once);
    } finally { stopped.mockRestore(); }
  }, 30000);
  // The same of a process ended from outside, wherever it was.
  it('killed at any moment, has kept every hour it answered and at most the one it was at', async () => {
    const rooms = new Rooms(), { shelf } = rooms, ids = ['a', 'b', 'c'];
    for (const id of ids) { await rooms.room(id).open(manifest); }
    await Promise.all(ids.map(async (id, n) => {
      const child = Bun.spawn(['bun', 'test/support/room-hours.ts', shelf.directory, id],
        { stdout: 'pipe', stderr: 'inherit' });
      const reader = child.stdout.getReader();
      let said = '';
      while (said.split('\n').length < 4) {
        const { value, done } = await reader.read();
        if (done) { throw new Error(`the service ended by itself: ${said}`); }
        said += new TextDecoder().decode(value);
      }
      await Bun.sleep(n * 7);
      child.kill('SIGKILL');
      await child.exited;
      for (let r = await reader.read(); !r.done; r = await reader.read()) { said += new TextDecoder().decode(r.value); }
      const answered = Number(said.trim().split('\n').at(-1)!.split(' ')[0]);
      const receipts = await new Rooms(shelf).room(id).receipts();
      expect([answered, answered + 1]).toContain(receipts.length);
      expect(receipts.map(r => r.id)).toEqual(receipts.map((_r, i) => `hour-${i}`));
    }));
  }, 60000);
});
