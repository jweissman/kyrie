import type { CampaignView } from '../campaign-view';
import type { Objective } from 'kyr-lang';
import { Outmatched } from './outmatched';

// Which of a contested opening's aims leads (its drama is followed without being taken up): the first it holds, but
// one whose fight the company reckons beyond it (Outmatched.outmatches: grave or deadly) where a later aim it holds is
// not (the mill's yard, Morrow beyond a thief and a mage with Wenna and Aled beside them: the gold had led nowhere
// there, and the ford road out was the walk-out OR-8022 gated; the wheel-slot, at its cost, leads instead). Reckoned
// only where the opening holds more than one aim at once, which its author wrote to be the choice.
export class ContestedLead {
  static followed(campaign: CampaignView, held: Objective[]): Objective | undefined {
    if (held.length < 2) { return held[0]; }
    return held.find(o => !Outmatched.outmatches(campaign, o)) ?? held[0];
  }
}
