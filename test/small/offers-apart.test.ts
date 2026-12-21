import { describe, expect, it } from 'bun:test';
import { ActionPresentation } from '../../src/presentation/action-presentation';
import { PlayCensus } from '../../src/presentation/play-census';
import type { Operator } from 'kyr-lang';

// The class of the sev-0 of 30 November cannot recur as a lock (OR-4701; its RCA,
// doc/architecture/rca/2026-11-30-ambiguous-command.md (archived: docs-compact-2026-12-28)): its pair was not
// reproduced (no seed, calling or country tried offers two acts of one public id), so what is proved is the class. Over
// every shape of offers that meet one public id, drawn at random by a seeded rule, the menu is never thrown, every id
// it offers is its own, every act of other words is offered, and every pair is counted for the census and /health:
// other acts as collided, and one act grounded twice (the same words and bindings, the shape the lead read the owner's
// pair as) as twinned, which the census had not counted, so that no scan, walk or /health could have seen it.
const schema = { id: 'change_thing', schema: undefined, name: '{how}',
  parameters: [{ name: 'actor', type: 'group' }, { name: 'how', type: 'change' }, { name: 'thing', type: 'entity' }] };
let seed = 4701;
const draw = (n: number) => { seed = (seed * 48271) % 2147483647; return seed % n; };
const op = (i: number, how: string, thing: string, name: string) => ({ id: `change_thing#${i}`,
  schema: 'change_thing', name, time: 3, bindings: { actor: 'party', how, thing } }) as unknown as Operator;
describe('offers that meet one public id', () => {
  it('are never thrown, each offered by an id of its own, every act of other words kept, every pair counted', () => {
    for (let round = 0; round < 400; round++) {
      const ops = Array.from({ length: 1 + draw(7) }, (_, i) => {
        const how = `h${draw(2)}`, thing = draw(3) ? `t${how}` : `t${draw(3)}`;
        return op(i, how, thing, draw(4) ? `Lever ${how}` : `Lever ${how} ${thing}`);
      });
      const before = { ...PlayCensus.counts };
      const out = ActionPresentation.choices(ops, [schema as unknown as Operator]);
      expect(new Set(out.map(c => c.choice.id)).size).toBe(out.length);
      const acts = (o: Operator) => `${o.name}|${JSON.stringify(o.bindings)}`;
      const words = (o: Operator) => `${o.bindings!.how}|${o.name}`;
      expect(new Set(out.map(c => words(c.action)))).toEqual(new Set(ops.map(words)));
      const distinct = new Set(ops.map(acts)).size, kept = new Set(ops.map(words)).size;
      expect(PlayCensus.twinned - before.twinned).toBe(ops.length - distinct);
      expect(PlayCensus.collided - before.collided).toBe(distinct - new Set(ops.map(o => o.bindings!.how)).size);
      expect(out.length).toBe(kept);
    }
  });
  it('counts one act grounded twice as twinned, offered once', () => {
    const before = PlayCensus.twinned;
    const out = ActionPresentation.choices([op(0, 'free', 'gear', 'Lever the jammed counterweight free'),
      op(1, 'free', 'gear', 'Lever the jammed counterweight free')], [schema as unknown as Operator]);
    expect(out.map(c => c.choice.id)).toEqual(['change_thing(free)']);
    expect(PlayCensus.twinned).toBe(before + 1);
  });
});
