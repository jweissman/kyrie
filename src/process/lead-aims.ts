import type { Objective } from 'kyr-lang';
import { ProcessNeeds } from './process-needs';
import type { ProcessSource } from './process-view';

// An aim that says only whom to ask about what was read or seen (askedOf: a lead, HP-01): the first job on the notice
// at the well-post. It stands where the company holds no other, so that something is led to (OR-12910), and gives way
// to any it does hold: one notice read on the drove road had made seven aims of one weight (the owner, 18 November).
export class LeadAims {
  static yielded(campaign: ProcessSource, aims: readonly Objective[], held = aims): readonly Objective[] {
    const firm = aims.filter(o => !this.is(campaign, o));
    return firm.length < aims.length && held.some(o => !this.is(campaign, o)) ? firm : aims;
  }
  private static is(campaign: ProcessSource, o: Objective): boolean {
    const w = campaign.world;
    if (!o.toward?.length || !w.relates('askedOf')) { return false; }
    return ProcessNeeds.parts(campaign.module, o.when).some(p => p.kind === 'call' && p.name === 'knows'
      && o.toward!.some(who => w.test({ kind: 'call', name: 'askedOf', args: [p.args[1]!, who] })));
  }
}
