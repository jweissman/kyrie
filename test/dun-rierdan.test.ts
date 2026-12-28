import { describe, expect, it } from 'bun:test';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { Earned, ModuleWriter } from 'kyr-lang';
import { Journey } from '../src/session/journey';
import { PlaySession } from '../src/session/play-session';
import { Pursuit } from '../src/session/pursuit';
import { Countries } from '../src/world/countries';
import { Foundings } from '../src/world/founding';
import { Frontier } from '../src/world/frontier';
import { RegionWriter } from '../src/world/region-writer';
import { Seats } from '../src/world/seats';
import { WorldAssembler } from '../src/world/world-assembler';
import { WorldGrid } from '../src/world/world-grid';
import { WorldShape } from '../src/world/world-shape';
import { GeneratedWorld } from './support/generated';
import { CanonVocabulary } from '../src/canon/canon-vocabulary';

// Dun Rìerdan, the City of Seven Towers (the canon's dun_ri), is in every world, where the shape's seat for it says
// (data/imbar/shape.json): the chief town of the nearest country north of the first, in its column, that no great sea
// holds, which is the first country's northern neighbour (north is -y on the grid). The country is drawn by its own
// seed as any is, but its chief town is the city, named for it, and the canon's identity is seated there; what points
// there (the Dun Rìerdan waystone) points to that place, and from wherever the company is says which way it lies.
class City {
  static readonly seeds = ['a1', 'b2', 'd4', 'g7', 'kite', 'wren'];
  static readonly name = 'Dun Rìerdan';
  static async world(seed: string) {
    const w = await WorldAssembler.assemble(seed, NodeBundleSource.shared);
    const s = await PlaySession.start(w.path, seed, w.source);
    return { s, terrain: w.report.region.terrain, frontier: new Frontier(seed, NodeBundleSource.shared) };
  }
}
describe('Dun Rìerdan, the City of Seven Towers', () => {
  it('is the chief town of the first country\'s northern neighbour in every world, seated as the canon\'s', () => {
    expect(WorldShape.seat('dun_ri')).toEqual([0, -1]);
    expect(WorldShape.seated(0, -1)?.identity).toBe('dun_ri');
    expect(WorldShape.at(0, -1)).toBeUndefined();
    for (const seed of City.seeds) {
      const region = WorldAssembler.region(seed, [0, -1]), city = region.settlements[0]!;
      expect([seed, city.name, city.size, city.seat]).toEqual([seed, City.name, 'town', 'dun_ri']);
      expect([seed, city.gloss]).toEqual([seed, undefined]);
      // A city of markets or of a harbour, not a fort holding a pass; and no other place there is called so.
      expect([seed, ['market', 'harbour'].includes(Foundings.kinds(region)[0]!)]).toEqual([seed, true]);
      expect([...region.settlements.slice(1), ...region.sites].filter(p => p.name === City.name)).toEqual([]);
      // The country itself is its seed's: it is named as drawn, not for the city.
      expect(region.name).not.toBe(City.name);
      expect(RegionWriter.source(region, null, {}, CanonVocabulary.context()))
        .toContain('  Initially Assert seatOf(dun_ri, s1).');
      expect((RegionWriter.manifest(region) as { canon: string[] }).canon).toContain('dun_ri');
      // No authored country is laid in its cell; no other country's chief town is the city.
      expect(Countries.plan(seed, WorldAssembler.region(seed, [0, 0]).terrain).has('x0ym1')).toBe(false);
      expect(WorldAssembler.region(seed, [0, 0]).settlements.some(s => s.seat || s.name === City.name)).toBe(false);
      expect(WorldGrid.beyond(seed, [0, 0])!.north).not.toHaveProperty('sea');
    }
  }, 120000);
  it('is where the waystone points, from the first country, on the road north, and in the city', async () => {
    for (const seed of ['a1', 'wren']) {
      const { s } = await City.world(seed), frontier = new Frontier(seed, NodeBundleSource.shared);
      const world = () => s.campaign.world;
      // Before anyone has gone north, the waystone points the way the shape says, to no place yet.
      expect(Seats.pointed(world(), 'dun_rierdan_waystone')).toEqual({ identity: 'dun_ri', name: City.name, cell: [0, -1] });
      expect([seed, Seats.line(world(), 'dun_rierdan_waystone')]).toEqual([seed, `It points north, toward ${City.name}.`]);
      expect(Seats.line(world(), 'torch')).toBeUndefined();
      GeneratedWorld.put(s, 'edge_north');
      await frontier.expand(s.campaign);
      expect(s.campaign.installed).toContain('x0ym1');
      // The country north is drawn: the city is its chief town, and the canon's Dun Rì is seated in it.
      expect(world().test(ModuleWriter.call('seatOf', 'dun_ri', 'x0ym1__s1'))).toBe(true);
      expect(world().related('seatOf', 'dun_ri').map(r => r.args[1])).toEqual(['x0ym1__s1']);
      expect(s.campaign.module.entities.find(e => e.id === 'x0ym1__s1')?.name).toBe(City.name);
      expect(Seats.pointed(world(), 'dun_rierdan_waystone'))
        .toEqual({ identity: 'dun_ri', name: City.name, place: 'x0ym1__s1', cell: [0, -1] });
      // Its towers are the city's, and found there, in the buildings The Empty Seat builds for them inside it; so is
      // the College, seated in the Tower of Doors.
      for (const tower of ['tower_of_the_ri', 'tower_of_the_harp', 'tower_of_the_teulu', 'mages_college', 'the_llys']) {
        const place = Seats.place(world(), tower)!;
        expect([tower, world().test(ModuleWriter.call('within', place, 'x0ym1__s1'))]).toEqual([tower, true]);
      }
      // The Empty Seat is laid over the city, not a city of its own: its herald in the city's heart, its towers the
      // canon's, built inside it, and the city still the one place dun_ri is seated (ES-F01).
      expect(s.campaign.installed).toEqual(expect.arrayContaining(['x0ym1theemptyseat', 'x0ym1citynews', 'x0ym1guildnews']));
      expect(world().one('at', 'x0ym1theemptyseat__herald')).toBe('x0ym1__s1_green');
      expect(world().related('seatOf', 'tower_of_the_ri').map(r => r.args[1])).toEqual(['x0ym1theemptyseat__ri_tower']);
      expect(world().test(ModuleWriter.call('within', 'x0ym1theemptyseat__oath_hall', 'x0ym1__s1'))).toBe(true);
      // And the College in its tower, with the messenger who speaks for it in the first country (OR-12577).
      expect(s.campaign.installed).toEqual(expect.arrayContaining(['rider', 'x0ym1college']));
      expect(Seats.place(world(), 'mages_college')).toBe('x0ym1college__towerfoot');
      expect(Seats.cell(world(), 'x0ym1college__hall')).toEqual([0, -1]);
      // In the city's country it points to the city; in the city it is still.
      expect(Seats.line(world(), 'dun_rierdan_waystone', 'x0ym1__edge_south'))
        .toBe(`It points toward ${City.name}, in this country.`);
      expect(Seats.line(world(), 'dun_rierdan_waystone', 'x0ym1__s1_green')).toBe(`It is still: ${City.name} is here.`);
      expect(Seats.line(world(), 'dun_rierdan_waystone', 'region__s1_green'))
        .toBe(`It points north, toward ${City.name}.`);
    }
  }, 240000);
  // The aim that leads to the march and the aim that leads to the hall are of two countries, and one errand: a page
  // led along the first goes on to the second in the act that draws the city's country (Pursuit.ledOn).
  it('is where the College\'s lecturer is led, over the march and on to its hall', async () => {
    const { s, frontier } = await City.world('a1'), rider = 'rider__rider';
    s.extend(frontier);
    // The country's map had, as a company of the fifth level has it: before that no aim is held past the first hex.
    Earned.grant(s.campaign);
    s.campaign.commitWorld(s.campaign.world.apply([['sentTo', rider, 'party'], ['calledOn', rider, 'party'],
      ['replied', rider, 'said_yes'], ['errandDone', rider]].map(([name, ...args]) =>
      ({ kind: 'assert' as const, call: ModuleWriter.call(name!, ...args) }))));
    Pursuit.follow(s.campaign, 'rider__lecture_go');
    await Journey.of(s, false).play('>region__edge_north');
    expect(s.campaign.installed).toContain('x0ym1college');
    expect(s.campaign.tickState.current.following?.id).toBe('x0ym1college__lecture_give');
  }, 120000);
});
