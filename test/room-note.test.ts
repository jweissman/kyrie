import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Scenarios } from '../web/scenarios';
import { ShelvedRooms } from './support/shelved-rooms';

// A narrator's note (PlayDesk) is written with the room as it last stood whole. A fight met on the way has moved the
// hour of the live game already, and is written once it is over; a note taken in the middle of one had written that
// hour beside the world before it, and the room was refused when it was next opened (OR-12122).
const directory = mkdtempSync(join(tmpdir(), 'kyrie-room-note-')), manifest = join(directory, 'arch.campaign.json');
const arch = `Module arch "The arch" {
  Place hall "the hall" is room underground.
  Place chamber "the side chamber" is room underground.
  Passage arch_way "the arch" is passage between hall and chamber taking 30 minutes.
  Person spiders "the spiders" at chamber { Role "spiders". Species spider. Numbers 2. Level 1. Temperament ambush.
    Lair chamber. }
  Company party "You" of 1 at hall. Goal false. }`;
beforeAll(() => {
  writeFileSync(join(directory, 'arch.kyr'), arch);
  writeFileSync(join(directory, 'module.json'), JSON.stringify({ version: 1, rules: ['core', 'inhabitants', 'conflict'],
    globals: ['party'], source: 'arch.kyr', exports: { party: 'party' } }));
  writeFileSync(manifest, JSON.stringify({ version: 1, name: 'The arch', canon: false,
    party: [{ name: 'Ama', raceId: 'human', classId: 'warrior' }], modules: [{ id: 'arch', bundle: 'module.json' }] }));
  Scenarios.list.push({ manifest, title: 'The arch', seed: 'arch', note: '', detail: '' });
});
afterAll(() => {
  Scenarios.list.splice(Scenarios.list.findIndex(s => s.manifest === manifest), 1);
  rmSync(directory, { recursive: true, force: true });
});
describe('a narrator\'s note', () => {
  it('taken in a fight met on the way leaves the room as it last stood whole', async () => {
    const rooms = new ShelvedRooms(), { shelf } = rooms;
    await rooms.room('a').open(manifest);
    await rooms.hour('a', 0);
    const { checkpoint } = JSON.parse(shelf.text('a.json')) as { checkpoint: unknown };
    const { actions } = await rooms.offers('a'), { id } = actions.find(a => /arch/.test(a.id + a.label))!;
    expect(await rooms.call('command', { sessionId: 'a', expectedRevision: 1, requestId: 'in', actionId: id }))
      .toMatchObject({ pending: true });
    const notes = [{ revision: 2, text: 'They went in singing.' }];
    expect(await rooms.call('note', { sessionId: 'a', text: notes[0]!.text })).toMatchObject({ notes });
    expect(JSON.parse(shelf.text('a.json'))).toMatchObject({ checkpoint, notes });
    // Begun again, it is the room before the fight, and the note is there; the fight that was on is met again.
    rooms.again();
    expect(await rooms.revision('a')).toBe(1);
    expect(await rooms.call('note', { sessionId: 'a' })).toMatchObject({ notes });
  }, 30000);
});
