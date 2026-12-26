import { z } from 'zod';
import { createHash } from 'node:crypto';
import { Runner, type Said } from '../runner';
import { NodeBundleSource } from '../../campaign/node-bundle-source';
import { AwaitedStagings } from '../../campaign/awaited-stagings';
import { PlaySituation } from './play-situation';
import type { StoredSession } from './session-repository';

export interface TableState { stored: StoredSession; runner: Runner; current: Said }
export type Proposal = Awaited<ReturnType<typeof PlayAdjudication.prepare>>['terms'];

export class PlayAdjudication {
  static readonly proposal = z.object({
    sessionId: z.string().min(1).max(64), expectedRevision: z.number().int().nonnegative(),
    actor: z.literal('party'), target: z.literal('longman__folk'), form: z.literal('stand_surety'),
    intent: z.string().trim().min(1).max(300), reason: z.string().trim().min(1).max(300),
  }).strict();
  static readonly resolution = this.proposal.extend({
    requestId: z.string().min(1).max(100), proposalId: z.string().length(64),
  });
  // The extension has no initial effects. Ask for its grounded action on a private copy, without executing
  // it. A declined offer leaves neither an action nor a die draw in the player's campaign.
  static async prepare(live: TableState, input: unknown) {
    const proposal = this.proposal.parse(input), { stored, current, runner } = live;
    const { session } = runner, revision = stored.receipts.at(-1)?.revisionAfter ?? 0;
    if (proposal.expectedRevision !== revision) { throw new Error('Revision conflict'); }
    // A fall, a death and a system shock are the dice's alone: nothing is adjudicated while anyone lies fallen.
    const { campaign } = session;
    if (campaign.partyIds.some(id => campaign.creatureStore.get(id).state.hp <= 0)) {
      throw new Error('No adjudication while anyone in the company has fallen');
    }
    if (!stored.setup || session.acting || stored.receipts.some(r => r.adjudication)) {
      throw new Error('Requires an unused Merrow relief situation between commands');
    }
    const offered = runner.choices(current);
    const ordinary = offered.find(a => a.label === proposal.intent || (a.does ?? a.id) === proposal.intent);
    if (ordinary) { throw new Error('Use ordinary command ' + (ordinary.does ?? ordinary.id)); }
    const source = NodeBundleSource.shared, copy = session.copy().extend(new AwaitedStagings(source));
    await copy.campaign.install({ id: 'bond', under: 'longman',
      bundle: source.resolve(PlaySituation.root + 'bond.json') }, source);
    const next = new Runner(copy, current.turn), observation = next.said();
    const actionId = 'longman__stand_surety(party,longman__green)';
    const action = next.choices(observation).find(a => (a.does ?? a.id) === actionId);
    if (!action) {
      throw new Error('The crew must be at the well, heard and willing, before hiring ends. No repeat or existing debt.');
    }
    const terms = { ...proposal, actionId, source: 'the-long-man/relief/bond.kyr', minutes: action.minutes,
      check: { skill: 'persuasion', difficulty: 'dc_fair' }, attempts: 1,
      success: 'The crew works for two hours. Owe them four crowns at the well.',
      failure: 'The crew scorns the offer. No second attempt. Ordinary offers remain subject to the clock.' };
    const proposalId = createHash('sha256').update(JSON.stringify([stored.manifest.build, stored.manifest.moduleDigest,
      terms, stored.receipts.at(-1)?.digest])).digest('hex');
    return { terms, proposalId, staged: { stored, runner: next, current: observation } };
  }
}
