import { Glass, type Cartoon, type Cut } from './glass';

// The round window: twelve petals about a small sun, twelve rounds past them, and small cuts wherever there is room. It
// is one from its middle to its rim.
export class Rose implements Cartoon {
  at(across: number, up: number): Cut {
    const x = across * 2, y = up * 2 - 1, r = Math.hypot(x, y), turn = Math.atan2(y, x) / (2 * Math.PI) + 1;
    const spot = turn * 12, n = Math.round(spot) % 12, off = spot - Math.round(spot);
    if (r < 0.2) { return Rose.heart(r, turn, Glass.facet(x, y, [6, 0.4])); }
    if (r > 0.93) {
      const k = Math.floor(turn * 48);
      return k % 2 ? { id: 900 + k, light: Glass.hues.horn, tone: 0.16 } : Glass.cut(900 + k, ['ruby', 'garnet', 'ruby'], 0.75);
    }
    return r > 0.69 ? Rose.rim(r, [n, off], turn) : Rose.petal(r, [n, off]);
  }
  private static heart(r: number, turn: number, facet: number): Cut {
    if (facet < 0.075) { return Glass.cut(1 + Math.floor(turn * 3) % 3, ['white', 'horn'], 0.9); }
    return r < 0.15 ? Glass.cut(10 + Math.floor(turn * 12) % 12, ['gold', 'amber', 'gold'])
      : Glass.cut(30 + Math.floor(turn * 12 + 0.5) % 12, ['ruby', 'garnet']);
  }
  // A petal is of two halves, each in three cuts, and a pale one in its middle; ruby and cobalt by turns.
  private static petal(r: number, [n, off]: readonly [number, number]): Cut {
    const up = (r - 0.2) / 0.49, wide = 0.46 * Math.sin(Math.PI * Math.min(1, 0.16 + up * 0.72)) ** 0.7;
    const id = 100 + n * 20, side = off > 0 ? 1 : 0, a = Math.abs(off);
    if (a > wide || r > 0.665) {
      const by = off > 0 ? n : (n + 11) % 12;
      return Glass.cut(400 + by * 4 + (up > 0.55 ? 1 : 0), ['green', 'murrey', 'deep'], 0.9);
    }
    const bud = Math.abs(up - 0.56) / 0.3 + a / 0.26;
    if (bud < 1) { return Glass.cut(id + 12 + (up > 0.56 ? 1 : 0), n % 2 ? ['gold', 'horn'] : ['sky', 'white'], 0.7); }
    return Glass.cut(id + side * 4 + Math.floor(up * 2.9 + a),
      n % 2 ? ['ruby', 'ruby', 'garnet'] : ['cobalt', 'azure', 'cobalt', 'deep']);
  }
  // The rounds stand over the joints of the petals.
  private static rim(r: number, [n, off]: readonly [number, number], turn: number): Cut {
    const at = off > 0 ? n : (n + 11) % 12, x = (Math.abs(off) - 0.5) * r * Math.PI / 6, y = r - 0.812;
    const far = Math.hypot(x, y), id = 500 + at * 20;
    if (far < 0.048) { return Glass.cut(id, ['white', 'horn', 'sky'], 0.8); }
    if (far < 0.105) {
      const k = Math.floor((Math.atan2(y, off > 0 ? x : -x) / Math.PI + 1) * 3);
      return Glass.cut(id + 1 + k, at % 2 ? ['ruby', 'garnet'] : ['azure', 'cobalt']);
    }
    return Glass.cut(800 + Math.floor(turn * 36) % 36 + (y > 0 ? 40 : 0), ['deep', 'cobalt', 'deep', 'murrey'], 0.85);
  }
}
