// SPIKE. The same keeps built three ways into the same tiny campaign: by plan, as Kyr's values beside a file (ir), and
// as Kyr text. Each way's keeps are of seeds of their own, so that no parse is warm but the shared rules'.
import { EntityIndex, ModuleParser, ModuleSource, ModuleWriter, type Change, type Module } from 'kyr-lang';
import { ModuleInstallations } from '../../../src/campaign/module-installations';
import { NodeBundleSource } from '../../../src/campaign/node-bundle-source';
import { OverlayBundleSource } from '../../../src/campaign/overlay-bundle-source';
import { Tiny } from '../../../test/support/tiny';
import { Planner, Structure, WorldOps, type WorldOp } from '../src';
import { Keep } from '../test/keep';
import { KyrSide } from '../test/kyr-side';

const med = (xs: number[]) => xs.toSorted((a, b) => a - b)[xs.length >> 1]!;
const n = Number(process.argv[2] ?? 9), size = Number(process.argv[3] ?? 1), warm = 3;
const tiny = () => Tiny.start('Place yard "the yard" is room at 0, 0 outdoors. Company party "You" of 1 at yard.', { own: true, horizon: [], night: 'none' });
// `size` keeps as one plan's: a street of them, by as many plans.
const plans = (k: string) => Array.from({ length: size }, (_, i) => Keep.plan({ id: `k${i}`, seed: `${k}${i}` }));
const ops = (k: string): WorldOp[] => {
  let world = Planner.assemble(Structure.schema(), { ...plans(k)[0]!, id: 'zero' }).world; const all: WorldOp[] = [];
  world = new (world.constructor as typeof import('kyr-lang').World)(Structure.schema() as Module);
  for (const p of plans(k)) { const b = Planner.within(world, p); if (!b.ok) { throw new Error(b.trace.refusals().join()); } all.push(...b.ops); world = b.world; }
  return [...KyrSide.ways(() => false), ...all, ...KyrSide.clothed(all)];
};
const fact = (c: Change) => `  Initially ${ModuleWriter.change(c).replace(/ to -(\d+)/, " to (0 - $1)")}`;
const text = (module: Module, k: string) => {
  const passages = new Set(module.entities.filter(e => e.type === 'passage').map(e => e.id));
  const made = new Set(['connects', 'passageKind', 'travelTime', 'travelMinutes', 'indoors']);
  const sides = new Map(module.initial.filter(c => c.call.name === 'connects').map(c => [c.call.args[0]!, c.call.args]));
  const stairs = new Set(module.initial.filter(c => c.call.name === 'stair').map(c => c.call.args[0]));
  const lines = module.entities.flatMap(e => e.type === 'waykind' ? [] : passages.has(e.id)
    ? [`  Passage ${e.id} "${e.name}" is ${stairs.has(e.id) ? 'stair' : 'door'} between ${sides.get(e.id)![1]} and ${sides.get(e.id)![2]}.`]
    : e.space ? [`  Place ${e.id} "${e.name}" is ${e.space.kind}${e.space.parent ? ` within ${e.space.parent}` : ''}.`]
    : [`  Entity ${e.id}: ${e.type} "${e.name}".`]);
  const facts = module.initial.filter(c => !made.has(c.call.name)).map(c => fact(c));
  const head = [...module.kinds.map(x => `  Kind ${x}.`), ...module.relations.filter(r => r.name !== 'connects')
    .map(r => `  Relation ${r.name}(${r.types.join(', ')})${r.exclusive ? ' exclusive' : ''}.`), ...module.measures.map(m => `  Measure ${m.name}(${m.types.join(', ')}).`)];
  return { head, lines, facts, whole: `Module ${k} "a street" {\n${[...head, ...lines, ...facts].join('\n')}\n}\n` };
};
const manifest = (ir?: object) => JSON.stringify({ version: 1, source: 'site.kyr', rules: ['world'], ...ir ? { ir: { 'site.kyr': 'site.ir.json' } } : {} });
const rows: Record<string, number[]> = {};
const time = async <T>(row: string, i: number, run: () => T | Promise<T>): Promise<T> => {
  const at = performance.now(), out = await run(); if (i >= warm) { (rows[row] ??= []).push(performance.now() - at); } return out;
};
let shape = '';
for (let i = 0; i < n + warm; i++) {
  { const t = await tiny(), c = t.campaign, made = await time('plan: choose and build', i, () => ops(`p${i}_`));
    await time('plan: join as a world step', i, () => c.within(() => {
      const fresh = made.filter(o => o.op !== 'introduce' || !EntityIndex.of(c.module.entities).byId.has(o.entity.id));
      c.commitWorld(WorldOps.apply(c.world.withModule(Structure.among(c.world.module) as Module), fresh).world);
      ModuleInstallations.check(c.module, c.world); c.refreshProjection();
    }));
    const m = KyrSide.module('x', Structure.schema(), made); shape = `${m.entities.length} entities, ${m.initial.length} facts`; }
  { const t = await tiny(), k = `empty${i}`, source = new OverlayBundleSource(NodeBundleSource.shared, { [`spike/${k}/module.json`]: manifest(), [`spike/${k}/site.kyr`]: `Module ${k} "a street" {\n  Place p${i} "x" is room.\n}\n` });
    await time('one place, text: installed', i, () => t.campaign.install({ id: k, bundle: source.resolve(`spike/${k}/module.json`) }, source)); }
  for (const way of ['values', 'text'] as const) {
    const t = await tiny(), k = `${way}${i}`, module = KyrSide.module(k, Structure.schema(), ops(`${k}_`));
    const s = text(module, k), dir = `spike/${k}`;
    if (way === 'text') { await time('text: written', i, () => text(module, k)); await time('text: parsed alone', i, () => ModuleParser.parse(`${s.whole} `)); }
    const files: Record<string, string> = { [`${dir}/module.json`]: manifest(), [`${dir}/site.kyr`]: s.whole };
    if (way === 'values') {
      const p = { generator: 'spike', construct: 'keep' };
      const declared = ModuleSource.written(() => [
        ...module.entities.filter(e => e.space).map(e => ModuleSource.place(p, { id: e.id, name: e.name, kind: e.space!.kind, ...e.space!.parent ? { parent: e.space!.parent } : {} })),
        ...module.entities.filter(e => !e.space && !['passage', 'waykind'].includes(e.type)).map(e => ModuleSource.entity(p, e.id, e.type, e.name)),
        ...s.lines.filter(l => l.startsWith('  Passage')).map(l => { const m = /Passage (\w+) "([^"]*)" is (\w+) between (\w+) and (\w+)/.exec(l)!; return ModuleSource.door(p, { id: m[1]!, name: m[2]!, kind: m[3]!, sides: [m[4]!, m[5]!] }); }),
        ...module.initial.filter(c => c.kind === 'assert' && s.facts.includes(fact(c))).map(c => ModuleSource.asserted(p, c.call.name, ...c.call.args)),
      ]), sets = s.facts.filter(f => f.startsWith('  Initially Set'));
      const head = `Module ${k} "a street" {\n`, parted = ModuleSource.parted('site.kyr', [...s.head, ...sets, ...declared], head.length);
      files[`${dir}/site.kyr`] = `${head}${parted.text.join('\n')}\n}\n`; files[`${dir}/site.ir.json`] = JSON.stringify(parted.source); files[`${dir}/module.json`] = manifest({});
    }
    const source = new OverlayBundleSource(NodeBundleSource.shared, files);
    await time(`${way}: installed`, i, () => t.campaign.install({ id: k, bundle: source.resolve(`${dir}/module.json`) }, source));
    if (i === 0 && !EntityIndex.of(t.campaign.module.entities).byId.has(`${k}__k0__ground__landing`)) { throw new Error('not installed'); }
  }
}
console.log(`${size} keep(s): ${shape}; medians of ${n}, ms`);
for (const [row, xs] of Object.entries(rows)) { console.log(`  ${row.padEnd(30)} ${med(xs).toFixed(2)}  (${Math.min(...xs).toFixed(2)}–${Math.max(...xs).toFixed(2)})`); }
