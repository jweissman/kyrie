import { afterAll, beforeAll, describe, expect, it, spyOn } from 'bun:test';
import { CreatureFacts } from '../src/campaign/creature-facts';
import { Projection } from '../src/campaign/projection';
import { PlayRecord } from '../src/cli/service/play-record';
import { RoomCountry } from '../src/cli/service/room-country';
import type { Creature } from '../src/creature';
import { Digest } from '../src/session/digest';
import { ShelvedRooms } from './support/shelved-rooms';

// A room taken up again by the build that wrote it has its facts as they were written (OR-12120): they were everyone's
// as that build projects them, and the room's file begins with the digest of the rest. Nothing else is believed: a
// room changed on the disk, or written by another build, whose rules or data may be others, has everyone's facts
// worked out again of their creatures, and is refused where they are not the same.
let town: ReturnType<typeof ShelvedRooms.town>;
// The room's own digest before the rest of it.
const seal = '"settled":"",'.length + 64;
beforeAll(() => { town = ShelvedRooms.town({ placed: true }); });
afterAll(() => town.clear());
// How many times a room's facts were checked while this was done.
const checked = async (work: () => Promise<unknown>): Promise<number> => {
  const saved = spyOn(CreatureFacts, 'saved');
  try { await work(); return saved.mock.calls.length; } finally { saved.mockRestore(); }
};
const played = async (): Promise<ShelvedRooms> => {
  const rooms = new ShelvedRooms();
  await rooms.room('a').open(town.manifest);
  await rooms.hour('a', 0);
  return rooms;
};
const resumed = (rooms: ShelvedRooms, how = {}) => rooms.again().call('resume_session', { sessionId: 'a', ...how });
describe('a room taken up again by the build that wrote it', () => {
  it('has its facts as they were written, and is the same life as one whose facts were checked', async () => {
    const rooms = await played(), { shelf } = rooms, text = shelf.text('a.json');
    // The same room, saying nothing of its facts.
    const other = new ShelvedRooms();
    for (const file of shelf.countries) { other.shelf.put(file, shelf.text(file)); }
    other.shelf.put('a.json', text.replace(/^\{"settled":"[0-9a-f]{64}",/, '{'));
    expect(other.shelf.text('a.json').length).toBeLessThan(text.length);
    expect([await checked(() => resumed(rooms)), await checked(() => resumed(other))]).toEqual([0, 1]);
    for (const at of [1, 2]) {
      expect(rooms.live('a')).toBe(other.live('a'));
      for (const r of [rooms, other]) {
        const { campaign } = r.session('a'), { definition, creatures } = campaign.tickState;
        expect(Projection.against(campaign.world, definition.actors, creatures).same).toBe(true);
        expect(campaign.projected.length).toBe(definition.actors.length);
        await r.hour('a', at);
      }
      expect(Digest.of(rooms.session('a').campaign)).toBe(Digest.of(other.session('a').campaign));
    }
  }, 30000);
  it('is checked, and refused, where it is not as it was written', async () => {
    const rooms = await played(), { shelf } = rooms;
    const kept = JSON.parse(shelf.text('a.json')) as { checkpoint: { save: { creatures: Creature[] } } };
    // More in a purse than the world says the company has: a game's own digest (Digest) reads no purse.
    kept.checkpoint.save.creatures.find(c => c.id.endsWith('party_1'))!.state.gold += 100;
    shelf.put('a.json', `${JSON.stringify(kept)}\n`);
    await expect(resumed(rooms)).rejects.toThrow('Inconsistent saved creature facts');
  }, 30000);
  it('is checked where another build wrote it, whatever that one said of it', async () => {
    const build = spyOn(PlayRecord, 'build').mockReturnValue('another');
    const rooms = await played().finally(() => build.mockRestore());
    expect(rooms.shelf.text('a.json')).toStartWith('{"settled":"');
    await expect(resumed(rooms)).rejects.toThrow('Incompatible build');
    expect(await checked(() => resumed(rooms, { acrossBuilds: true }))).toBe(1);
    // Written again by this one, it is this one's.
    expect(await checked(() => resumed(rooms))).toBe(0);
  }, 30000);
  it('has each of its files\' digest worked out once', async () => {
    const rooms = await played(), named = spyOn(RoomCountry, 'named');
    try {
      await resumed(rooms);
      expect(named.mock.calls.map(([text]) => text.length).sort((a, b) => a - b)).toEqual(
        rooms.shelf.files.map(f => rooms.shelf.text(f).length - (f === 'a.json' ? seal : 0)).sort((a, b) => a - b));
    } finally { named.mockRestore(); }
  }, 30000);
});
