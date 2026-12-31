import { describe, expect, it } from 'bun:test';
import { PlayMaps, type Drawn } from '../src/cli/service/play-maps';
import { FloorWalk } from './support/floor-walk';
import { WrittenFloors } from './support/written-floors';

// A floor somebody wrote, walked as far as its fifth room, handed over as a page (OR-14004).
describe('a map handed over', () => {
  const module = WrittenFloors.modules().find(([name]) => name === 'adventures/patient-star')![1];
  const names = new Map(module.entities.map(e => [e.id, e.name]));
  const rooms = new Set(module.entities.filter(e => e.space?.kind === 'room' && e.space.shelter === 'underground'
    && WrittenFloors.of(module, e.id)?.id === 'granaries').map(e => e.id));
  const walk = new FloorWalk(module);
  let here: string | undefined = [...rooms][0], sheet = walk.sheet(here!);
  while (walk.been.size < 5 && (here = walk.next(rooms)) !== undefined) { sheet = walk.sheet(here); }
  sheet = { ...sheet, names: Object.fromEntries(Object.keys(sheet.names).map(id =>
    [id, names.get(sheet.off[id] ?? id) ?? id])) };
  const drawn = { sheet, screen: { path: [{ id: 'granaries', name: 'the Granaries' }],
    place: { id: sheet.here, name: names.get(sheet.here)! } } } as unknown as Drawn;

  it('has the places come to and nothing of the rest, and stands alone', async () => {
    const places = PlayMaps.places(drawn), on = new Set(places.map(p => p.id));
    const known = new Set(Object.values(sheet.names));
    expect(on.size).toBeGreaterThan(3);
    const html = await PlayMaps.html(drawn, [{ placeId: places[1]!.id, text: 'The wall sounds <hollow>.' }]);
    for (const id of rooms) { if (!known.has(names.get(id)!)) { expect(html).not.toContain(names.get(id)!); } }
    expect([...rooms].filter(id => !known.has(names.get(id)!)).length).toBeGreaterThan(0);
    expect(html).toContain('The wall sounds &lt;hollow&gt;.');
    expect(html).toMatch(/<image href="data:image\/webp;base64,UklGR/);
    expect(html).not.toMatch(/(?:src|href)="?http|<script/);
  });
  it('is seen whole on a phone, with ground about what little is known', async () => {
    const near = new FloorWalk(module).sheet([...rooms][0]!), room = near.plan.rooms.find(r => r.id === near.here)!;
    const html = await PlayMaps.html({ ...drawn, sheet: near }, []);
    const [, , across, down] = /class="floor"[^>]* viewBox="([^"]+)"/.exec(html)![1]!.split(' ').map(Number);
    // A square is twenty of its measures: the room stood in is less than half of what is seen, either way.
    expect([across! > 2 * 20 * room.at[2], down! > 20 * room.at[3] + 160]).toEqual([true, true]);
    // As wide as the page and no wider, so that nothing is off the side of a phone; and it has names of its own there.
    expect(html).toContain('svg.floor{min-width:0;');
    expect(html).toMatch(/<text class="phone here"/);
  });
  it('refuses a note of a place not on it, and says which places are', async () => {
    const [first] = PlayMaps.places(drawn), unseen = [...rooms].find(id => !walk.been.has(id))!;
    const refused = await PlayMaps.html(drawn, [{ placeId: unseen, text: 'a trap' }]).catch((e: unknown) => String(e));
    expect(refused).toContain(`No place ${unseen} on this map`);
    expect(refused).toContain(`${first!.id} (${first!.name})`);
  });
});
