import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { HeadsBuild } from '../scripts/heads-build';
import { PlayService, type ServiceAccess } from '../src/cli/service/play-service';
import { RoomShelf } from './support/room-shelf';

// A hosted table: each account a tenant, seeing and entering only its own rooms, its limit its own; a room no one is
// in is put down to make way for another and read again when next entered (PlayRooms, DR-473).
describe('a hosted table', () => {
  const shelf = new RoomShelf(), service = PlayService.files(shelf.directory, 2);
  const ada: ServiceAccess = { role: 'dm', principal: 'ada', tenant: 'ada' };
  const bo: ServiceAccess = { role: 'dm', principal: 'bo', tenant: 'bo' };
  const call = (access: ServiceAccess, operation: string, input: Record<string, unknown>) =>
    service.call({ operation, input }, access);
  const start = { world: 's0', character: { name: 'Wren', calling: 'warrior' } };
  beforeAll(() => HeadsBuild.main(), 120000);
  afterAll(() => shelf.clear());
  it('keeps each tenant to its own rooms and puts down an idle room before refusing one', async () => {
    await call(ada, 'start_session', { sessionId: 'x', ...start });
    await call(bo, 'start_session', { sessionId: 'y', ...start });
    await call(ada, 'start_session', { sessionId: 'z', ...start });
    const ids = async (access: ServiceAccess) =>
      ((await call(access, 'list_sessions', {})) as { sessions: { id: string }[] }).sessions.map(s => s.id).sort();
    expect([await ids(ada), await ids(bo), await ids({ role: 'dm' })]).toEqual([['x', 'z'], ['y'], ['x', 'y', 'z']]);
    await expect(call(bo, 'observe', { sessionId: 'x' })).rejects.toThrow('No session x');
    await expect(call(bo, 'start_session', { sessionId: 'x', ...start })).rejects.toThrow('No session x');
    await expect(call(ada, 'start_session', { sessionId: 'w', ...start })).rejects.toThrow('Session limit reached');
    const done = await call(ada, 'command', { sessionId: 'x', expectedRevision: 0, requestId: 'h', actionId: 'wait_hour' });
    expect(done).toMatchObject({ receipt: { revisionAfter: 1 } });
    expect(await call(bo, 'observe', { sessionId: 'y' })).toMatchObject({ sessionId: 'y', revision: 0 });
  }, 60000);
  // The narrator's notes and a room put away (PlayDesk): a note is kept with the room, read back by a later
  // conversation; a closed room no longer lists, resumes or holds its tenant's place.
  it('keeps a narrator\'s notes and puts a room away to make way for another', async () => {
    await call(ada, 'note', { sessionId: 'z', text: 'The reeve owes them a favour.' });
    const again = PlayService.files(shelf.directory, 2);
    expect(await again.call({ operation: 'note', input: { sessionId: 'z' } }, ada))
      .toEqual({ sessionId: 'z', notes: [{ revision: 0, text: 'The reeve owes them a favour.' }] });
    await expect(call(bo, 'close_session', { sessionId: 'z', confirm: true })).rejects.toThrow('No session z');
    expect(await call(ada, 'close_session', { sessionId: 'z', confirm: true })).toEqual({ sessionId: 'z', closed: true });
    await expect(call(ada, 'observe', { sessionId: 'z' })).rejects.toThrow('No session z');
    expect(await call(ada, 'start_session', { sessionId: 'w', ...start })).toMatchObject({ session: { id: 'w' } });
  }, 60000);
});
