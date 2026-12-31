import { describe, expect, it } from 'bun:test';
import { DrawnWorld } from '../src/composition/drawn-world';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { ScreenModel } from '../src/ui/screen-model';
import { ChoiceList } from '../src/presentation/choice-list';
import { PlaySession } from '../src/session/play-session';
import { WorldAssembler } from '../src/world/world-assembler';
import { ModuleWriter } from 'kyr-lang';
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

// The product-design review's PD-04: from outside Lunalac the way in was "Lunalac", the place's own name, and named
// the site before it was known; a door's act said "toward Out to Lunalac". The way in is said by its own name, and an
// act on a way says the place the way goes to.
describe('the way into a site from its outside', () => {
  it('is said by its own name, not the site\'s, and an act on it says where it goes', async () => {
    const w = await WorldAssembler.assemble('kite', NodeBundleSource.shared,
      { origin: 'kin', party: [{ name: 'Nan', raceId: 'human', classId: 'mage' }] });
    const c = (await PlaySession.start(w.path, 'kite', w.source)).campaign;
    const k = c as unknown as { world: { apply(c: unknown[]): unknown }; commit(w: unknown): void };
    k.commit(k.world.apply([{ kind: 'assert', call: ModuleWriter.call('at', 'party', 'region__w3') }]));
    const screen = ScreenModel.build(c), inward = screen.exits.find(e => e.transition === 'enter')!;
    expect(inward.scope).toBeUndefined();
    expect(ChoiceList.wayLabel(inward)).not.toMatch(/Paliduslac/);
  }, 120000);
});
