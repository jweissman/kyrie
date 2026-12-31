import { describe, expect, it } from 'bun:test';
import type { Structure } from 'kyr-cartographer';
import { PlanTold } from '../src/frame/plan-told';
import { Journey } from '../src/session/journey';
import { PlaySession } from '../src/session/play-session';
import { ModuleGraph } from '../src/topology/module-graph';
import type { Laying } from '../src/topology/laid-records';
import { Structures } from '../src/topology/structures';
import { CastleLaid } from './support/castle-laid';
import { Laid } from './support/laid';

// A building that a country lays for itself (OR-13879): no file has the record of it. A forest country has an abbey on
// a site of its own, which is laid by the country's key when the company first stands before its gate, and is then
// walked, and its plan opened, as a building kept as a record is.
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
      // Whichever of its rooms was drawn under one of those words has given it up (OR-13860).
      expect(new Set(record.rooms.map(r => r.id)).size).toBe(record.rooms.length);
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
      expect(new Set(record.rooms.map(r => r.id)).size).toBe(record.rooms.length);
    }
  }, 60_000);
});

describe('a castle that a country lays', () => {
  it('has a gate where whoever comes in is written down, and a keep whose top shows the country', async () => {
    const { s, site } = await Laid.start('ash', 'castle');
    await Laid.come(s, site);
    const kept = s.checkpoint(), by = CastleLaid.of(s);
    expect([by.record.kind, Laid.wrong(by.record)]).toEqual(['castle', []]);
    await by.j.play('Into the castle');
    expect(by.told()).toContain('has stopped walking');
    expect(await by.to('gate')).toContain('writes a line in his book');
    expect([by.knows('written'), by.knows('unseen')]).toEqual([true, false]);
    await by.j.play('Talk to', 'who keeps the castle');
    // The keep is seen from the ward, and whoever is on the top of it knows them by now.
    expect(await by.to('ward')).toContain('lifts a hand to you');
    await by.to('solar');
    await by.j.play('Talk to');
    expect(by.told()).toContain('I had your names');
    const before = by.led(), marked = by.marked(), top = await by.to('top');
    expect(top).toContain('no bigger than a tray');
    expect([...by.led()].filter(id => !before.has(id)).length).toBeGreaterThan(0);
    // And it is on the map of the country, by its name.
    expect(by.marked().filter(name => !marked.includes(name)).length).toBeGreaterThan(1);

    // One room is the whole of that floor, and there is a plan of it still, with the floors under it.
    expect(PlanTold.floor(Laid.screen(by.s))).toBe(true);

    // The same castle, by the way that nobody watches: in at the foot of the bank, up through the floor of the keep.
    const under = CastleLaid.of(PlaySession.resume(kept));
    await under.j.play('Search', 'Into the foot of the keep');
    expect(Laid.at(under.s)).toBe(under.rooms.get('keep')!);
    expect([under.knows('written'), under.knows('unseen')]).toEqual([false, true]);
    expect(Laid.sheet(under.s)!.plan.leaving.some(l => l.goes === 'down')).toBe(true);
    await under.to('solar');
    await under.j.play('Talk to', 'about the crawl under the wall');
    expect(under.told()).toContain('My grandmother went out by it');
    await under.to('top');
    await under.j.play('Talk to');
    expect(under.told()).toContain('I was watching the road');
  }, 120_000);
});
