import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { FictionalTime } from '../src/time/fictional-time';
import { Hours } from '../src/frame/hours';
import { MapCard } from './support/map-card';
import { Countries } from '../src/world/countries';
import { MapPlay } from './support/map-play';
import { BoundSite } from './support/bound-site';

// The ways to other countries, set out for from the map (the navigation review: every march-stone and the way into the
// Strewnfield was offered only as "Go across country", which went to the hex beside it, or from the road into the first
// town nowhere at all, so the country beyond was never drawn). Each is set out for by the road, and come to.
describe('setting out from the map', () => {
  // (With wayfinding: without it a march-stone is on the map only once heard of, the owner, 3 November.)
  it('goes by the road to each march-stone, named for the country beyond, and draws that country there', async () => {
    const j = await MapPlay.start('kite', 'debt'), screen = MapPlay.charted(j), land = screen.region!.land!;
    const stones = land.marks.filter(m => /^region__(edge_[a-z]+|gate_\w+)$/.test(m.id));
    // The four march-stones, and the way into each of the country's provinces (Gate B: every adventure in it).
    expect(stones.length).toBe(4 + Countries.provinces.length);
    for (const m of stones) {
      const card = MapCard.of(screen, m.id);
      // Its card words alone, no picture on it and none left empty (OR-6212).
      expect([m.id, card.command, card.legs > 0, card.pictures]).toEqual([m.id, `travel:${m.id}`, true, 0]);
    }
    // East of every first country is the Eastern Ocean (see WorldShape): its march east is the shore, where no road
    // goes over; the rest are march-stones, and one set out for draws the country beyond (north).
    const edges = stones.filter(m => /__edge_/.test(m.id));
    expect(edges.filter(m => m.id !== 'region__edge_east').every(m => m.name.startsWith('the march-stone of ')))
      .toBe(true);
    expect(edges.find(m => m.id === 'region__edge_east')!.name).toBe('the shore of the Eastern Ocean');
    // Gone on with past whatever stops it on the way (the road east had none; the road north has).
    // Its card says the road it goes by, as the page's card says it when the stone is chosen by the keys (it had been
    // test/map-browser's, a world begun in the browser for one card's words).
    const north = stones.find(m => m.id === 'region__edge_north')!;
    expect(MapCard.of(screen, north.id).text).toMatch(/By the old road north/);
    const done = await MapPlay.reach(j, north.id);
    expect([done.arrived, MapPlay.at(j)]).toEqual([true, north.id]);
    expect(j.campaign.installed).toContain('x0ym1');
    const beyond = j.campaign.module.entities.find(e => e.id === 'x0ym1__region')!.name;
    expect(north.name).toBe(`the march-stone of ${beyond}`);
    // Its ways say where they go: over the march to the stone named for the country it comes from, and the country
    // about (not "To among …").
    const ways = j.choices().map(c => c.label), home = j.campaign.module.entities.find(e => e.id === 'region__region')!;
    expect(ways).toContain(`To the march-stone of ${home.name}`);
    expect(ways.filter(l => /^To (among|by|under|over) /.test(l))).toEqual([]);
  }, 240000);
  it('goes across the country from the road into the first town, and never into the sea', async () => {
    const j = await MapPlay.start('kite', 'wanderer'), screen = MapPlay.charted(j), land = screen.region!.land!;
    const water = land.known.find(c => ['~', 'o'].includes(land.cover[c]!));
    const wet = MapCard.of(screen, `hex:${water}`);
    expect([wet.command, wet.text.includes('There is no going there on foot.')]).toEqual([undefined, true]);
    const dry = land.known.find(c => !['~', 'o'].includes(land.cover[c]!) && c !== land.here)!;
    const card = MapCard.of(screen, `hex:${dry}`);
    expect(card.command).toBe(`travel:${land.tracts}${dry}`);
    const done = await MapPlay.go(j, `${land.tracts}${dry}`);
    expect(done.legs.length).toBeGreaterThan(0);
    expect(done.stopped ?? '').not.toMatch(/^You know no way/);
  }, 240000);
  // With wayfinding the company knows every road and path of the country, and thirty places on the map: each is set
  // out for itself, by the ways it knows, from inside a shop too (the map went to the hex the place stands on, and
  // stopped beside it, or walked through it into the field beyond). The land along those ways is not known by being
  // known of: only where the company has been, or stood beside (the owner, 4 November), so the fellside the lone
  // tower stands on is not a hex to cross to, while the tower is a place to set out for.
  it('goes to a place known by wayfinding itself, and across country from inside a shop', async () => {
    const j = await MapPlay.start('kite', 'debt'), screen = MapPlay.charted(j), land = screen.region!.land!;
    expect(screen.place.id).toBe('region__s1_shop');
    const lone = await BoundSite.of('kite', 'unquiet-tower', 'spire'), hex = land.marks.find(m => m.id === lone)!.cell;
    expect(land.known).not.toContain(hex);
    expect(MapCard.of(screen, lone).command).toBe(`travel:${lone}`);
    for (const m of land.marks.filter(x => ['landmark', 'site'].includes(x.kind)).slice(0, 3)) {
      const card = MapCard.of(screen, m.id), f = MapPlay.fork(j, 'kite', 'debt');
      expect(card.command).toBe(`travel:${m.id}`);
      const done = await MapPlay.reach(f, m.id);
      expect([m.id, done.arrived, MapPlay.at(f)]).toEqual([m.id, true, m.id]);
    }
  }, 300000);
});

// A province is drawn where it is on its country's land: its towns at its way in, where the company is while it is
// in it (Cobble Ring and Lowmere had been drawn by their own grid, in the north-west corner of the country).
describe('a province on the map', () => {
  it('draws the Strewnfield\'s towns at its way in, and the company there while it is inside', async () => {
    const j = await MapPlay.start('kite', 'debt');
    const gate = j.screen().region!.land!.marks.find(m => m.id === 'region__gate_strewnfield')!.cell;
    expect((await MapPlay.reach(j, 'region__gate_strewnfield')).arrived).toBe(true);
    expect((await MapPlay.reach(j, 'pstrewnfield__lowmere')).arrived).toBe(true);
    const region = j.screen().region!, W = region.land!.width;
    const towns = region.areas.filter(a => a.id.startsWith('pstrewnfield__') && a.kind === 'settlement');
    expect(towns.map(a => a.id).sort()).toEqual(['pstrewnfield__lowmere', 'pstrewnfield__ring']);
    expect(towns.map(a => a.y * W + a.x)).toEqual([gate, gate]);
    expect(region.land!.here).toBe(gate);
    // From inside it, the country about is set out over from the map: a hex beside its way in is come to.
    const land = region.land!, near = [gate - 1, gate + 1, gate - W, gate + W]
      .find(c => land.known.includes(c) && !['~', 'o'].includes(land.cover[c]!))!;
    expect(await MapPlay.press(j, `hex:${near}`)).toEqual({ to: `region__t${near}`, arrived: true });
  }, 300000);
});

// A journey stops for the night when the world's night falls (nine, as the page's own clock has it), not an hour
// before it (a journey had stopped "Night has come on" at eight, the page still saying evening).
describe('a journey at nightfall', () => {
  it('goes on through the evening and stops when the world is dark', async () => {
    const j = await MapPlay.start('kite', 'wanderer'), c = j.campaign;
    await j.step('^To the ');
    await j.step('=19:00');
    const far = j.screen().roads!.at(-1)!;
    // Gone on until it stops in the dark: for the night, or for what met it on the road as night fell (two men off
    // a wall, on a road the standing scenarios now keep), which is said first. Never stopped for the night by day.
    let done = await MapPlay.go(j, far.id);
    for (let k = 0; k < 4 && !FictionalTime.dark(c.readout.elapsed) && !done.arrived && done.legs.length; k++) {
      expect(done.stopped).not.toBe('Night has come on');
      done = await MapPlay.go(j, far.id);
    }
    expect(done.stopped).toBeDefined();
    expect([c.world.test(ModuleWriter.call('dark')), FictionalTime.dark(c.readout.elapsed)]).toEqual([true, true]);
    // An hour's journey set out on at seven ends before dark.
    expect(Hours.dark((19 - 8) * 6, 60)).toBe('');
  }, 300000);
});
