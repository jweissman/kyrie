import { RandomStreams } from '../../rules/random-streams';
import { Binder } from './binder';
import { Conditions } from './conditions';
import type { Kit, SlotSpec } from './kit';
import type { Ledger, Provenance } from './ledger';
import { Proposer } from './proposer';
import type { Trace } from './trace';

// What a kit comes to in one place: what fills each slot, by its name, and the row Deem proposed for each dimension.
export interface Plan { bindings: Record<string, string>; choices: Record<string, string> }
// step: the placement's own name, which every draw made for it is keyed by. fix: slots or dimensions its author fixes.
// given: what is bound before the first slot (whose plan it is), by name. context: what its tables are read by.
export interface PlanRequest { step: string; fix?: Record<string, string>; given?: Record<string, string>;
  context?: Record<string, string> }

// Plans a kit against a ledger: binds its slots to what is committed, lets Deem propose each open dimension, and
// checks every proposal against what is committed. It knows nothing of what is made of the plan: modules installed
// (Composer), or an author's Kyr filled as a country is written (RegionFellows).
export class Planner {
  private readonly binder: Binder;
  private readonly proposer: Proposer;
  constructor(private readonly ledger: Ledger, private readonly trace: Trace, private readonly seed: string) {
    this.binder = new Binder(ledger, trace);
    this.proposer = new Proposer(ledger, trace);
  }
  // The plan, or none where it cannot be met, the reason in the trace.
  plan(kit: Kit, { step, fix = {}, given = {}, context = {} }: PlanRequest): Plan | undefined {
    const dimensions = Object.keys(kit.manifest.proposals ?? {});
    this.trace.add({ step, kind: 'request', kit: kit.manifest.id, fixed: fix });
    // An author fixes a slot by the place's import name (varrow.barrows); the ledger knows it as varrow__barrows.
    const slots = Object.fromEntries(Object.entries(fix).filter(([k]) => !dimensions.includes(k))
      .map(([k, v]) => [k, v.replace('.', '__')]));
    const bound = this.binder.bind(kit.manifest.slots, { fixed: slots, step, given: Planner.variables(given),
      seed: RandomStreams.key(this.seed, 'compose', step) });
    if ('refused' in bound) { this.trace.add({ step, kind: 'refused', reason: bound.refused }); return undefined; }
    const bindings = Planner.variables(bound.bindings);
    const choices = this.choose(kit, { step, fix: slots, dimensions: fix, bindings, context });
    return choices && { choices,
      bindings: Object.fromEntries(Object.entries(bindings).map(([k, v]) => [k.slice(1), v])) };
  }
  // Establishes what a plan comes to: facts of its slots (?slot) and its dimensions (#dimension), as its kit provides.
  // One of something the plan was left without (ProposalSpec.optional) is not established.
  establish(facts: readonly string[], plan: Plan, { step, by }: { step: string; by: Provenance }): void {
    const { bindings, choices } = plan, filled = Planner.variables(bindings);
    for (const text of facts.filter(f => Planner.has(plan, f))) {
      const call = Conditions.predicate(text.replace(/#(\w+)/g, (_, d: string) => choices[d]!));
      if (call.kind !== 'call') { throw new Error(`${step} provides ${text}, which is not a fact`); }
      const args = call.args.map(a => filled[a] ?? a);
      if (this.ledger.commit(call.name, args, by)) {
        this.trace.add({ step, kind: 'commit', fact: `${call.name}(${args.join(', ')})` });
      }
    }
  }
  // Whether everything a fact names of a plan is in it.
  private static has({ bindings, choices }: Plan, fact: string): boolean {
    return [...fact.matchAll(/([?#])(\w+)/g)].every(([, of, name]) => (of === '?' ? bindings : choices)[name!]);
  }
  private static variables(named: Record<string, string>): Record<string, string> {
    return Object.fromEntries(Object.entries(named).map(([k, v]) => [`?${k}`, v]));
  }
  // Deem's proposal for each dimension in turn. A proposal that implies more (a chapel the hobs robbed) is accepted
  // only if what it implies can be bound now; those bindings join the placement's.
  private choose(kit: Kit, at: { step: string; fix: Record<string, string>; dimensions: Record<string, string>;
    bindings: Record<string, string>; context: Record<string, string> }): Record<string, string> | undefined {
    const { step, bindings } = at, choices: Record<string, string> = {};
    for (const [dimension, spec] of Object.entries(kit.manifest.proposals ?? {})) {
      const implied: Record<string, string> = {};
      const imply = this.imply.bind(this, { step, fix: at.fix, given: bindings, into: implied,
        seed: RandomStreams.key(this.seed, 'compose', step, dimension, 'implies') });
      const proposed = this.proposer.propose({ kit, dimension, spec, context: { ...at.context, ...choices } },
        { bindings, step, seed: RandomStreams.key(this.seed, 'compose', step, dimension), implied: imply,
          ...(at.dimensions[dimension] ? { fixed: at.dimensions[dimension] } : {}) });
      if ('refused' in proposed) {
        this.trace.add({ step, kind: 'refused', reason: proposed.refused });
        if (spec.optional) { continue; }
        return undefined;
      }
      choices[dimension] = proposed.key;
      Object.assign(bindings, implied);
    }
    return choices;
  }
  // Binds what a proposed row implies, into the given record; the reason it cannot, if it cannot.
  private imply(at: { step: string; fix: Record<string, string>; given: Record<string, string>; seed: string;
    into: Record<string, string> }, slots: Record<string, SlotSpec>): string | undefined {
    for (const k of Object.keys(at.into)) { delete at.into[k]; }
    const bound = this.binder.bind(slots, { fixed: at.fix, step: at.step, given: at.given, seed: at.seed });
    if ('refused' in bound) { return `it implies what cannot be: ${bound.refused}`; }
    for (const k of Object.keys(slots)) { at.into[`?${k}`] = bound.bindings[k]!; }
    return undefined;
  }
}
