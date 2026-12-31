import { afterAll, beforeAll, describe, expect, it, spyOn } from 'bun:test';
import { HeadsBuild } from '../scripts/heads-build';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { PlayService } from '../src/cli/service/play-service';
import { Costs } from '../src/costs';
import { Digest } from '../src/session/digest';
import { PlaySession } from '../src/session/play-session';
import { Composition } from '../src/world/compose/composition';
import { WorldDrawings } from '../src/world/world-drawings';
import { GeneratedWorld } from './support/generated';
import { ShelvedRooms } from './support/shelved-rooms';

// A generated country is drawn, and its stories placed, for the first room of the service opened in it, and taken up by
// the next (DR-467, CountryCache): which is the very room the first was as it opened, made whole. On the disk it is one
// file however many lives are led in it, another character's with them (RoomCountries, OR-7740). In a tree whose
// adventures' heads are not made yet (HeadsFile) the first start names other files for them than every start after it,
// and the country is made once more for the second: so they are made first, as a build makes them.
class CountryRooms extends ShelvedRooms {
  async open(sessionId: string, character: { name: string; calling: string; specialization?: string } =
    { name: 'Wren', calling: 'warrior' }): Promise<void> {
    await this.call('start_session', { sessionId, world: 's0', character });
  }
  // The file of what one room has had installed, and all that a life is known by: its rows, itself, its modules.
  installs(id: string): string { return this.shelf.installed.find(f => f.startsWith(`installed/${id}.`))!; }
  async life(id: string): Promise<[unknown, string, string[]]> {
    return [await this.offers(id), this.live(id), this.session(id).campaign.installed];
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
      await rooms.open('c', { name: 'Fen', calling: 'cleric', specialization: 'darkness' });
      const c = await shelf.repository.read('c');
      expect(c?.manifest.company?.[0]).toMatchObject({ calling: 'cleric', specialization: 'shadowmancer' });
      expect(c?.checkpoint.transcript.drawn?.party?.[0]?.traits).toContain('shadowmancer');
      const restored = PlaySession.resume(c!.checkpoint).campaign;
      expect(restored.creatureStore.get(restored.partyIds[0]!).traits).toContain('shadowmancer');
      expect(placed).toHaveBeenCalledTimes(1);
      // Each has the company that came into it, and what came with it, as its own, written once (OR-12121).
      expect([shelf.files, shelf.written(country)]).toEqual([['a.json', 'b.json', 'c.json', country, ...shelf.installed],
        once]);
      expect(shelf.installed.map(f => f.slice(0, 12))).toEqual(['installed/a.', 'installed/b.', 'installed/c.']);
      for (const f of ['a.json', 'c.json']) { expect(shelf.text(f).length * 15).toBeLessThan(shelf.text(country).length); }
    } finally { placed.mockRestore(); }
    const [a, b] = [await rooms.kept('a'), await rooms.kept('b')];
    expect(JSON.stringify(b) === JSON.stringify(a)).toBe(true);
    await rooms.hour('b', 0);
    expect(JSON.stringify(await rooms.kept('a')) === JSON.stringify(a)).toBe(true);
    const digest = Digest.of(PlaySession.resume(await rooms.kept('b')).campaign);
    expect(digest).not.toBe(Digest.of(PlaySession.resume(a).campaign));
    // Of a country whose people are all of one kind no people is asked (DR-487).
    const choices = [{ step: 'to', value: 'calling' }, { step: 'calling', value: 'cleric' },
      { step: 'specialty', value: 'shadowmancer' }, { step: 'to', value: 'name' }, { step: 'name', value: 'Fen' }];
    const preview = await rooms.service.call({ operation: 'creation_flow', input: { seed: 's0', choices } },
      { role: 'dm' }) as { details: { weapons: { id: string }[]; weapon: string;
        qualities: Record<string, number> }; start: Record<string, unknown> };
    const weapon = preview.details.weapons.find(w => w.id !== preview.details.weapon)!;
    choices.push({ step: 'weapon', value: weapon.id }, { step: 'place', value: 'strength:wisdom' });
    const revised = await rooms.service.call({ operation: 'creation_flow', input: { seed: 's0', choices } },
      { role: 'dm' }) as { details: typeof preview.details; start: Record<string, unknown> };
    expect(revised.details.weapon).toBe(weapon.id);
    expect(revised.details.qualities.strength).toBe(preview.details.qualities.wisdom);
    expect(revised.details.qualities.wisdom).toBe(preview.details.qualities.strength);
    const started = await rooms.service.call({ operation: 'start_session', input: { ...revised.start, sessionId: 'made' } },
      { role: 'dm' });
    expect(started).toMatchObject({ manifest: { company: [{ name: 'Fen', calling: 'cleric', specialization: 'shadowmancer' }] } });
    const made = await rooms.kept('made');
    expect(made.transcript.drawn?.party?.[0]).toMatchObject({ name: 'Fen', classId: 'cleric', traits: ['shadowmancer'] });
    expect(made.transcript.drawn?.party?.[0]).toMatchObject({ weapon: weapon.id, rolled: revised.details.qualities });
    const restored = PlaySession.resume(made).campaign;
    expect(restored.creatureStore.get(restored.partyIds[0]!).traits).toContain('shadowmancer');
  }, 120000);
  it('are taken up by the process begun again with nothing of their country made', async () => {
    const again = await CountryRooms.stages(() => PlayService.files(shelf.directory).call({ operation: 'resume_session',
      input: { sessionId: 'a' } }, { role: 'dm' }));
    expect(again).toEqual(expect.arrayContaining(['room read', 'restored', 'legal', 'frame']));
    expect(again.filter(s => ['drawing', 'written', 'kits', 'made', 'install', 'country'].includes(s))).toEqual([]);
  }, 120000);
  // The country past the march is drawn for whoever comes to it, and is that room's own (OR-12121).
  it('are each in its own country once one has crossed into the next, and no command writes either again', async () => {
    const [home] = shelf.countries as [string], stayed = await rooms.life('a'), before = rooms.installs('b');
    const others = () => [home, 'a.json', rooms.installs('a')].map(f => shelf.written(f)), were = others();
    GeneratedWorld.put(rooms.session('b'), 'edge_north');
    await rooms.hour('b', 1);
    const next = rooms.installs('b'), once = shelf.written(next);
    expect(next).not.toBe(before);
    await rooms.hour('b', 2);
    expect([rooms.installs('b'), shelf.written(next), shelf.own('b.json'), others()]).toEqual([next, once, [], were]);
    const crossed = await rooms.life('b');
    expect(crossed[2].slice(stayed[2].length)).toEqual(expect.arrayContaining(['x0ym1', 'linkregionx0ym1']));
    // Begun again from the files, each is as it was, never put down.
    rooms.again();
    expect([await rooms.life('a'), await rooms.life('b')]).toEqual([stayed, crossed]);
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
    const planned = await call('plan_story', { seed: 's0', country }), preview = planned.country as Record<string, unknown>;
    expect(planned.start).toEqual({ world: 's0', country });
    expect(preview).toMatchObject({ terrain: 'marsh', people: 'dwarf', faith: 'death' });
    expect((preview.adventures as { id: string }[]).map(a => a.id)).toEqual(expect.arrayContaining(country.adventures));
    const [origin] = planned.origins as { id: string; choice: string }[];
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
    await expect(call('start_session', { sessionId: 'h', world: 's0', character: { name: 'Wren', calling: 'warrior' },
      country: { people: 'gnome' } })).rejects.toThrow(/people/);
    await expect(call('start_session', { sessionId: 'g', world: 's0', character: { name: 'Wren', calling: 'warrior' },
      country: { terrain: 'marsh', adventures: ['brood-hollow'] } })).rejects.toThrow('brood-hollow wants terrain');
    await expect(call('start_session', { sessionId: 'f', world: 's0', opening: 'cellar',
      character: { name: 'Wren', calling: 'warrior' } })).rejects.toThrow(/opening/);
    await expect(call('start_session', { sessionId: 'e', world: 's0', country })).rejects.toThrow('Say who is played');
  }, 120000);
});
