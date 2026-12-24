// How likely each harm of a blow is: the index is the harm, the value its chance. Read where a fight is reckoned by
// chance and not by its dice at their worst (Peril, HeavyBlow).
export type Spread = number[];
export class Spreads {
  static at(harm: number): Spread { const s: Spread = []; Spreads.put(s, harm, 1); return s; }
  static put(spread: Spread, harm: number, p: number): void {
    const h = Math.max(0, Math.round(harm));
    for (let i = spread.length; i <= h; i++) { spread.push(0); }
    spread[h] = spread[h]! + p;
  }
  // Two blows' harms together.
  static add(a: Spread, b: Spread): Spread {
    const out: Spread = new Array<number>(a.length + b.length - 1).fill(0);
    for (let i = 0; i < a.length; i++) {
      if (!a[i]) { continue; }
      for (let j = 0; j < b.length; j++) { out[i + j] = out[i + j]! + a[i]! * b[j]!; }
    }
    return out;
  }
  // A blow that lands so often (hits), each harm from least to most as likely as another.
  static even(hits: number, least: number, most: number): Spread {
    const spread: Spread = [1 - hits], each = hits / Math.max(1, most - least + 1);
    for (let h = least; h <= most; h++) { Spreads.put(spread, h, each); }
    return spread;
  }
  static atLeast(spread: Spread, harm: number): number {
    return spread.slice(Math.max(0, harm)).reduce((n, p) => n + p, 0);
  }
}
