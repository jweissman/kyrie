import { describe, expect, it } from 'bun:test';
import { KyrInterpreter, ModuleParser, type Module } from 'kyr-lang';
import { Campaign } from '../../../src/campaign/campaign';
import { ModuleInstallations } from '../../../src/campaign/module-installations';
import { Content } from '../../../src/content';
import { Tiny } from '../../../test/support/tiny';
import { Planner, Soundness, Structure } from '../src';
import { Keep } from './keep';
import { KyrSide } from './kyr-side';

const yard = 'Place yard "the yard" is room at 0, 0 outdoors. Company party "You" of 1 at yard.';
// Every parse of Kyr made while a piece of work runs, counted at the parser's own doors.
const parses = async <T>(run: () => T | Promise<T>): Promise<[T, number]> => {
  const names = ['parse', 'parseWithin', 'predicate'] as const, was = names.map(n => ModuleParser[n]);
  let n = 0;
  names.forEach((k, i) => { (ModuleParser as unknown as Record<string, unknown>)[k] = (...a: unknown[]) => { n++; return (was[i] as (...x: unknown[]) => unknown).apply(ModuleParser, a); }; });
  try { return [await run(), n]; } finally { names.forEach((k, i) => { (ModuleParser as unknown as Record<string, unknown>)[k] = was[i]; }); }
};
describe('what is built by plan is Kyr\'s world already', () => {
  it('is played by the reference interpreter, its acts declared as values', async () => {
    const plan = Keep.plan(), call = Structure.call;
    const [run, n] = await parses(() => {
      const { ops } = Planner.assemble(Structure.schema(), plan), built = KyrSide.module('keep', Structure.schema(), ops);
      const module: Module = { ...built, kinds: ['place', 'group', 'passage', ...built.kinds],
        entities: [{ id: 'party', type: 'group', name: 'You' }, ...built.entities],
        relations: [...KyrInterpreter.intrinsic, ...built.relations], initial: [...built.initial,
          { kind: 'assert', call: call('at', 'party', 'keep__ground__landing') }],
        actions: [{ id: 'go', name: 'Go by {way}', description: '', cost: 0, time: 1, failure: [],
          parameters: [{ name: 'way', type: 'passage' }, { name: 'from', type: 'place' }, { name: 'to', type: 'place' }],
          requires: { kind: 'and', left: call('at', 'party', 'from'), right: call('connects', 'way', 'from', 'to') },
          success: [{ kind: 'assert', call: call('at', 'party', 'to') }] }] };
      return KyrInterpreter.start(module);
    });
    expect(n).toBe(0);
    const up = run.offered().find(a => a.binding.to === 'keep__upper__landing')!;
    expect(run.take(up.id).next.world.one('at', 'party')).toBe('keep__upper__landing');
  });
  it('joins a campaign in play with no production file changed: a draft, prepared, a campaign made of it', async () => {
    const t = await Tiny.start(yard, { own: true, horizon: [], night: 'none' }), c = t.campaign, save = c.save();
    const plan = Keep.plan({ from: 't__yard' });
    const [made, n] = await parses(() => c.within(() => {
      const built = Planner.assemble(Structure.schema(), plan);
      const next = ModuleInstallations.prepare({ module: c.module, world: save.state.world, live: c.world, budget: 0,
        campaign: { ...save.definition!, schemas: c.schemaList } }, KyrSide.draft('keep', plan.seed, built.ops), c.elapsed, true);
      return new Campaign('tiny', next, Content.vocabulary());
    }));
    expect(n).toBe(0);
    expect(Soundness.of(made.world, 'keep', plan)).toEqual([]);
    const go = (to: string) => made.within(() => made.execute(made.offered().find(a => a.bindings?.destination === to)!.id));
    go('keep__ground__landing'); go('keep__upper__landing');
    expect(made.world.one('at', 'party')).toBe('keep__upper__landing');
  });
});
