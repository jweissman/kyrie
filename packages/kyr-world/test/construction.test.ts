import { describe, expect, it } from 'bun:test';
import { EntityIndex, type World } from 'kyr-lang';
import { Planner, Soundness, Structure, WorldOps, type Plan } from '../src';
import { Keep } from './keep';

const seeds = Array.from({ length: 200 }, (_, i) => `seed${i}`);
const facts = (w: World) => w.describe();
const room = { at: 'keep__ground', slot: 'chamber', named: 'chamber9' };
describe('a structure built by plan, with no campaign, no player and no Kyr', () => {
  it('is sound on two hundred seeds, read of the world alone', () => {
    const shapes = new Set<string>();
    for (const seed of seeds) {
      const plan = Keep.plan({ seed }), built = Planner.assemble(Structure.schema(), plan);
      expect([seed, built.ok, Soundness.of(built.world, 'keep', plan)]).toEqual([seed, true, []]);
      shapes.add(facts(built.world).join());
    }
    expect(shapes.size).toBeGreaterThan(150);
  });
  it('gives the same world, identities and trace for the same inputs', () => {
    const [a, b] = [Planner.assemble(Structure.schema(), Keep.plan()), Planner.assemble(Structure.schema(), Keep.plan())];
    expect(a.world.key()).toBe(b.world.key()); expect(facts(a.world)).toEqual(facts(b.world));
    expect(a.world.module.entities).toEqual(b.world.module.entities); expect(a.trace.text()).toEqual(b.trace.text());
  });
  it('moves only what a new row wins', () => {
    let moved = 0, kept = 0;
    for (const seed of seeds) {
      const plan = Keep.plan({ seed }), more = structuredClone(plan);
      (more.templates.upper!.slots![1]!.of as { template: string; weight: number }[]).push({ template: 'chapel', weight: 1 });
      const of = (p: Plan) => new Map(Planner.assemble(Structure.schema(), p).world.related('made_of').map(f => [f.args[0]!, f.args[1]!]));
      const [was, is] = [of(plan), of(more)];
      for (const [id, t] of was) {
        if (!/__upper__chamber\d$/.test(id)) { if (!id.includes('__upper__')) { expect(is.get(id)).toBe(t); } continue; }
        if (is.get(id) === t) { kept++; } else { moved++; expect(is.get(id)).toBe('template_chapel'); }
      }
    }
    expect(moved).toBeGreaterThan(0); expect(kept).toBeGreaterThan(moved);
  });
  it('refuses intelligibly, and leaves the world as it was', () => {
    const plan = Keep.plan({ budget: { places: 5, depth: 6 } }), built = Planner.assemble(Structure.schema(), plan);
    expect([built.ok, built.ops, built.world.module.entities]).toEqual([false, [], []]);
    expect(built.trace.refusals()).toEqual(['keep: upper: past its budget of 5 places']);
    const shut = Keep.plan(); shut.templates.hall!.ways = 1;
    expect(Planner.assemble(Structure.schema(), shut).trace.refusals()[0]).toMatch(/^keep: ground: chamber2: |^keep: upper: every candidate|^keep: upper: /);
  });
  it('is added to later by the same planner, as a step of the same line', () => {
    const plan = Keep.plan(), { world } = Planner.assemble(Structure.schema(), plan);
    const built = Planner.elaborate(world, plan, room), step = built.step!;
    expect(Soundness.of(built.world, 'keep')).toEqual([]);
    expect(built.world.sameLine(world)).toBe(true);
    expect(step.introduced.map(e => e.id)).toEqual(['keep__ground__chamber9', 'slot_chamber9', 'keep__ground__chamber9__way', 'keep__ground__chamber9__way__wall']);
    expect(step.facts.changes.every(c => c.args.some(a => a.includes('chamber9')) || c.name === 'spare')).toBe(true);
    // The world before is untouched, and the slot is filled once.
    expect(EntityIndex.of(world.module.entities).byId.has('keep__ground__chamber9')).toBe(false);
    expect(Planner.elaborate(built.world, plan, room).trace.refusals()).toEqual(['keep__ground__chamber9: filled already']);
    // And let go again: the world it was, but for the wall it took.
    const gone = WorldOps.apply(built.world, ['keep__ground__chamber9', 'keep__ground__chamber9__way', 'keep__ground__chamber9__way__wall', 'slot_chamber9']
      .map(id => ({ op: 'retire' as const, id })));
    expect(gone.world.module.entities).toEqual(world.module.entities);
    expect(gone.world.changesSince(world).map(c => c.call.name)).toEqual(['spare']);
  });
});
