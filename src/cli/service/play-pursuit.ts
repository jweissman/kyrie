import type { Said } from '../runner';
import type { ServiceReceipt } from './session-repository';
import type { PolicyName } from '../../autoplay/player';

interface Turn { id: string; type?: string }
// Where pursue hands back to the player (DR-469): what a receipt holds that the player should meet in the moment,
// rather than read about in a summary. Moving alone never stops it.
export class PlayPursuit {
  // The lab's walkers a DM may set going on a live session: every temper but the gold one, which follows its aim
  // outside the command path.
  static readonly walkers: PolicyName[] = ['wander', 'intent', 'fight', 'investigate', 'care', 'expedition', 'deviate',
    'follow', 'silver', 'mixed'];
  private static readonly kinds: Record<string, string> = {
    learned: 'discovery', opened: 'discovery', acquired: 'discovery', aim: 'discovery', 'gone-off': 'discovery',
    spent: 'expense', condition: 'condition', health: 'harm', experience: 'growth', level: 'growth',
    'level-ready': 'growth', 'fight-ended': 'fight', changed: 'change',
  };
  static stop(receipt: Partial<ServiceReceipt>, observation: Partial<Said>): string | undefined {
    if (receipt.kind === 'fight' || observation.moment === 'fight') { return 'fight'; }
    if (observation.end || observation.ending) { return 'ended'; }
    if (receipt.checks?.length) { return 'risk'; }
    if (receipt.dialogue?.length || receipt.kind === 'continuation' || this.talking(receipt, observation)) {
      return 'conversation';
    }
    if (receipt.outcome === 'failure' || receipt.outcome === 'undone') { return 'setback'; }
    const kinds = (receipt.consequences ?? []).map(c => (c as { kind?: string }).kind ?? '');
    return kinds.map(k => this.kinds[k]).find(Boolean);
  }
  // A talk begun: its receipt is bare, but the page now offers topics, and a leave-taking or the talk's own turns.
  private static talking(receipt: Partial<ServiceReceipt>, observation: Partial<Said>): boolean {
    const offer = (observation as { offer?: { primary?: Turn[]; rest?: Turn[] } }).offer;
    return /^(talk_to|greet|address)/.test((receipt.act as { declaration?: string } | undefined)?.declaration ?? '')
      || [...offer?.primary ?? [], ...offer?.rest ?? []].some(r => r.id.startsWith('take_leave(')
        || r.type === 'talk' && /^focus:(?:place$|page:)/.test(r.id));
  }
}
