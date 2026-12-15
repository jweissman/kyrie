import type { Campaign } from '../campaign/campaign';
import type { Candidate } from './promotion';
import { EntityIndex, type Change } from 'kyr-lang';
import type { Promoted } from './glance-types';
import { PlayerFrame, type FrameRow } from './player-frame';
import { Knowing } from './knowing';
import type { AimLead } from './aim-lead';
import type { Stand } from './stand';
import { CompanyRecall } from './company-recall';
import { KnownWays } from './known-ways';

// A demand on the aim's way (OR-5903): someone here who does not let the company be, and could be fought (a band
// holding a road, as the page reckons a threat: ArrivalAttention), and an act offered here that would have them let
// it be (its success asserts that they tolerate the one who does it: a toll paid, the sergeant talked round). Where
// the aim's way goes on from here past them, meeting the demand is the step, not the way on: on s0 the road south to
// Thackrow had been gold past the deserters' bar at the s3–s4 way, charted as "Open the map", and the map opened over
// it had marked nothing, so that a life following the gold was left to the fight, which wiped it.
// Inferred from what the acts do, never from a module's name for them: any keeper whose standing an act changes. The
// sure act before the one on a check (the toll before the talk); and where nothing offered would meet it (the purse
// short, the talk spent), the bar is said, and no way on past it is gold. Not where the aim is about them (its step
// names them), nor where the aim's way is back the way the company came (a retreat): turning back is
// never running the bar.
export class AimDemand {
  // acting: the offered acts that act on the lead's step (AimContinuity.acting), where none is gold yet. The step,
  // or, where nothing here would meet the demand, what is said and the way on that is no step. Whether a demand holds
  // the aim is the world's (stands); which row meets it, or is the way on it holds, the glance's.
  // held: whether a demand holds the aim here, the world's (stands, as AimStand reads it).
  static of(campaign: Campaign, at: { acts: Promoted[]; cands: Candidate[]; acting: Candidate[];
    held: ReturnType<typeof AimDemand.stands> }): { step: Candidate } | { said: string; on: string } | undefined {
    const { acts, cands, held } = at;
    const on = this.going(acts, cands, at.acting);
    if (!held || !on) { return undefined; }
    const frame = PlayerFrame.of(campaign);
    const meets = cands.filter(c => !c.held && this.meets(frame.row(c.command ?? c.choice), held.keepers));
    const sure = meets.filter(c => !c.barred).toSorted((a, b) => this.chance(frame, a) - this.chance(frame, b))[0];
    if (sure) { return { step: sure }; }
    return held.said ? { said: held.said, on: on.choice } : undefined;
  }
  // Whether a demand holds the aim where the company stands, as the world has it (the lead's ruling on OR-8741, 19
  // December: the lead's step is the aim's way): someone here who could be fought and does not let the company be,
  // whose standing some act of the world's changes, and the lead's step leaving this place, by a known way not back
  // the way the company came. Where the step is here (the drain, where what the aim waits on is taught), nothing holds
  // it. said: where no act the company can take now would meet it.
  static stands(campaign: Campaign, stand: Stand, lead: AimLead): { keepers: string[]; said?: string } | undefined {
    const frame = PlayerFrame.of(campaign), here = stand.here;
    const keepers = this.keepers(campaign, frame).filter(g => !lead.next.includes(g) && this.demands(campaign, g));
    const step = new Set(lead.next.map(id => CompanyRecall.where(campaign, id) ?? id));
    if (!keepers.length || step.has(here)) { return undefined; }
    const first = KnownWays.first(campaign, here, id => id !== here && step.has(id), { able: true });
    if (first && first === CompanyRecall.of(campaign).came) { return undefined; }
    if (frame.rows.some(r => this.meets(r, keepers))) { return { keepers }; }
    const byId = EntityIndex.of(campaign.module.entities).byId;
    const who = (byId.get(keepers[0]!)?.name ?? keepers[0]!).split(', ')[0];
    return { keepers, said: `The way on is held by ${who}, and nothing here would let you past now.` };
  }
  // The aim's way on from here, as the glance leads it: a way or a journey gold, not back the way the company came.
  private static going(acts: Promoted[], cands: Candidate[], acting: Candidate[]): { choice: string } | undefined {
    const gold = acts.find(a => a.continues);
    const c = gold ? cands.find(x => x.choice === gold.choice) : acting.find(x => this.way(x));
    return c && this.way(c) && !c.whys.includes('retreat') ? c : undefined;
  }
  private static way(c: Candidate): boolean { return !!c.exit || c.kind === 'travel' || c.choice.startsWith('travel:'); }
  // Who here could be fought and does not let the company be (ArrivalAttention.threats).
  static keepers(campaign: Campaign, frame: PlayerFrame): string[] {
    return [...new Set(frame.rows.filter(r => /^attack\(/.test(r.choice.id)).map(r => r.action.bindings?.opponent ?? '')
      .filter(g => g && !Knowing.tolerates(campaign, g)))];
  }
  // Whether any act of the world's would have them tolerate whoever does it, offered here or not.
  private static demands(campaign: Campaign, keeper: string): boolean {
    return campaign.module.actions.some(a => this.tolerated(a.success ?? [], [keeper]));
  }
  // Whether an act's success has one of them tolerate the company.
  private static meets(row: FrameRow | undefined, keepers: string[]): boolean {
    return !!row && this.tolerated(row.action.success ?? [], keepers);
  }
  private static tolerated(success: readonly Change[], keepers: string[]): boolean {
    return success.some(c => c.kind === 'assert' && c.call.name.replace(/^.*__/, '') === 'tolerates'
      && keepers.includes(c.call.args[0] ?? ''));
  }
  // A sure act before one on a check.
  private static chance(frame: PlayerFrame, c: Candidate): number {
    return frame.row(c.command ?? c.choice)?.action.resolve ? 1 : 0;
  }
}
