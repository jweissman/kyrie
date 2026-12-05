import { describe, expect, it } from 'bun:test';
import { isDeepStrictEqual } from 'node:util';
import { Ledger } from '../../src/world/compose/ledger';
import { DeltaEvaluator } from '../../scripts/research/delta-evaluator';
import { Operators } from '../../src/campaign/operators';
import { ModuleParser, ModuleWriter, World, type Predicate } from 'kyr-lang';

const workWatch = ModuleParser.parse(`Module watch "Watch" {
  Kind place. Entity yard: place "Yard".
  Relation at(thing, place). Relation lit(thing). Entity lamp: thing "Lamp".
}`);

const workLegal = ModuleParser.parse(`Module legal "Legal" {
  Kind thing. Entity bell: thing "Bell".
  Relation rung(thing). Relation unrelated(thing).
  Action ring "Ring" { Requires not rung(bell). On success { Assert rung(bell). } }
}`);

const placement = ModuleParser.parse(`Module placement "Placement" {
  Kind place. Relation has(place). Relation square(place, place).
  Relation quiet(place).
}`);

describe('the delta evaluator experiment', () => {
  it('matches World.solve for watch, local move and assembly predicates', () => {
    const watch0 = new World(workWatch);
    const watchCalls = watch0.snapshot.relations;
    const watch = new DeltaEvaluator(workWatch, watchCalls);
    const watchPredicate = ModuleParser.predicate('at(?who, yard) and not lit(?who)') as Predicate;
    const watchChanges = [{ kind: 'assert' as const, call: ModuleWriter.call('at', 'party', 'yard') },
      { kind: 'assert' as const, call: ModuleWriter.call('at', 'bell', 'yard') }];
    const watch1 = watch0.apply(watchChanges);
    watch.apply(watchChanges);
    expect(watch.solve(watchPredicate)).toEqual([...watch1.solve(watchPredicate, {})]);

    const legal0 = new World(workLegal);
    const legal = new DeltaEvaluator(workLegal, legal0.snapshot.relations);
    expect(legal.solve(ModuleParser.predicate('not rung(bell)')))
      .toEqual([...legal0.solve(ModuleParser.predicate('not rung(bell)'), {})]);
    const changed = legal0.apply([{ kind: 'assert', call: ModuleWriter.call('rung', 'bell') }]);
    legal.apply([{ kind: 'assert', call: ModuleWriter.call('rung', 'bell') }]);
    expect(legal.solve(ModuleParser.predicate('not rung(bell)')))
      .toEqual([...changed.solve(ModuleParser.predicate('not rung(bell)'), {})]);

    const ledger = new Ledger(placement);
    ledger.commit('has', ['yard'], { by: 'watch' });
    ledger.commit('quiet', ['yard'], { by: 'watch' });
    const assembly = new DeltaEvaluator(placement, ledger.world.snapshot.relations);
    const predicate = ModuleParser.predicate('has(?place) and not square(?place, ?other)') as Predicate;
    const expected = ledger.solve(predicate);
    const got = assembly.solve(predicate);
    expect(got).toEqual(expected);

    const stats = assembly.stats;
    expect(stats.changedTuples).toBeGreaterThanOrEqual(0);
    expect(stats.facts).toBe(ledger.world.snapshot.relations.length);
  });

  it('matches ordered legal action ids after one local move', () => {
    const module = ModuleParser.parse(`Module local "Local" {
      Kind place. Kind actor. Entity yard: place "Yard". Entity party: actor "Party".
      Relation at(actor, place). Relation lit(place).
      Action leave "Leave" { Requires at(party, yard). On success { Retract at(party, yard). Assert at(party, door). } }
      Action look "Look" { Requires lit(yard). On success { } }
    }`);
    const world = new World(module).apply([{ kind: 'assert', call: ModuleWriter.call('at', 'party', 'yard') }]);
    const delta = new DeltaEvaluator(module, world.snapshot.relations);
    const fresh = new Operators(module).applicable(world, 'party');
    const before = [...delta.solve(ModuleParser.predicate('at(party, yard)'))];
    expect(before).toEqual([{ }]);
    expect(isDeepStrictEqual(delta.solve(ModuleParser.predicate('at(party, ?place)')),
      [...world.solve(ModuleParser.predicate('at(party, ?place)'), {})])).toBe(true);
    expect(new Operators(module).applicable(world, 'party').map(a => a.id)).toEqual(fresh.map(a => a.id));
  });

  it('reports stages and counters without changing a production world', () => {
    const module = ModuleParser.parse(`Module meter "Meter" { Relation on(thing). Entity bell: thing "Bell". }`);
    const delta = new DeltaEvaluator(module);
    delta.apply([{ kind: 'assert', call: ModuleWriter.call('on', 'bell') }]);
    expect(delta.solve(ModuleParser.predicate('on(?thing)'))).toEqual([{ '?thing': 'bell' }]);
    const stats = delta.stats;
    expect(stats.changedTuples).toBe(1);
    expect(stats.predicateEvaluations).toBeGreaterThan(0);
    expect(stats.candidateBindings).toBeGreaterThan(0);
    expect(stats.stages.update.ms).toBeGreaterThanOrEqual(0);
  });
});
