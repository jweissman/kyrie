import type { World } from 'kyr-lang';
import { CampaignTick } from '../../src/campaign/campaign-tick';

// What one watch's rules did: those that fired, in their order, each with what it changed; and all that stood after.
export interface Watch { fired: string[]; stood: string[] }
// The watches whose rules settled while something was done, whoever asked them (CampaignTick's own hooks).
export class Watches {
  static async kept(work: () => unknown): Promise<Watch[]> {
    const { witness, ruled } = CampaignTick, watches: Watch[] = [];
    let fired: string[] = [];
    CampaignTick.witness = (rule, changes) => { fired.push(`${rule}: ${changes.join('; ')}`); };
    CampaignTick.ruled = world => { watches.push({ fired, stood: this.stood(world) }); fired = []; };
    try { await work(); } finally { CampaignTick.witness = witness; CampaignTick.ruled = ruled; }
    return watches;
  }
  private static stood({ view: { relations, measures } }: World): string[] {
    return [...relations.map(r => `${r.name}(${r.args.join(',')})`),
      ...measures.map(m => `${m.call.name}(${m.call.args.join(',')}) = ${m.value}`)].sort();
  }
}
