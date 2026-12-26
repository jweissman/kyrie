import { afterAll, beforeAll, describe, expect, it, spyOn } from 'bun:test';
import { HeadsBuild } from '../scripts/heads-build';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { PlayService } from '../src/cli/service/play-service';
import { Costs } from '../src/costs';
import { Digest } from '../src/session/digest';
import { PlaySession } from '../src/session/play-session';
import { Composition } from '../src/world/compose/composition';
import { WorldDrawings } from '../src/world/world-drawings';
import { RoomShelf } from './support/room-shelf';

// A generated country is drawn, and its stories placed, for the first room of the service opened in it, and taken up by
// the next (DR-467, CountryCache): which is the very room the first was as it opened, made whole. On the disk it is one
// file however many lives are led in it, another character's with them (RoomCountries, OR-7740). In a tree whose
// adventures' heads are not made yet (HeadsFile) the first start names other files for them than every start after it,
// and the country is made once more for the second: so they are made first, as a build makes them.
class CountryRooms {
  readonly shelf = new RoomShelf();
  readonly service = PlayService.files(this.shelf.directory);
  private call(operation: string, input: Record<string, unknown>) {
    return this.service.call({ operation, input }, { role: 'dm' });
  }
  async open(sessionId: string, character = { name: 'Wren', calling: 'warrior' }): Promise<void> {
    await this.call('start_session', { sessionId, world: 's0', character });
  }
  async hour(sessionId: string): Promise<void> {
    await this.call('command', { sessionId, expectedRevision: 0, requestId: 'hour', actionId: 'wait_hour' });
  }
  // What an opening was made of, as the instrument that times it reads it (scripts/performance/openings, OR-11899).
  static async stages(work: () => Promise<unknown>): Promise<string[]> {
    const mark = Costs.mark();
    await work();
    return Object.keys(Costs.since(mark));
  }
  async kept(id: string) { return (await this.shelf.repository.read(id))!.checkpoint; }
}
describe('two rooms opened in one generated country', () => {
  const rooms = new CountryRooms(), { shelf } = rooms;
  beforeAll(() => HeadsBuild.main(), 120000);
  afterAll(() => shelf.clear());
  it('have it drawn and its stories placed once, and are two lives', async () => {
    WorldDrawings.forget(NodeBundleSource.shared);
    const placed = spyOn(Composition, 'expand');
    try {
      const fresh = await CountryRooms.stages(() => rooms.open('a'));
      expect(fresh).toEqual(expect.arrayContaining(['drawing', 'written', 'kits', 'read', 'made', 'install', 'legal',
        'frame', 'module digest', 'saved', 'room kept']));
      expect(placed).toHaveBeenCalledTimes(1);
      const [country] = shelf.countries as [string], once = shelf.written(country);
      const second = await CountryRooms.stages(() => rooms.open('b'));
      expect(second).toEqual(expect.arrayContaining(['country', 'install', 'legal', 'frame', 'room kept']));
      expect(second.filter(s => ['drawing', 'kits', 'made', 'parse'].includes(s))).toEqual([]);
      await rooms.open('c', { name: 'Fen', calling: 'ranger' });
      expect(placed).toHaveBeenCalledTimes(1);
      // Each has the company that came into it, and what came with it, as its own, written once (OR-12121).
      expect([shelf.files, shelf.written(country)]).toEqual([['a.json', 'b.json', 'c.json', country, ...shelf.installed],
        once]);
      expect(shelf.installed.map(f => f.slice(0, 12))).toEqual(['installed/a.', 'installed/b.', 'installed/c.']);
      for (const f of ['a.json', 'c.json']) { expect(shelf.text(f).length * 15).toBeLessThan(shelf.text(country).length); }
    } finally { placed.mockRestore(); }
    const [a, b] = [await rooms.kept('a'), await rooms.kept('b')];
    expect(JSON.stringify(b) === JSON.stringify(a)).toBe(true);
    await rooms.hour('b');
    expect(JSON.stringify(await rooms.kept('a')) === JSON.stringify(a)).toBe(true);
    const digest = Digest.of(PlaySession.resume(await rooms.kept('b')).campaign);
    expect(digest).not.toBe(Digest.of(PlaySession.resume(a).campaign));
  }, 120000);
  it('are taken up by the process begun again with nothing of their country made', async () => {
    const again = await CountryRooms.stages(() => PlayService.files(shelf.directory).call({ operation: 'resume_session',
      input: { sessionId: 'a' } }, { role: 'dm' }));
    expect(again).toEqual(expect.arrayContaining(['room read', 'restored', 'legal', 'frame']));
    expect(again.filter(s => ['drawing', 'written', 'kits', 'made', 'install', 'country'].includes(s))).toEqual([]);
  }, 120000);
});
// A narrator shapes the country before it is drawn (CountryDesigns): previewed, then begun as previewed, its design
// kept in the transcript so a room resumed draws the country beyond from the same; an authored campaign takes none.
// The adventures chosen for it are placed ahead of those drawn (OR-12019): here two towns the draw had not chosen.
describe('a country designed for a room', () => {
  const country = { terrain: 'marsh', people: 'dwarf', faith: 'death', adventures: ['disputation', 'quarrel'] };
  it('is drawn as said, begun as previewed and kept', async () => {
    const rooms = new CountryRooms(), call = (operation: string, input: Record<string, unknown>) =>
      rooms.service.call({ operation, input }, { role: 'dm' }) as Promise<Record<string, unknown>>;
    const preview = await call('draw_country', { seed: 's0', country });
    expect(preview).toMatchObject({ terrain: 'marsh', people: 'dwarf', faith: 'death' });
    expect(preview.adventures).toEqual(expect.arrayContaining(country.adventures));
    const [origin] = preview.origins as { id: string; choice: string }[];
    expect(origin!.choice).not.toContain('{');
    const begun = await call('start_session', { sessionId: 'd', world: 's0', country, origin: origin!.id,
      opening: 'none', character: { name: 'Wren', calling: 'warrior' } });
    const told = JSON.stringify(begun), towns = preview.towns as string[];
    expect(told).toContain(String(preview.deity));
    expect(towns.some(t => told.includes(t))).toBe(true);
    expect(begun).toMatchObject({ manifest: { origin: origin!.id } });
    const kept = await rooms.kept('d'), world = PlaySession.resume(kept).campaign.world;
    expect(kept.transcript.drawn?.country).toEqual(country);
    expect(world.one('terrain', 'region__region')).toEndWith('marsh');
    await expect(call('draw_country', { seed: 's0', country: { people: 'gnome' } })).rejects.toThrow(/people/);
    await expect(call('start_session', { sessionId: 'g', world: 's0', character: { name: 'Wren', calling: 'warrior' },
      country: { terrain: 'marsh', adventures: ['brood-hollow'] } })).rejects.toThrow('brood-hollow wants terrain');
    await expect(call('start_session', { sessionId: 'f', world: 's0', opening: 'cellar',
      character: { name: 'Wren', calling: 'warrior' } })).rejects.toThrow(/opening/);
    await expect(call('start_session', { sessionId: 'e', campaign: 'the-long-man',
      country })).rejects.toThrow(/generated options/);
  }, 120000);
});
