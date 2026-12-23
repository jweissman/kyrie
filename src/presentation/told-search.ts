import { Delta } from 'kyr-lang';
import type { CampaignView } from '../campaign-view';
import type { CampaignEvent, ActConsequence, Thing } from '../record';

// A company searched by whoever took it, or given its things back (belongings.kyr, OR-10876): what went or came is by
// whose each thing was (takenOff). Many at once are told in one clause ("all you were carrying is taken from you"), as
// a list of every torch and candle had buried it; a few by name, as any others are.
export class ToldSearch {
  private static readonly few = 3;
  static of(campaign: CampaignView, event: CampaignEvent,
    left: readonly ActConsequence[]): { parts: string[]; told: ActConsequence[] } {
    const changed = campaign.changed(event), taken = this.items(changed, '+'), back = this.items(changed, '-');
    const went = this.among(left, 'spent', taken), came = this.among(left, 'acquired', back);
    const gone = went.length > this.few ? went : [], own = came.length > this.few ? came : [];
    // The food that went with it is no meal of theirs (ToldConsequences.eaten); the purse's count is the log's.
    const searched = !!taken.size || !!Delta.facts(changed, 'pursed').length;
    const food = searched ? left.filter(c => c.kind === 'spent' && 'of' in c && /(^|__)rations$/.test(c.of)) : [];
    return { told: [...gone, ...own, ...food],
      parts: [...gone.length ? [`all you were carrying is taken from you${food.length ? ', and your food with it' : ''}`]
        : food.length ? ['your food is taken from you'] : [], ...own.length ? ['you have your own things back'] : []] };
  }
  private static items(changed: Parameters<typeof Delta.facts>[0], sign: '+' | '-'): Set<string> {
    return new Set(Delta.facts(changed, 'takenOff', sign).map(args => args[0]!));
  }
  private static among(left: readonly ActConsequence[], kind: Thing['kind'], items: ReadonlySet<string>): Thing[] {
    return left.flatMap(c => c.kind === kind && 'item' in c && items.has(c.item) ? [c] : []);
  }
}
