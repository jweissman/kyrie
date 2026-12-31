import { describe, expect, it } from 'bun:test';
import { ModuleParser, ModuleWriter, World } from 'kyr-lang';
import { FloorFinds } from '../src/presentation/floor-finds';
import { PlanChecks, PlanFinds, PlanKept, StructurePlan, StructureStood } from 'kyr-cartographer';
import type { FloorSheet } from '../src/presentation/floor-sheet';
import { FloorWalk } from './support/floor-walk';
import { WrittenFloors } from './support/written-floors';

describe('a floor as the company knows it', () => {
  it('shows a visible find only while it lies here, and keeps its place clear of doors', () => {
    const module = ModuleParser.parse(`Module f "Finds" {
      Kind place. Kind itemkind. Relation at(entity, place) exclusive. Relation itemKind(entity, itemkind).
      Relation looseCoin(entity). Relation fieldNotebook(entity). Relation state(entity, entity).
      Entity read: entity "Read". Entity room: place "Room". Entity away: place "Away". Entity coin: entity "Coin".
      Entity book: entity "Book". Entity gem: entity "Stone". Entity ruby: itemkind "Ruby".
      Initially Assert at(coin, room). Initially Assert looseCoin(coin).
      Initially Assert at(book, room). Initially Assert fieldNotebook(book).
      Initially Assert at(gem, room). Initially Assert itemKind(gem, ruby). }`);
    const w = new World(module).apply(module.initial);
    const chart = { places: [{ id: 'room', name: 'Room', here: true, visited: true, x: 0, y: 0, area: '' }], edges: [] };
    const things = ['coin', 'book', 'gem'].map(id => ({ id, kind: 'thing' as const, name: id, acts: [] }));
    const seen = FloorFinds.of(w, { chart, things });
    expect(seen.map(f => f.draw)).toEqual(['book', 'coins', 'ruby']);
    expect(FloorFinds.of(w, { chart, things: [] })).toEqual([]);
    expect(FloorFinds.of(w, { chart, things: [{ ...things[2]!, within: 'a bag' }] })).toEqual([]);
    const read = w.apply([{ kind: 'assert', call: ModuleWriter.call('state', 'book', 'read') }]);
    expect(FloorFinds.of(read, { chart, things })[0]?.draw).toBe('openBook');
    const gone = w.apply([{ kind: 'retract', call: ModuleWriter.call('looseCoin', 'coin') },
      { kind: 'retract', call: ModuleWriter.call('at', 'gem', 'room') }]);
    expect(FloorFinds.of(gone, { chart, things })).toEqual([{ id: 'book', draw: 'book' }]);
    const plan = StructurePlan.of(StructureStood.of({ id: 'room', kind: 'hall', land: 'under', theme: 'manor',
      principle: 'one', seed: 4, rooms: [{ id: 'room', was: 'hall', name: 'Room', size: [8, 6], pieces: [] }],
      ways: [], gate: 'gate' })!);
    const withFinds = PlanFinds.of(plan, 'room', seen);
    expect(PlanChecks.wrong(withFinds)).toEqual([]);
    expect(withFinds.fixtures.filter(f => f.kind === 'find').map(f => f.of)).toEqual(seen.map(f => f.id));
    expect(plan.fixtures.some(f => f.kind === 'find')).toBe(false);
  });

  it('has on it what they have come to and no more, and nothing on it moves as they find more', () => {
    const wrong: string[] = [];
    let floors = 0, steps = 0;
    for (const [name, module] of WrittenFloors.modules()) {
      const by = new Map<string, Set<string>>();
      for (const e of module.entities) {
        const of = e.space?.kind === 'room' && e.space.shelter === 'underground' && WrittenFloors.of(module, e.id)?.id;
        if (of) { by.set(of, (by.get(of) ?? new Set()).add(e.id)); }
      }
      for (const [floor, rooms] of by) {
        const walk = new FloorWalk(module);
        let here: string | undefined = [...rooms][0], was: FloorSheet | undefined;
        for (; here !== undefined; here = walk.next(rooms), steps++) {
          const now = walk.sheet(here), known = new Set(Object.keys(now.names));
          wrong.push(...[...was ? PlanKept.moved(was.plan, now.plan) : [], ...now.plan.ways.some(w => w.open !== undefined) ? [] : PlanChecks.wrong(now.plan)].map(w => `${name}/${floor}: ${w}`));
          expect(new Set(now.plan.rooms.map(r => r.id))).toEqual(new Set([...walk.been].filter(id => rooms.has(id))));
          expect(now.plan.ways.flatMap(w => [w.a, w.b]).filter(id => !known.has(id))).toEqual([]);
          was = now;
        }
        floors++;
      }
    }
    expect(wrong).toEqual([]);
    expect([floors > 60, steps > 200]).toEqual([true, true]);
  });
});
