import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { ShelvedRooms } from './support/shelved-rooms';
import type { TownRoom } from './support/town-room';

// What is installed in a room of the play service once it is opened is kept once, beside the country, for that room
// alone (RoomInstalls, OR-12121): no command after it writes it again. The town of two roads, with two stories of the
// library's that come to its green, each once a road is tolled (Stage … when …, AwaitedStagings).
const story = (of: string, r: string) => `Stage at_${r} "what the ${r} toll brings" of ${of} at oak_green
  when tolls(${r}_keeper, ${r}) { keeper bound to oak_innkeeper. near bound to ${r}_keeper. }`;
const out = (r: string) => ['To the green', `To the ${r} road`], bar = (r: string) => `Have the ${r} bar put down`;
const asks = 'The girl on the wall: the heifer', told = 'A red heifer stands inside, bawling over the wall.';
let town: ReturnType<typeof ShelvedRooms.town>;
async function two(...steps: string[]): Promise<{ rooms: ShelvedRooms; a: TownRoom; b: TownRoom }> {
  const rooms = new ShelvedRooms(), [a, b] = [rooms.room('a'), rooms.room('b')];
  for (const room of [a, b]) { await room.open(town.manifest); await room.play(...steps); }
  return { rooms, a, b };
}
describe('what is installed in a room of the play service after it is opened', () => {
  beforeAll(() => { town = ShelvedRooms.town({ also: `${story('pound-heifer', 'west')} ${story('peat-man', 'east')}` }); });
  afterAll(() => town.clear());
  it('is written once, for that room alone, and each room goes on from the files as if never put down', async () => {
    const { rooms, a } = await two(...out('west')), { shelf } = rooms, other = shelf.written('b.json');
    expect(shelf.installed).toEqual([]);
    await a.play(bar('west'));
    const [grown] = shelf.installed as [string], once = shelf.written(grown);
    expect(grown).toMatch(/^installed\/a\.[0-9a-f]{64}\.json$/);
    expect([grown, 'a.json', 'b.json'].map(f => shelf.text(f).includes(told))).toEqual([true, false, false]);
    // The commands after it, a walk, a talk and an hour: none writes a word of a module.
    await a.play('To the green', asks, 'Wait an hour');
    expect([shelf.own('a.json'), shelf.installed, shelf.written(grown)]).toEqual([[], [grown], once]);
    // Taken up from the files, each is to the letter the life never put down, and is offered all that it was.
    const read = async () => [await rooms.offers('a'), await rooms.offers('b'), rooms.live('a'), rooms.live('b')];
    const was = await read();
    rooms.again();
    expect(await read()).toEqual(was);
    await rooms.hour('a', 6);
    expect([shelf.own('a.json'), shelf.installed, shelf.written(grown)]).toEqual([[], [grown], once]);
    expect(shelf.written('b.json')).toBe(other);
  }, 30000);
  it('and stopped before the room names it, leaves the room as it last stood, a purchase there made once', async () => {
    const { rooms } = await two(), { shelf } = rooms, { actions } = await rooms.offers('a');
    const buy = { sessionId: 'a', expectedRevision: 0, requestId: 'one ration',
      actionId: actions.find(a => a.label === 'Buy one ration from Finnan · 2 coin')!.id };
    const first = await rooms.call('command', buy);
    await rooms.room('a').play(...out('west'));
    const life = shelf.text('a.json'), { inn } = await rooms.room('a').kept();
    for (const at of [/installed/, /\/a\.json$/]) {
      await expect(rooms.stopped(at, () => rooms.room('a').play(bar('west')))).rejects.toThrow('stopped');
      expect(shelf.text('a.json')).toBe(life);
      rooms.again();
      expect(await rooms.revision('a')).toBe(3);
      expect(await rooms.call('command', buy)).toEqual(first);
      expect((await rooms.room('a').kept()).inn).toEqual(inn);
    }
    // Written already, and found as it should be: it is taken up as it is, and what the stops left goes.
    const [grown] = shelf.installed.filter(f => f.endsWith('.json')) as [string], once = shelf.written(grown);
    await rooms.room('a').play(bar('west'), 'To the green', asks);
    expect([shelf.installed, shelf.written(grown)]).toEqual([[grown], once]);
  }, 30000);
  it('goes once its room names another, and no other room\'s with it, whatever a stop left', async () => {
    const { rooms, a, b } = await two(...out('west'), bar('west'), 'To the green', 'To the east road'), { shelf } = rooms;
    const [a1, b1] = shelf.installed as [string, string];
    expect([a1, b1].map(f => f.slice(0, 11))).toEqual(['installed/a', 'installed/b']);
    // The one is stopped with its next one written and no room naming it; the other moves on to its own.
    await expect(rooms.stopped(/\/b\.json$/, () => b.play(bar('east')))).rejects.toThrow('stopped');
    await a.play(bar('east'));
    expect([a1, b1].map(f => shelf.installed.includes(f))).toEqual([false, true]);
    expect(shelf.installed).toHaveLength(3);
    rooms.again();
    await rooms.room('b').play(bar('east'));
    expect(shelf.installed.map(f => f.slice(0, 11))).toEqual(['installed/a', 'installed/b']);
    expect(shelf.installed).not.toContain(b1);
    rooms.again();
    expect(await Promise.all(['a', 'b'].map(id => rooms.revision(id)))).toEqual([6, 6]);
  }, 30000);
  it('is what the room needs to be opened, and is not made again in its place', async () => {
    const { rooms } = await two(...out('west'), bar('west')), { shelf } = rooms, [grown] = shelf.installed as [string];
    const text = shelf.text(grown), refused = async (why: string) => {
      await expect(rooms.again().offers('a')).rejects.toThrow(
        `This room cannot be opened: what was installed in it (${grown}) ${why}. Nothing of it was read.`);
    };
    shelf.remove(grown);
    await refused('is missing, and nothing else will do');
    shelf.put(grown, text.replace('A red heifer', 'A roan heifer'));
    await refused('is not as it was written');
    shelf.put(grown, text);
    expect(await rooms.again().revision('a')).toBe(3);
  }, 30000);
  // As every room was kept from the morning of 26 December until its evening: what was installed is in the room's file.
  it('in a room\'s own file, as an earlier build kept it, is read, and has its own at the next command', async () => {
    const { rooms } = await two(...out('west'), bar('west')), { shelf } = rooms;
    const { country, ...room } = (await shelf.repository.read('a'))!, was = [await rooms.offers('a'), rooms.live('a')];
    shelf.remove(shelf.installed[0]!);
    shelf.put('a.json', JSON.stringify({ ...room, version: 2, country: country!.country.digest,
      checkpoint: { ...room.checkpoint, save: country!.country.apart(room.checkpoint.save) } }));
    expect(JSON.stringify(shelf.own('a.json'))).toContain(told);
    rooms.again();
    expect([await rooms.offers('a'), rooms.live('a')]).toEqual(was);
    await rooms.room('a').play('To the green');
    expect([shelf.own('a.json'), shelf.installed.length]).toEqual([[], 2]);
  }, 30000);
});
