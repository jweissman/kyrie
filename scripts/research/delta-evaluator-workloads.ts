#!/usr/bin/env bun
import '../../src/boot/preload';
import { Ledger } from '../../src/world/compose/ledger';
import { DeltaEvaluator } from './delta-evaluator';
import { ModuleParser, ModuleWriter, World } from 'kyr-lang';

const watch = ModuleParser.parse(`Module watch "Watch" { Kind place. Relation at(thing, place). Relation lit(thing). Entity party: thing "Party". Entity yard: place "Yard". }`);
const w0 = new World(watch).apply([{ kind: 'assert', call: ModuleWriter.call('at', 'party', 'yard') }]);
const watchEvaluator = new DeltaEvaluator(watch, w0.snapshot.relations);
watchEvaluator.solve(ModuleParser.predicate('at(party, yard)'));

const assembly = ModuleParser.parse(`Module assembly "Assembly" { Kind place. Relation has(place). Relation quiet(place). }`);
const ledger = new Ledger(assembly);
ledger.commit('has', ['yard'], { by: 'workload' });
ledger.commit('quiet', ['yard'], { by: 'workload' });
const assemblyEvaluator = new DeltaEvaluator(assembly, ledger.world.snapshot.relations);
assemblyEvaluator.solve(
  ModuleParser.predicate('has(?place) and quiet(?place)'));

const legal = ModuleParser.parse(`Module legal "Legal" {
  Kind thing. Entity bell: thing "Bell".
  Relation rung(thing). Relation unrelated(thing).
  Action ring "Ring" { Requires not rung(bell). On success { Assert rung(bell). } }
}`);
const legalWorld = new World(legal);
const legalEvaluator = new DeltaEvaluator(legal, legalWorld.snapshot.relations);
legalEvaluator.solve(ModuleParser.predicate('not rung(bell)'));

console.log(JSON.stringify({
  watch: watchEvaluator.stats,
  legal: legalEvaluator.stats,
  assembly: assemblyEvaluator.stats,
}, null, 2));
