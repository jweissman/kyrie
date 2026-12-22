import { beforeAll, describe, expect, it } from 'bun:test';
import { WorldAssembler } from '../src/world/world-assembler';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { PlaySession } from '../src/session/play-session';
import { PlayerView } from '../src/presentation/player-view';
import { ModuleWriter, ObservationText } from 'kyr-lang';
import { Itineraries } from '../src/presentation/itinerary';
import { Travel } from '../src/session/travel';
import { GeneratedWorld } from './support/generated';
import { Played } from './support/played';

// What a starting town tells leads somewhere (the M16 deepening). Before, wren's first town told of seventeen things
// and only two march-stones could be set out for: word of a lone tower or a pit in the ground named a place that no
// way the company knew went to, and the way to a ruin deep in a wood, once told, was not a way it could set out along.
describe('word that leads somewhere', () => {
  let built: Awaited<ReturnType<typeof WorldAssembler.assemble>>;
  beforeAll(async () => {
    // The tower drawn from a library of it alone among the adventures (OR-10361: wren's other adventures take its ground).
    built = await WorldAssembler.assemble('wren', NodeBundleSource.shared,
      { library: 'test/fixtures/unquiet-tower/library.json', origin: 'wanderer', party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] });
  }, 120000);
  const start = async () => {
    const s = await PlaySession.start(built.path, 'wren', built.source);
    await Played.leg(s, PlayerView.choices(s.campaign).find(x => /^go\(/.test(x.choice.id))!.choice.id);
    return s;
  };
  // Told something, as a tale or a topic would tell it.
  const know = (s: PlaySession, fact: string) => {
    const c = s.campaign as unknown as { world: { apply(c: unknown[]): unknown }; commit(w: unknown): void };
    c.commit(c.world.apply([{ kind: 'assert', call: ModuleWriter.call('knows', 'party', fact) }]));
  };
  const go = (s: PlaySession, to: string) => Travel.go({ campaign: s.campaign,
    perform: command => Played.leg(s, command) }, to);
  const zone = (s: PlaySession, id: string) => s.campaign.module.entities.find(e => e.id === id)!.space!.parent!;

  it('makes the place a trouble is at somewhere to set out for, called by the name the word gives', async () => {
    const s = await start(), c = s.campaign;
    const tower = built.report.placements.find(p => p.scenario === 'unquiet-tower')!, id = `region__${tower.bindings.spire}`;
    expect(Itineraries.destinations(c).map(d => d.id)).not.toContain(id);
    await GeneratedWorld.hear(s, tower, built.report.placements.indexOf(tower) + 1);
    // Out of the taproom the carrier was found in, by its door (hear puts the company there unwalked).
    await GeneratedWorld.travel(s, GeneratedWorld.carrier(s, tower).room.replace(/_[a-z]+$/, '_green'));
    const d = Itineraries.destinations(c).find(x => x.id === id)!;
    // The way there is the way the word tells, through the wood to where the tower's track starts: not toward it.
    expect([d.toward, d.name]).toEqual([undefined, ObservationText.label(c.world, id)]);
    // Word of it names it, so that every rumour of the one place is plainly of it (the owner, 7 November: two rumours
    // of "a lone tower" had read as two towers).
    expect(d.name).toBe(c.module.entities.find(e => e.id === id)!.name);
    const done = await go(s, id);
    expect(done.legs.length).toBeGreaterThan(0);
    expect(done.arrived || !!done.stopped).toBe(true);
  }, 120000);

  // As far as the edge of its wild country, until OR-35 (the owner, 16 November: "for country you don't know it should
  // offer the shortest visible path regardless of obstructions"): on the map where it is said to stand, it is set out
  // for straight across the country to there.
  it('sets out for a place in wild country known only by name, across the country to where it is said to stand', async () => {
    const s = await start(), c = s.campaign;
    const deep = c.module.entities.filter(e => /^region__w\d+$/.test(e.id) && /^region__z\d+$/.test(e.space?.parent ?? ''))
      .find(e => { know(s, `${e.id}_named`); return Itineraries.plan(c, e.id); })!;
    const plan = Itineraries.plan(c, deep.id)!;
    expect([plan.toward, plan.legs.at(-1)?.to]).toEqual([undefined, deep.id]);
    const done = await go(s, deep.id);
    expect(done.legs.length).toBeGreaterThan(0);
    expect(done.stopped ?? '').not.toMatch(/^You know no way/);
  }, 120000);

  it('knows the paths of wild country whose lie it knows', async () => {
    const s = await start(), c = s.campaign;
    const heart = c.module.entities.find(e => /^region__z\d+_heart$/.test(e.id))!;
    // Not knowing them, it can go only as far as the edge of the country.
    expect(Itineraries.plan(c, heart.id)?.toward).toBe(ObservationText.label(c.world, zone(s, heart.id)));
    know(s, `${zone(s, heart.id)}_mapped`);
    const plan = Itineraries.plan(c, heart.id)!;
    expect([plan.toward, plan.to]).toEqual([undefined, heart.id]);
  }, 120000);

  it('makes where the willow grows somewhere to set out for', async () => {
    const s = await start(), c = s.campaign;
    const told = c.world.related('leadsTo').filter(r => /_willows$/.test(r.args[0]!));
    expect(told.length).toBeGreaterThan(0);
    for (const r of told) { know(s, r.args[0]!); }
    // A willow a road's stretch from the town is that way from here (wren's first: the road's room was one leg off,
    // and had been two only while the planner wove into the wood beside the road and out, E126); one past it is
    // somewhere to set out for.
    const ids = Itineraries.destinations(c).map(d => d.id);
    expect(told.some(r => ids.includes(r.args[1]!))).toBe(true);
    expect(told.every(r => ids.includes(r.args[1]!) || Itineraries.plan(c, r.args[1]!)?.legs.length === 1
      || !Itineraries.plan(c, r.args[1]!))).toBe(true);
  }, 120000);
});
