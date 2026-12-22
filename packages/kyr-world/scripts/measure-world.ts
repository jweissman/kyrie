// SPIKE. Costs on a real generated country: a fork, a fact, a delta, a query; and the same with entities introduced.
import { EntityIndex, type Change, type Module, type World } from 'kyr-lang';
import { NodeBundleSource } from '../../../src/campaign/node-bundle-source';
import { ModuleInstallations } from '../../../src/campaign/module-installations';
import { PlaySession } from '../../../src/session/play-session';
import { WorldAssembler } from '../../../src/world/world-assembler';
import { Planner, Structure, WorldOps } from '../src';
import { Keep } from '../test/keep';
import { KyrSide } from '../test/kyr-side';

const w = await WorldAssembler.assemble(process.argv[2] ?? 's0', NodeBundleSource.shared, { origin: 'wanderer', party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] });
const s = await PlaySession.start(w.path, 's0', w.source), c = s.campaign, m = c.module;
const facts = m.relations.flatMap(r => c.world.related(r.name)), by = Map.groupBy(facts, f => f.name);
const sizes = [...by].map(([name, fs]) => [name, fs.length] as const).toSorted((a, b) => b[1] - a[1]);
const arity: Record<number, number> = {};
for (const f of facts) { arity[f.args.length] = (arity[f.args.length] ?? 0) + 1; }
console.log(JSON.stringify({ entities: m.entities.length, relations: m.relations.length, used: by.size, exclusive: m.relations.filter(r => r.exclusive).length,
  measures: m.measures.length, facts: facts.length, arity, rules: m.rules?.length, actions: m.actions.length, top: sizes.slice(0, 8), median: sizes[sizes.length >> 1], ones: sizes.filter(x => x[1] < 10).length }));
const med = (xs: number[]) => xs.toSorted((a, b) => a - b)[xs.length >> 1]!;
const p95 = (xs: number[]) => xs.toSorted((a, b) => a - b)[Math.floor(xs.length * 0.95)]!;
let sink = 0;
// Each sample is of `batch` runs, so that the clock's own grain is not what is measured.
const of = (row: string, n: number, batch: number, run: (i: number) => unknown) => {
  const xs: number[] = [];
  for (let i = 0; i < n + 20; i++) { const at = performance.now(); for (let j = 0; j < batch; j++) { sink += run(i * batch + j) ? 1 : 0; } if (i >= 20) { xs.push((performance.now() - at) * 1000 / batch); } }
  console.log(`  ${row.padEnd(52)} ${med(xs).toFixed(2).padStart(9)} us   p95 ${p95(xs).toFixed(2)}`);
};
const world: World = c.world, places = m.entities.filter(e => e.space).map(e => e.id);
const move = (i: number): Change => ({ kind: 'assert', call: { kind: 'call', name: 'at', args: ['party', places[i % places.length]!] } });
const connects = by.get('connects')!;
of('fork and assert one exclusive fact (at)', 200, 20, i => world.apply([move(i)]));
const moved = world.apply([move(7)]);
of('delta of that', 200, 20, () => moved.delta(world).changes.length + 1);
of('related, by first argument', 200, 200, i => world.related('connects', connects[i % connects.length]!.args[0]!));
of('one, exclusive', 200, 200, () => world.one('at', 'party'));
of('withModule, the same module', 200, 20, () => world.withModule(m));
const module = Structure.among(m) as Module, base = world.withModule(module), plan = { ...Keep.plan({ id: 'keep', seed: 's0' }) };
const kept = Planner.within(base, plan); if (!kept.ok) { throw new Error(kept.trace.refusals().join('; ')); }
const ops = [...KyrSide.ways(id => EntityIndex.of(m.entities).byId.has(id)), ...kept.ops, ...KyrSide.clothed(kept.ops)];
const facts1 = ops.flatMap(o => o.op === 'change' ? [o.change] : []);
console.log(`  a keep: ${ops.length - facts1.length} entities, ${facts1.length} facts, into the country`);
of('keep: choose, by plan, in the country', 40, 1, () => Planner.within(base, plan));
const step = WorldOps.apply(base, ops).world;
of('keep: applied, its entities introduced', 40, 1, () => WorldOps.apply(base, ops));
of('keep: facts alone, entities there already', 40, 1, () => base.withModule(step.module).apply(facts1));
of('keep: delta', 40, 5, () => step.delta(base).changes.length + 1);
const grown = Planner.elaborate(step, plan, { at: 'keep__ground', slot: 'chamber', named: 'chamber9' });
console.log(`  one room more: ${grown.ok ? grown.ops.length + ' operations' : grown.trace.refusals().join('; ')}`);
of('one room more: chosen and applied', 40, 1, () => Planner.elaborate(step, plan, { at: 'keep__ground', slot: 'chamber', named: 'chamber9' }));
of('entity index of a grown list', 40, 1, () => EntityIndex.of([...step.module.entities]).byId.size);
// Committed on a copy each, the copy untimed; checked as an installation checks what joined.
const commits: number[] = [], checks: number[] = [], next: number[] = [], usual: number[] = [];
for (let i = 0; i < 8; i++) {
  const copy = c.copy(); copy.offered();
  let at = performance.now(); copy.commitWorld(copy.world.apply([move(i)])); copy.offered(); usual.push(performance.now() - at);
  at = performance.now(); copy.commitWorld(WorldOps.apply(copy.world.withModule(module), ops).world); commits.push(performance.now() - at);
  at = performance.now(); ModuleInstallations.check(copy.module, copy.world); checks.push(performance.now() - at);
  at = performance.now(); copy.offered(); next.push(performance.now() - at);
}
for (const [row, xs] of Object.entries({ 'committed, entities with it': commits, 'joined check': checks, 'acts offered after it': next, 'a plain move committed, and acts offered': usual })) { console.log(`  ${row.padEnd(52)} ${med(xs).toFixed(2).padStart(9)} ms`); }
if (sink < 0) { console.log(sink); }
