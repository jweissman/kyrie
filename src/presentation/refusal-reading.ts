import type { CampaignView } from '../campaign-view';
import { type Operator, type Predicate, ModuleWriter, ObservationText, SaidOut } from 'kyr-lang';
import type { PublicChoice } from './action-presentation';
import { PlayerView } from './player-view';
import { PlayerRevision } from './player-revision';
import { RefusalReasons } from '../process';
import { CompanySenses } from './company-senses';
// A full company's offer, read beside a refused service (Withheld reads both from here).
export { FullReading } from './full-reading';

// A service someone will not give the company: a bed, a cure, goods. What it is, and who refuses.
// reason: why, in the world's terms, where whatever set the refusal taught it and the company knows it (OR-9899).
// soured: that reason is what they have against the like of the company, and does not say that they refuse (OR-14240).
export interface Refused { choice: PublicChoice; action: Operator; host: string; reason?: string; soured?: true }

// What is refused the company here, read as CoinReading reads what it cannot afford: the same legal commands grounded
// once in a world where no one refuses it, keeping those that open there and not here. A refused service had simply
// gone from the page, and nothing said why (the Book of Faces' gate 4, BOF-15; Skeel's Mother Jago).
export class RefusalReading {
  // Who an act asks not to be refusing: not refusesService(host, actor), written there or under a name (OR-11556).
  private static asked(module: CampaignView['module'], a: Operator): string[] {
    return this.hosts(SaidOut.every(module, a.requires));
  }
  private static hosts(p: Predicate, out: string[] = []): string[] {
    if (p.kind === 'not' && p.value.kind === 'call' && p.value.name === 'refusesService') { out.push(p.value.args[0]!); }
    if (p.kind === 'and' || p.kind === 'or') { this.hosts(p.left, out); this.hosts(p.right, out); }
    return out;
  }
  // The actions someone may refuse, found once for a module's actions (again where they grow), not for every page.
  // And why each one refuses (RefusalReasons), found with them.
  private static readonly gating = new WeakMap<readonly Operator[], { length: number; gated: Set<string>;
    reasons: Map<string, string[]> }>();
  private static gated(module: CampaignView['module']): { gated: Set<string>; reasons: Map<string, string[]> } {
    const actions = module.actions, had = this.gating.get(actions), length = actions.length;
    if (had?.length === length) { return had; }
    const gated = new Set(actions.filter(a => this.asked(module, a).length).map(a => a.id));
    const kept = { length, gated, reasons: RefusalReasons.of(module) };
    this.gating.set(actions, kept);
    return kept;
  }
  // Kept for the player's revision it was read in.
  static read(campaign: CampaignView): Refused[] {
    return PlayerRevision.of(campaign).reading('refused', () => this.refused(campaign));
  }
  private static refused(campaign: CampaignView): Refused[] {
    const world = campaign.world, actor = campaign.playerActor;
    const refusals = actor ? world.related('refusesService').filter(r => r.args[1] === actor) : [];
    const { gated, reasons } = this.gated(campaign.module);
    if (!actor || !refusals.length || !gated.size) { return []; }
    const served = world.apply(refusals.map(r => ({ kind: 'retract' as const,
      call: ModuleWriter.call('refusesService', ...r.args) })));
    const legal = new Set(PlayerRevision.of(campaign).offered.map(a => a.id));
    const refusing = new Set(refusals.map(r => r.args[0]!));
    const opened = campaign.operators.applicable(served, actor, gated).filter(op => !legal.has(op.id));
    // As the page would offer them, each with the one who refuses it.
    const refused = PlayerView.offer(campaign, opened).flatMap(row => {
      const host = this.asked(campaign.module, row.action).find(h => refusing.has(h));
      const reason = host && RefusalReasons.known(world, reasons, host, actor);
      return host ? [{ ...row, host, ...reason ? { reason: ObservationText.render(reason, world),
        ...RefusalReasons.soured(world, host, actor) ? { soured: true as const } : {} } : {} }] : [];
    });
    return refused;
  }
  // Why it cannot be had, in the world's terms where the company knows them (OR-9899: Myriil's store had said only
  // "Myriil will not serve you" while the journal said why): a fact taught by whatever set the refusal, known; else
  // "Mother Jago will not serve you." Where they have soured on the like of the company, the reason is only what
  // they have against it, and that they refuse goes first: "Ziven keeps a drawer of unpaid notes, and every one has a
  // crest on it." had stood alone over a counter shut from end to end, and nobody read it for the reason (OR-14240).
  static why(campaign: CampaignView, r: Refused): string {
    if (r.reason && !r.soured) { return r.reason; }
    // By the name they go by, not with what they are ("Joan", not "Joan, the landlady of the Bell").
    const name = CompanySenses.label(campaign, r.host);
    return `${name.charAt(0).toUpperCase()}${name.slice(1)} will not serve you.${r.reason ? ` ${r.reason}` : ''}`;
  }
}
