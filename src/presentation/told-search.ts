import { Delta } from 'kyr-lang';
import type { ActConsequence, Thing } from '../record';

// A company searched by whoever took it, or given its things back (belongings.kyr, OR-10876): what went or came is by
// whose each thing was (takenOff). Many at once are told in one clause ("all you were carrying is taken from you"), as
// a list of every torch and candle had buried it; a few by name, as any others are.
type Changed = Parameters<typeof Delta.facts>[0];
export class ToldSearch {
  private static readonly few = 3;
  static of(changed: Changed, left: readonly ActConsequence[]): { parts: string[]; told: ReadonlySet<ActConsequence> } {
    const taken = this.items(changed, '+'), back = this.items(changed, '-');
    const went = this.among(left, 'spent', taken), came = this.among(left, 'acquired', back);
    const gone = went.length > this.few ? went : [], own = came.length > this.few ? came : [];
    // The food that went with it is no meal of theirs (ToldConsequences.goods); the purse's count is the log's.
    const searched = !!taken.size || !!Delta.facts(changed, 'purseHeld').length;
    const food = searched ? left.filter(c => c.kind === 'spent' && 'of' in c && this.food(c.of)) : [];
    return { told: new Set([...gone, ...own, ...food]),
      parts: [...gone.length ? [`all you were carrying is taken from you${food.length ? ', and your food with it' : ''}`]
        : food.length ? ['your food is taken from you'] : [], ...own.length ? ['you have your own things back'] : []] };
  }
  // The company's food, by what is counted.
  static food(of: string): boolean { return /(^|__)rations$/.test(of); }
  private static items(changed: Changed, sign: '+' | '-'): Set<string> {
    return new Set(Delta.facts(changed, 'takenOff', sign).map(args => args[0]!));
  }
  private static among(left: readonly ActConsequence[], kind: Thing['kind'], items: ReadonlySet<string>): Thing[] {
    return left.flatMap(c => c.kind === kind && 'item' in c && items.has(c.item) ? [c] : []);
  }
}
