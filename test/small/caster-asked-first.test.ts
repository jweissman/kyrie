import { describe, expect, it } from 'bun:test';
import type { BindingPlan } from '../../src/campaign/binding-plan';
import { Operators } from '../../src/campaign/operators';
import { Tiny } from '../support/tiny';

// An act by a spell asks who could cast it before any query it joins (Operators.bindings), so that a company with
// nobody to cast it is asked nothing more. The eyes sent out by Prying Eyes had asked the ways from each place first,
// and every move of every life, those of the first level too, took about a tenth of a second longer.
describe('an act by a spell', () => {
  it('finds its caster before it joins any query', async () => {
    const t = await Tiny.start('Place green "the green" is room outdoors. Company party "You" of 1 at green. Goal false.',
      { horizon: ['canon', 'needs', 'roles'] });
    const { module } = t.campaign, operators = new Operators(module) as unknown as {
      plan(schema: typeof module.actions[number], actor: boolean): BindingPlan };
    const cast = module.actions.filter(a => a.parameters?.some(p => p.name === 'caster')
      && operators.plan(a, true).steps.some(s => [s.atom, ...s.tests].some(c => c.name === 'canCast')));
    expect(cast.length).toBeGreaterThan(30);
    const early = cast.flatMap(a => {
      const { steps } = operators.plan(a, true);
      const at = steps.findIndex(s => [s.atom, ...s.tests].some(c => c.name === 'canCast'));
      return steps.slice(0, at).filter(s => s.query).map(s => `${a.id}: ${s.atom.name}`);
    });
    expect(early).toEqual([]);
  });
});
