import type { Campaign } from '../campaign/campaign';
import type { CampaignEvent } from '../record/command-event';
import { ModuleWriter } from 'kyr-lang';

// What an act changed of the world beyond time and position (the event's own changes, as the engine diffs them), and
// whether what it made of a relationship or a fact still holds when the company comes back where it was made: the
// experience measures' payoff (the owner, 15 November). Instruments only: nothing here is said to a player.
export class RunnerPayoff {
  // Not where the company is, nor the clock, nor what it has seen and been to: those change with any step.
  private static readonly motion =
    /^[+-] (at|stoodAt|been|visited|seen|searched|noticed|clock|elapsed|minute|hour|day|time|turn)\(/;
  // A bond or a standing (grateful, friend, tolerates, trusts…) or a fact learned.
  private static readonly bond = /^\+ (grateful|friend|befriended|bond|tolerates|trusts|likes|owes|indebted|knows)\(/;
  private readonly made = new Map<string, string[]>();
  // And not the bookkeeping of what was said and carried, nor the world's own ticking elsewhere (prices, larders):
  // a change counts where it touches the company or what the act was done to.
  private static readonly kept = new RegExp(`^[+-] (\\w+__)*(${['receipt\\(', 'heard_', 'toldBy', 'readIn', 'writtenIn',
    'learnedFrom', 'carried', 'goodsPrice', 'larder', 'wages', 'lingered', 'arrivedAt', 'tookWay', 'addressed', 'acquainted', 'tried',
    'enteredFrom', 'wentBack', 'greeted', '\\w*answered', '\\w*asked', '\\w*noted',
    // What a member could be taught, every ability at once as the experience comes: 68 of them after one act, from
    // breathe_fire to bleat, read as the act's doing (cold play 3, CL-15); a lesson is offered by whoever teaches it.
    'canTrain',
    // And what would mend one hurt or fallen, every remedy and cure at once (CL-10: a mage fallen alone, 19 of 29).
    'relieves', 'treatable'].join('|')})`);
  static changed(event: CampaignEvent, act = ''): string[] {
    const touched = [/\bparty\b/, /_member_/, ...(/\((.*)\)/.exec(act)?.[1]?.split(',') ?? []).map(a => a.trim())
      .filter(a => a && !/^(party|region__member_)/.test(a)).map(a => new RegExp(`\\b${RegExp.escape(a)}\\b`))];
    return event.changes.filter(c => !this.motion.test(c) && !this.kept.test(c) && touched.some(r => r.test(c)));
  }
  // An act's changes, kept against the place they were made at.
  note(place: string, changes: string[]) {
    const bonds = changes.filter(c => RunnerPayoff.bond.test(c));
    if (bonds.length) { this.made.set(place, [...this.made.get(place) ?? [], ...bonds]); }
  }
  // Come back to a place: of what was made there, how much still holds.
  back(campaign: Campaign, place: string): { held: number; of: number } | undefined {
    const made = this.made.get(place);
    if (!made?.length) { return undefined; }
    const held = made.filter(c => {
      const m = /^\+ (\w+)\((.*)\)$/.exec(c);
      return !!m && campaign.world.test(ModuleWriter.call(m[1]!, ...m[2]!.split(/,\s*/)));
    }).length;
    return { held, of: made.length };
  }
}
