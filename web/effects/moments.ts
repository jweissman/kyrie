import type { Effect, Moment } from './effect-types';

// The moments of an effect, a line of plain values each: how long it takes, how large and how strong the effect is from
// its start to its end, and whether it is on its way (DR-688). A brazier only lingers, and is given none.
export const moments: Readonly<Record<string, Moment>> = {
  gather: { seconds: 0.7, size: [0.3, 1], strong: [0, 1] },
  go: { seconds: 0.6, size: [1, 1], strong: [1, 1], goes: true },
  land: { seconds: 0.4, size: [1, 1.5], strong: [1, 0.95] },
  linger: { seconds: 2.5, size: [1.5, 1.5], strong: [0.95, 0.95] },
  // Of a bolt: it breaks where it lands, widening as it goes out.
  breaks: { seconds: 0.36, size: [0.3, 1], strong: [0.9, 0] },
  // Of dust out of a coat: out at once, and then it thins.
  puffs: { seconds: 0.5, size: [0.3, 1], strong: [1, 0] },
  fade: { seconds: 1.4, size: [1.5, 1.7], strong: [0.95, 0] },
};

export class EffectMoments {
  // Of whatever is gathered, goes where it is sent, and burns there for a while.
  private static readonly whole = ['gather', 'go', 'land', 'linger', 'fade'];
  // An effect so long after it began, or none before it or once it is over. to: where it goes.
  static at(effect: Effect, since: number, to = effect.at,
    through: readonly string[] = EffectMoments.whole): Effect | undefined {
    let [left, gone] = [since, false];
    for (const name of since < 0 ? [] : through) {
      const { seconds, size, strong, goes } = moments[name]!, u = Math.min(1, left / seconds);
      if (left < seconds) {
        const [x, y] = effect.at, way = goes ? u : Number(gone), eased = u * u * (3 - 2 * u);
        return { ...effect, at: [x + (to[0] - x) * way, y + (to[1] - y) * way],
          size: effect.size * (size[0] + (size[1] - size[0]) * eased),
          strong: strong[0] + (strong[1] - strong[0]) * eased };
      }
      left -= seconds; gone ||= !!goes;
    }
    return undefined;
  }
}
