import { describe, expect, it } from 'bun:test';
import { DrawnWorld } from '../src/composition/drawn-world';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { ScreenModel } from '../src/ui/screen-model';
import { MapView } from '../web/reader/map-view';
import { PlayerView } from '../src/presentation/player-view';
import { GeneratedWorld } from './support/generated';
import { Played } from './support/played';

// Inside a site in wild country the company is on the map at the site's hex, and the site is where it is. Underground
// in Lapisrecs's long gallery the map had put the company nowhere and offered "Journey to Lapisrecs, 22 minutes", which
// a cold player took to mean the way out (round 8, N).
describe('the map from inside a site', () => {
  it('puts the company at the site\'s hex, and sets out for nowhere it already is', async () => {
    const s = await DrawnWorld.start('kahitude', { origin: 'order', party: [{ name: 'R', raceId: 'human', classId: 'warrior' }] },
      NodeBundleSource.shared);
    // The brothers' letter read: the priestess tells the way to the barrow.
    await Played.leg(s,
      PlayerView.choices(s.campaign).find(c => /^Give .* the brothers' letter$/.test(c.choice.name))!.choice.id);
    GeneratedWorld.put(s, 'w9');
    const outside = ScreenModel.build(s.campaign).region!.land!.here;
    expect(outside).toBeDefined();
    GeneratedWorld.put(s, 'w9_halls_gallery');
    await Played.leg(s, 'wait');
    const screen = ScreenModel.build(s.campaign);
    expect(screen.region!.land!.here).toBe(outside);
    const site = MapView.way(screen, 'region__w9_site'), hex = MapView.way(screen, `hex:${outside}`);
    expect(site.here).toBe(true);
    expect(site.go).toBeUndefined();
    expect(hex.here).toBe(true);
    // Its own hex is left for, if at all: the way out, not a journey to where the company is.
    expect(hex.go === undefined || /^Leave /.test(hex.go.label)).toBe(true);
  }, 120000);
  // A site in wild country is at the hex of the door outside it, not at the wild's own cell: underground in Neblalac
  // the map had put the company by Mossminster and offered a journey of a minute to Neblalac (round 11, T).
  it('puts the company at the door of a site in wild country, not at the middle of the wild', async () => {
    const s = await DrawnWorld.start('a1', { origin: 'order', party: [{ name: 'B', raceId: 'dwarf', classId: 'cleric' }] },
      NodeBundleSource.shared);
    GeneratedWorld.put(s, 'w2_hall');
    const land = ScreenModel.build(s.campaign).region!.land!;
    const door = land.marks.find(m => m.id === 'region__w2');
    expect(door).toBeDefined();
    expect(land.here).toBe(door!.cell);
  }, 120000);
});
