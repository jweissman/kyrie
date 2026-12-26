import type { Predicate } from './module';
import { Transitions, type Invocation, type Step, type Takes, type Transition, type TransitionContext,
  type TransitionTrace }
  from './transition';
import type { World } from './world';

// A bounded extraordinary act is not submitted as Kyr source. It selects a form installed by the domain and fills
// only its grounded roles and check. The form owns every guard and effect, so this is no fact-writing endpoint.
export interface AdjudicationProposal {
  form: string;
  author: string;
  actor: string;
  target?: string;
  intent: string;
  reason: string;
  check: { skill: string; difficulty: string };
}

// Physical and social admission stay distinct so a DM can be told which kind of claim the simulation cannot support.
// Both are trusted predicates from installed material. Likewise, outcome steps are installed rather than supplied by
// the caller; a domain may expose a small catalogue such as distract, force-a-door or improvise-a-tool.
export interface AdjudicationForm {
  id: string;
  name: string;
  actorType: string;
  targetType?: string;
  skills: readonly string[];
  difficulties: readonly string[];
  takes?: Takes;
  physical: Predicate;
  social: Predicate;
  success: readonly Step[];
  failure: readonly Step[];
}

export interface AdjudicationPolicy {
  forms: readonly AdjudicationForm[];
  authorizes: (world: World, author: string, actor: string) => boolean;
  // Capabilities have native effects outside World facts. None is available unless the host explicitly allows it.
  capabilities?: readonly string[];
  // Defence in depth for trusted forms. History and dice are not World relations at all; identity/death relations
  // differ by domain and are named here by the installing host.
  protectedRelations?: readonly string[];
}

export interface PreparedAdjudication {
  proposal: Readonly<AdjudicationProposal>;
  transition: Transition;
  invocation: Invocation;
  world: string;
}

export interface AdjudicationResult {
  proposal: Readonly<AdjudicationProposal>;
  world: World;
  trace: TransitionTrace;
}

export class Adjudications {
  // A prepared act owns its one-shot authority. Cloning its visible terms cannot clone this private slot.
  #plan?: { at: World; terms: PreparedAdjudication };
  readonly proposal: PreparedAdjudication['proposal'];
  readonly transition: Transition;
  readonly invocation: Invocation;
  readonly world: string;
  private constructor(at: World, terms: PreparedAdjudication) {
    this.#plan = { at, terms: structuredClone(terms) };
    this.proposal = terms.proposal;
    this.transition = terms.transition;
    this.invocation = terms.invocation;
    this.world = terms.world;
  }
  // Establish the terms without rolling or changing anything. Resolution may be shown these terms before it happens.
  static prepare(world: World, given: AdjudicationProposal, policy: AdjudicationPolicy): PreparedAdjudication {
    const proposal = this.copy(given), form = policy.forms.find(f => f.id === proposal.form);
    if (!form) { throw new Error(`Unsupported adjudication form ${proposal.form}`); }
    if (!policy.authorizes(world, proposal.author, proposal.actor)) {
      throw new Error(`${proposal.author} has no authority to choose for ${proposal.actor}`);
    }
    if (!form.skills.includes(proposal.check.skill)) {
      throw new Error(`${proposal.check.skill} is not supported by ${form.id}`);
    }
    if (!form.difficulties.includes(proposal.check.difficulty)) {
      throw new Error(`${proposal.check.difficulty} is not supported by ${form.id}`);
    }
    if (!!form.targetType !== !!proposal.target) {
      throw new Error(form.targetType ? `${form.id} requires a target` : `${form.id} takes no target`);
    }
    const binding = this.binding(proposal);
    if (!world.test(form.physical, binding)) { throw new Error(`${form.id}: physical requirements do not hold`); }
    if (!world.test(form.social, binding)) { throw new Error(`${form.id}: social or political requirements do not hold`); }
    this.guard(form, policy);
    const parameters = [{ name: 'actor', type: form.actorType },
      ...form.targetType ? [{ name: 'target', type: form.targetType }] : [],
      { name: 'skill', type: 'capability' }, { name: 'difficulty', type: 'difficulty' }];
    const requires: Predicate = { kind: 'and', left: form.physical, right: form.social };
    const transition: Transition = { id: `adjudicate_${form.id}`, name: form.name, parameters, requires,
      steps: [{ kind: 'choice', means: [
        { label: 'succeeded', when: { kind: 'call', name: 'check', args: ['actor', 'skill', 'difficulty'] },
          steps: [...form.success] },
        { label: 'failed', when: { kind: 'boolean', value: true }, steps: [...form.failure] },
      ] }], ...form.takes ? { takes: form.takes } : {}, source: { form: 'Adjudication', id: form.id } };
    const prepared = { proposal, transition, invocation: { transition: transition.id, args: binding },
      world: world.key() };
    return new Adjudications(world, prepared);
  }

  // Resolve exactly the established terms against the unchanged authoritative world. The check belongs to the host;
  // a proposal contains no result and cannot overwrite one. Transitions supplies plan/admit/commit/emit atomically.
  static resolve(world: World, prepared: PreparedAdjudication, context: TransitionContext): AdjudicationResult {
    if (!(#plan in prepared) || !prepared.#plan) { throw new Error('Unknown or already resolved adjudication'); }
    const plan = prepared.#plan, { terms } = plan;
    if (plan.at !== world || world.key() !== terms.world) { throw new Error('The world changed after adjudication'); }
    if (JSON.stringify(prepared) !== JSON.stringify(terms)) { throw new Error('Adjudication terms changed'); }
    prepared.#plan = undefined;
    const done = Transitions.invoke([terms.transition], world, terms.invocation, context);
    return { proposal: terms.proposal, ...done };
  }

  private static binding(p: Readonly<AdjudicationProposal>): Record<string, string> {
    return { actor: p.actor, ...p.target ? { target: p.target } : {}, skill: p.check.skill,
      difficulty: p.check.difficulty };
  }

  private static copy(p: AdjudicationProposal): Readonly<AdjudicationProposal> {
    const allowed = ['form', 'author', 'actor', 'target', 'intent', 'reason', 'check'];
    if (!p?.check || Object.keys(p).some(k => !allowed.includes(k))
      || Object.keys(p.check).some(k => k !== 'skill' && k !== 'difficulty')) {
      throw new Error('Invalid adjudication fields');
    }
    for (const [field, value] of Object.entries({ form: p.form, author: p.author, actor: p.actor,
      ...p.target !== undefined ? { target: p.target } : {},
      intent: p.intent, reason: p.reason, skill: p.check.skill, difficulty: p.check.difficulty })) {
      if (typeof value !== 'string' || !value.trim() || value.length > (field === 'intent' || field === 'reason' ? 500 : 100)) {
        throw new Error(`Invalid adjudication ${field}`);
      }
    }
    return Object.freeze({ ...p, check: Object.freeze({ ...p.check }) });
  }

  private static guard(form: AdjudicationForm, policy: AdjudicationPolicy): void {
    const capabilities = new Set(policy.capabilities ?? []);
    const protectedRelations = new Set(['dice', 'dead', 'identity', 'history', ...policy.protectedRelations ?? []]);
    this.guardSteps(form, form.success, capabilities, protectedRelations);
    this.guardSteps(form, form.failure, capabilities, protectedRelations);
  }
  private static guardSteps(form: AdjudicationForm, steps: readonly Step[], capabilities: ReadonlySet<string>,
    protectedRelations: ReadonlySet<string>): void {
    for (const step of steps) {
      if (step.kind === 'choice') {
        for (const means of step.means) { this.guardSteps(form, means.steps, capabilities, protectedRelations); }
        continue;
      }
      if (step.kind === 'write') {
        if (protectedRelations.has(step.change.call.name)) {
          throw new Error(`${form.id}: adjudication may not write protected relation ${step.change.call.name}`);
        }
        continue;
      }
      if (!capabilities.has(step.capability)) {
        throw new Error(`${form.id}: adjudication capability ${step.capability} is not allowed`);
      }
      if (Object.values(step.args).some(term => 'roll' in term)) {
        throw new Error(`${form.id}: adjudication capabilities may not prescribe dice`);
      }
    }
  }
}
