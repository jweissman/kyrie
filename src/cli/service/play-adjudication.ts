import { z } from 'zod';
import { createHash } from 'node:crypto';
import { Runner, type Said } from '../runner';
import { NodeBundleSource } from '../../campaign/node-bundle-source';
import { AwaitedStagings } from '../../campaign/awaited-stagings';
import type { BundleRequest } from '../../campaign/module-bundle';
import type { BundleSource } from '../../campaign/bundle-source';
import { PlaySituation } from './play-situation';
import { PlayRuling, type RulingTerms } from './play-ruling';
import { RulingSource } from './play-ruling-source';
import { RulingVet } from './play-ruling-vet';
import { RulingCheck } from './play-ruling-check';
import type { StoredSession } from './session-repository';

export interface TableState { stored: StoredSession; runner: Runner; current: Said }
const surety = z.object({
  sessionId: z.string().min(1).max(64), expectedRevision: z.number().int().nonnegative(),
  actor: z.literal('party'), target: z.literal('longman__folk'), form: z.literal('stand_surety'),
  intent: z.string().trim().min(1).max(300), reason: z.string().trim().min(1).max(300),
}).strict();
type SuretyTerms = z.infer<typeof surety> & { actionId: string; source: string; minutes?: number; attempts: number;
  check: { skill: string; difficulty: string }; success: string; failure: string };
export type Proposal = SuretyTerms | RulingTerms;

export class PlayAdjudication {
  static readonly proposal = surety;
  static readonly resolution = this.proposal.extend({
    requestId: z.string().min(1).max(100), proposalId: z.string().length(64),
  });
  // The extension has no initial effects. Ask for its grounded action on a private copy, without executing
  // it. A declined offer leaves neither an action nor a die draw in the player's campaign.
  static async prepare(live: TableState, input: unknown) {
    const proposal = this.proposal.parse(input), { stored } = live;
    this.admit(live, proposal);
    if (!stored.setup || stored.receipts.some(r => r.adjudication?.terms.form === 'stand_surety')) {
      throw new Error('Requires an unused Merrow relief situation between commands');
    }
    const actionId = 'longman__stand_surety(party,longman__green)', source = NodeBundleSource.shared;
    const { action, staged } = await this.stage(live, { id: 'bond', under: 'longman',
      bundle: source.resolve(PlaySituation.root + 'bond.json') }, source, actionId);
    if (!action) {
      throw new Error('The crew must be at the well, heard and willing, before hiring ends. No repeat or existing debt.');
    }
    const terms: SuretyTerms = { ...proposal, actionId, source: 'the-long-man/relief/bond.kyr', minutes: action.minutes,
      check: { skill: 'persuasion', difficulty: 'dc_fair' }, attempts: 1,
      success: 'The crew works for two hours. Owe them four crowns at the well.',
      failure: 'The crew scorns the offer. No second attempt. Ordinary offers remain subject to the clock.' };
    return { terms, proposalId: this.id(stored, terms), staged };
  }
  // A narrator's ruling on an attempt the world does not offer (PlayRuling): written, compiled on a copy, vetted.
  static async prepareRuling(live: TableState, input: unknown) {
    const proposal = PlayRuling.proposal.parse(input), { stored, runner, current } = live;
    this.admit(live, proposal);
    const { campaign } = runner.session, at = current.at ?? '', host = at.split('__')[0]!;
    const installed = campaign.installations.find(m => m.id === host && !m.head);
    if (!at.includes('__') || !installed) { throw new Error('Rulings are made only in an adventure\'s own places'); }
    const check = RulingCheck.read(proposal, { entities: campaign.module.entities, partyIds: campaign.partyIds,
      creatures: campaign.creatureStore.live, catalog: campaign.catalog, actors: campaign.live, host });
    const { terms, kyr } = PlayRuling.write(proposal, { host, hostName: installed.name, here: at.slice(host.length + 2),
      entities: campaign.module.entities, check }, PlayRuling.library());
    if (campaign.schemas.some(o => o.id === `${host}__ruling_${terms.key}`)) {
      throw new Error(`Already ruled. ${terms.standing ? `A standing act: command ${terms.actionId} where offered`
        : 'The world keeps how that attempt went'}`);
    }
    const source = new RulingSource(terms.key, kyr);
    const { action, staged } = await this.stage(live, { id: `ruling-${terms.key}`, under: host, bundle: source.path },
      source, terms.actionId).catch((error: Error) => { throw new Error(`The ruling does not compile: ${error.message}`); });
    const compiled = staged.runner.session.campaign.schemas.find(o => o.id === `${host}__ruling_${terms.key}`);
    if (!compiled) { throw new Error('The ruling does not compile to one action'); }
    const due = staged.runner.session.campaign.module.rules?.find(r => r.id === `${host}__ruling_${terms.key}_due`);
    if (terms.later && !due) { throw new Error('What comes due does not compile to one rule'); }
    terms.effects = RulingVet.vet(compiled, { host, latch: `_${terms.key}`, checked: !!terms.check,
      goals: RulingVet.goals(campaign.installations), findable: RulingVet.findable(campaign.schemas) },
    due && { effects: due.effects, won: terms.later!.on === 'success' });
    if (!action) { throw new Error('The ruling does not hold here: someone named is away, or a phrase needs what the company has not got'); }
    return { terms, proposalId: this.id(stored, terms), staged };
  }
  // What every adjudication waits for: its revision, the company standing, between commands, and nothing offered.
  private static admit(live: TableState, proposal: { expectedRevision: number; intent: string; label?: string }) {
    const { stored, current, runner } = live, { session } = runner;
    const revision = stored.receipts.at(-1)?.revisionAfter ?? 0;
    if (proposal.expectedRevision !== revision) { throw new Error('Revision conflict'); }
    // A fall, a death and a system shock are the dice's alone: nothing is adjudicated while anyone lies fallen.
    const { campaign } = session;
    if (campaign.partyIds.some(id => campaign.creatureStore.get(id).state.hp <= 0)) {
      throw new Error('No adjudication while anyone in the company has fallen');
    }
    if (session.acting) { throw new Error('Adjudicate between commands, never in a fight'); }
    const asked = [proposal.intent, proposal.label].filter(Boolean).map(s => s!.toLowerCase());
    const ordinary = runner.choices(current).find(a => asked.includes(a.label.toLowerCase())
      || asked.includes((a.does ?? a.id).toLowerCase()));
    if (ordinary) { throw new Error('Use ordinary command ' + (ordinary.does ?? ordinary.id)); }
  }
  private static async stage(live: TableState, request: BundleRequest, source: BundleSource, actionId: string) {
    const { session } = live.runner, copy = session.copy().extend(new AwaitedStagings(NodeBundleSource.shared));
    await copy.campaign.install(request, source);
    const runner = new Runner(copy, live.current.turn), observation = runner.said();
    const action = runner.choices(observation).find(a => (a.does ?? a.id) === actionId);
    return { action, staged: { stored: live.stored, runner, current: observation } };
  }
  private static id(stored: StoredSession, terms: Proposal): string {
    return createHash('sha256').update(JSON.stringify([stored.manifest.build, stored.manifest.moduleDigest,
      terms, stored.receipts.at(-1)?.digest])).digest('hex');
  }
}
