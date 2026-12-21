import type { PlayerSnapshot } from './player-view';
import type { Tally } from './action-feedback';

export class FeedbackResources {
  static changed(before: PlayerSnapshot, after: PlayerSnapshot): Tally[] {
    return [...new Set([...(before.resources ?? []).map(r => r.id),
      ...(after.resources ?? []).map(r => r.id)])]
      .flatMap(id => {
        const a = before.resources?.find(r => r.id === id), b = after.resources?.find(r => r.id === id);
        return (a?.amount ?? 0) === (b?.amount ?? 0) ? [] :
          [{ name: a?.name ?? b?.name ?? id, from: a?.amount ?? 0, to: b?.amount ?? 0 }];
      });
  }
}
