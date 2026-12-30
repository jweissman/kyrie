import { describe, expect, it } from 'bun:test';
import { WorldAssembler } from '../src/world/world-assembler';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { PlaySession } from '../src/session/play-session';
import { ModuleWriter, type Change, type Entity, Spatial } from 'kyr-lang';
import { ScreenModel } from '../src/ui/screen-model';
import { Itineraries } from '../src/presentation/itinerary';
import { QuestionMenu } from '../src/frame/question-menu';
import { Glanced } from './support/glanced';
import { KnownWays } from '../src/presentation/known-ways';
import { HexBoundary } from '../src/hex-boundary';
import { Travel } from '../src/session/travel';
import { Played } from './support/played';

// The owner, 9 November: "the world map handles travel between hexes; local navigation handles movement among places
// and structures within the current hex. Enforce this as a structural invariant." In generated countries, from every
// place out of doors (the open country, a road, a town's green and lanes, a site's mouth), nothing the page offers
// (its choices, its ways a step off, Go…'s walks) goes to a place on another cell of the land, read from the land
// itself; such a way is offered as going out to the map, and the map can take it. An authored country's own map (the
// circus's Sarn) keeps its author's walks: see HexBoundary.
describe('a way to another hex is the map’s alone', () => {
  // A literal table, so that the feature file's names are read without running the spec (haystack).
  it.each([["kahitude"], ["kite"]] as const)('in %s', async seed => {
    const w = await WorldAssembler.assemble(seed, NodeBundleSource.shared, { origin: 'kin',
      party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] });
    const s = await PlaySession.start(w.path, seed, w.source), g = Glanced.of(s), c = s.campaign;
    const held = c as unknown as { world: { apply(c: Change[]): unknown; one(r: string, a: string): string };
      commit(x: unknown): void };
    const byId = new Map(c.module.entities.map(e => [e.id, e] as [string, Entity]));
    const cell = (id: string) => {
      const line = Spatial.ancestry(byId, id), region = line.findLast(e => e.space?.kind === 'region');
      const land = region && c.module.charts?.[region.id];
      if (!land || !Object.keys(land.places).some(id => /__t\d+$/.test(id))) { return undefined; }
      const at = line.map(e => land.places[e.id]).find(x => x !== undefined);
      return at !== undefined ? `${region.id}:${at}` : line.find(e => land.roads?.[e.id]) ? `road:${id}` : undefined;
    };
    const outdoors = c.module.entities.filter(e => e.type === 'place' && e.space?.shelter !== 'underground'
      && e.space?.kind !== 'room' && cell(e.id) !== undefined).map(e => e.id);
    const crossed: string[] = [], lost: string[] = [];
    for (const p of outdoors) {
      held.commit(held.world.apply([
        { kind: 'retract', call: ModuleWriter.call('at', 'party', held.world.one('at', 'party')) },
        { kind: 'assert', call: ModuleWriter.call('at', 'party', p) }]));
      g.screen = Itineraries.charted(c, ScreenModel.build(c));
      const m = QuestionMenu.drawn(g.frame(), 'here', []), here = cell(p);
      const offered = [...m.choices, ...m.scene?.near ?? [], ...m.scene?.far ?? [], ...m.around ?? []]
        .filter(ch => !m.overland?.has(ch.id));
      for (const ch of offered) {
        const e = g.screen.exits.find(x => x.id === ch.id || ch.id.startsWith(`${x.id}/`));
        const to = e?.destination.id ?? (ch.id.startsWith('travel:') ? ch.id.slice(7) : undefined);
        const there = to && cell(to);
        if (there && there !== here) { crossed.push(`${p} → ${to}: ${ch.label}`); }
      }
      // And each way the page leaves to the map, the map can take: a journey planned there, or its cell to choose.
      const plans = new Set([...g.screen.destinations ?? [], ...g.screen.roads ?? [], ...g.screen.mapped ?? []]
        .map(d => d.id));
      for (const e of g.screen.exits.filter(x => x.crosses && !x.blocked)) {
        if (e.cell === undefined && !plans.has(e.destination.id)) { lost.push(`${p} → ${e.destination.id}`); }
      }
    }
    expect(outdoors.length).toBeGreaterThan(15);
    expect(crossed).toEqual([]);
    expect(lost).toEqual([]);
  }, 300000);
});

// Beneath the page: the campaign itself refuses a way into another hex sent as an ordinary command, and changes
// nothing; the same way taken as a leg of a journey set out on from the map is gone by; a way within the hex is
// gone by as always (the travel-contract review, 9 November: the rule had been the page's alone).
describe('the campaign crosses into another hex only on a journey', () => {
  it('refuses the way sent alone, takes it as a journey, and keeps ways within the hex', async () => {
    const w = await WorldAssembler.assemble('kahitude', NodeBundleSource.shared, { origin: 'kin',
      party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] });
    const s = await PlaySession.start(w.path, 'kahitude', w.source), c = s.campaign;
    const local = ScreenModel.build(c).exits.find(e => !e.crosses && !e.blocked)!;
    await Played.perform(s, local.acts.find(a => a.command)!.command!);
    expect(c.world.one('at', 'party')).toBe(local.destination.id);
    // Start the boundary check at a known crossing in this country.
    const crossing = [...KnownWays.graph(c, true).values()].flat()
      .find(way => HexBoundary.crosses(c.module, way.from, way.to));
    expect(crossing).toBeDefined();
    const held = c as unknown as { commit(change: unknown): void };
    held.commit(c.world.apply([
      { kind: 'retract', call: ModuleWriter.call('at', 'party', local.destination.id) },
      { kind: 'assert', call: ModuleWriter.call('at', 'party', crossing!.from) }]));
    const out = ScreenModel.build(c).exits.find(e => e.crosses && !e.blocked && e.transition !== 'cross_plane')!;
    const command = out.acts.find(a => a.command)!.command!, here = c.world.one('at', 'party'), clock = c.history.length;
    await expect(Played.perform(s, command)).rejects.toThrow(/from the map/);
    expect([c.world.one('at', 'party'), c.history.length]).toEqual([here, clock]);
    const done = await Travel.go({ campaign: c, perform: (x: string) => Played.perform(s, x) }, out.destination.id);
    expect(done.legs.length).toBeGreaterThan(0);
    expect(c.world.one('at', 'party')).not.toBe(here);
  }, 120000);
});
