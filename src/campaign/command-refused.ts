import type { ActionIdentity, Predicate, World } from 'kyr-lang';
import type { CampaignView } from '../campaign-view';

// OR-10218. An act can have fallen off the offer since its row was drawn. Keep the failed requirement
// and the declaration it belonged to before the world changes again. A missing public key alone is
// insufficient to infer any particular failed requirement.
type Reason = { kind: 'requires'; unmet: Predicate } | { kind: 'not-offered' } | { kind: 'ended' };
export class CommandRefused extends Error {
  readonly kind = 'unavailable';
  private constructor(readonly action: string, readonly at: 'command' | 'campaign action',
    readonly reason: Reason, readonly act?: ActionIdentity) {
    super(`Unavailable ${at}: ${action}`);
    this.name = 'CommandRefused';
  }
  static of(campaign: CampaignView, id: string, at: 'command' | 'campaign action'): CommandRefused {
    if (!campaign.running) { return new CommandRefused(id, at, { kind: 'ended' }); }
    const op = campaign.operator(id);
    const unmet = op && this.unmet(campaign.world, op.requires);
    return new CommandRefused(id, at, unmet ? { kind: 'requires', unmet: structuredClone(unmet) }
      : { kind: 'not-offered' }, op?.identity && { ...op.identity });
  }
  // A failed conjunct suffices. Keep a disjunction whole, since either branch can make it true.
  private static unmet(world: World, p: Predicate): Predicate | undefined {
    if (p.kind === 'and') { return this.unmet(world, p.left) ?? this.unmet(world, p.right); }
    return world.test(p) ? undefined : p;
  }
}
