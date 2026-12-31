import { describe, expect, it } from 'bun:test';
import { PlanChecks, PlanWalked, StructurePlan, StructureWalked, type Structure } from 'kyr-cartographer';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { DrawnWorld } from '../src/composition/drawn-world';
import { ObservationText } from 'kyr-lang';
import { ChartModel } from '../src/presentation/chart-model';
import { FloorSheets } from '../src/presentation/floor-sheet';
import { ScreenViews } from '../src/presentation/screen-views';
import { Itineraries } from '../src/presentation/itinerary';
import { Journey } from '../src/session/journey';
import { PlaySession } from '../src/session/play-session';
import { ModuleGraph } from '../src/topology/module-graph';
import { LaidRecords, type Laying } from '../src/topology/laid-records';
import { Structures } from '../src/topology/structures';
import { ScreenModel } from '../src/ui/screen-model';
import { WorldDrawings } from '../src/world/world-drawings';
import { GeneratedWorld } from './support/generated';

// A building that a country lays for itself (OR-13879): no file has the record of it. A forest country has an abbey on
// a site of its own, which is laid by the country's key when the company first stands before its gate, and is then
// walked, and its plan opened, as a building kept as a record is.
class Laid {
  static readonly source = NodeBundleSource.shared;
  static async start(seed: string, kind: 'abbey' | 'academy'): Promise<{ s: PlaySession; site: string }> {
    const drawn = { party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }], origin: 'wanderer',
      terrain: kind === 'abbey' ? 'forest' : 'mountain', standing: [`great-${kind}`], lazy: true as const };
    const s = await DrawnWorld.start(seed, drawn, this.source);
    const { placements } = await WorldDrawings.of(seed, this.source, DrawnWorld.options(drawn));
    return { s, site: placements.find(p => p.scenario === `great-${kind}`)!.bindings[kind]! };
  }
  // Come to by the last of the roads to it: how far off it lies is no matter here.
  static async come(s: PlaySession, site: string): Promise<void> {
    GeneratedWorld.put(s, GeneratedWorld.path(s, site).at(-2)![1].replace('region__', ''));
    await GeneratedWorld.travel(s, site);
  }
  static at({ campaign }: PlaySession): string { return campaign.world.one('at', 'party')!; }
  static wrong(record: Structure): string[] {
    return [...StructureWalked.wrong(record), ...[...new Set(record.rooms.map(r => r.floor ?? 0))].flatMap(floor => {
      const plan = StructurePlan.of(record, { floor });
      return [...PlanChecks.wrong(plan), ...PlanWalked.wrong(plan)];
    })];
  }
  static records(s: PlaySession): Structure[] { return Object.values(s.campaign.module.laid ?? {}) as Structure[]; }
  // The rooms gone through to one from another, by the record's own ways, and none that is hidden.
  static through({ ways }: Structure, from: string, to: string): string[] {
    const by = new Map([[from, [] as string[]]]);
    for (const [room, before] of by) {
      for (const w of ways) {
        const next = w.state ? undefined : w.a === room ? w.b : w.b === room ? w.a : undefined;
        if (next && !by.has(next)) { by.set(next, [...before, next]); }
      }
    }
    return by.get(to)!;
  }
  // The country's own map, as the page has it from within: the marks upon it, and the hex that the company is at.
  static country({ campaign }: PlaySession) { return ScreenModel.build(campaign).region!.land!; }
  static how(kind: string): Promise<string> { return this.file(`data/structures/laid/${kind}.json`); }
  static file(path: string): Promise<string> { return Laid.source.read(Laid.source.resolve(path)); }
  static by(text: string, key: string): Promise<Structure> {
    return LaidRecords.of(JSON.parse(text) as Laying, key, path => this.file(path));
  }
  static sheet({ campaign }: PlaySession) {
    const { world, module } = campaign, screen = Itineraries.charted(campaign, ScreenModel.build(campaign));
    const model = new ChartModel(world, 'party', ObservationText.presented(world));
    return FloorSheets.of(module, ScreenViews.paged(campaign, screen).chart, id => model.floor(id));
  }
}

describe('an abbey that a country lays', () => {
  it('is no part of the world until its gate is come to, and is then gone through as it is drawn', async () => {
    // A seed whose first country, of the two buildings of the forest, has this one (RegionStructures).
    const { s, site } = await Laid.start('holly', 'abbey');
    expect(Laid.records(s)).toEqual([]);
    await Laid.come(s, site);
    const [record] = Laid.records(s) as [Structure], { module } = s.campaign;
    const at = () => Laid.at(s);
    expect(at()).toBe(`region__${site}`);
    expect(Laid.wrong(record)).toEqual([]);
    // The world has the ways of the record that was laid, and no others.
    const raised = Structures.at(module, `${Object.keys(module.laid!)[0]!}__church`)!;
    expect(raised.record).toEqual(record);
    const own = new Set(raised.rooms.values());
    expect(ModuleGraph.of(module, '').ways.filter(w => own.has(w.a) || own.has(w.b)).map(w => w.id).sort())
      .toEqual([...raised.ways.values()].sort());
    const j = Journey.of(s, true), name = (id: string) => record.rooms.find(r => r.id === id)!.name;
    await j.play('Into the abbey');
    expect(at()).toBe(raised.rooms.get('gate')!);
    expect(Laid.sheet(s)?.plan.rooms.map(r => r.id)).toContain(at());
    // Rooms that are told apart by a number alone are of a kind on its plan (OR-13882).
    const first = record.rooms.find(r => r.name.startsWith('the first '))!, one = first.name.replace(' first', '');
    expect(Laid.sheet(s)!.alike![raised.rooms.get(first.id)!]).toEqual({ one, many: `${one}s` });
    await j.play('Talk to', 'what there is to see');
    for (const room of [...Laid.through(record, 'gate', 'church'), 'crypt']) {
      await j.play(`To ${name(room)}`);
      expect(at()).toBe(raised.rooms.get(room)!);
      if (room === 'church') { await j.play('about the founder'); }
    }
    expect(s.campaign.world.related('knows', 'party').some(r => r.args[1]!.endsWith('__unlocked'))).toBe(true);
    // The floor under the church has a plan of its own.
    expect(Laid.sheet(s)!.plan.rooms.map(r => r.id)).toContain(at());
    expect(Laid.sheet(s)!.plan.rooms.map(r => r.id)).not.toContain(raised.rooms.get('gate')!);
    // On the map of the country the abbey is one place, at its own hex, however many of its rooms have been gone into.
    const land = Laid.country(s);
    expect(land.marks.filter(m => own.has(m.id))).toEqual([]);
    expect(land.here).toBe(land.marks.find(m => m.id === `region__${site}`)!.cell);
    // A game kept has the same one.
    expect(Laid.records(PlaySession.resume(s.checkpoint()))).toEqual([record]);
  }, 120_000);
  it('is the same for whoever comes to it there, and another in another country', async () => {
    const kinds = new Set<string>(), text = await Laid.how('abbey');
    const { laid: { called } } = JSON.parse(text) as Laying;
    for (let i = 0; i < 40; i++) {
      const record = await Laid.by(text, `country-${i}`);
      kinds.add(JSON.stringify(record));
      expect(Object.keys(called).filter(word => !record.rooms.some(r => r.id === word))).toEqual([]);
      if (i % 10 === 0) { expect(await Laid.by(text, `country-${i}`)).toEqual(record); }
    }
    expect(kinds.size).toBe(40);
  }, 60_000);
});

describe('an academy that a country lays', () => {
  it('is gone up to and through, with somebody at its gate and somebody beyond its library', async () => {
    const { s, site } = await Laid.start('holly', 'academy');
    expect(Laid.records(s)).toEqual([]);
    await Laid.come(s, site);
    const [record] = Laid.records(s) as [Structure], { module } = s.campaign;
    expect([record.kind, Laid.wrong(record)]).toEqual(['academy', []]);
    const { rooms } = Structures.at(module, `${Object.keys(module.laid!)[0]!}__chancellor`)!, j = Journey.of(s, true);
    await j.play('Into the academy');
    expect(Laid.at(s)).toBe(rooms.get('gate')!);
    await j.play('Talk to', 'what is taught here');
    for (const room of Laid.through(record, 'gate', 'chancellor')) {
      await j.play(`To ${record.rooms.find(r => r.id === room)!.name}`);
      expect(Laid.at(s)).toBe(rooms.get(room)!);
    }
    await j.play('about the founder');
    expect(j.latest).toContain('She was a shepherd');
    expect(Laid.sheet(s)!.plan.rooms.map(r => r.id)).toContain(Laid.at(s));
  }, 120_000);
  it('has the rooms that its people are in, whatever country it is laid in', async () => {
    const text = await Laid.how('academy'), { laid: { called } } = JSON.parse(text) as Laying;
    for (let i = 0; i < 20; i++) {
      const record = await Laid.by(text, `country-${i}`);
      expect(Object.keys(called).filter(word => !record.rooms.some(r => r.id === word))).toEqual([]);
    }
  }, 60_000);
});
