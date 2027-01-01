import { Glass, type Cartoon, type Cut, type Hue } from './glass';
import { Lancet } from './lancet';

type Sign = 'moon' | 'star' | 'flower' | 'sun' | 'leaf' | 'wheel';

// A window of rounds, one over another, on small lozenges: in each a thing made of a few cuts. As many as it has room
// for, and the next in the list each time, so that no two windows by each other are alike.
export class Rounds {
  private static readonly signs: readonly Sign[] = ['moon', 'star', 'flower', 'sun', 'leaf', 'wheel'];
  private readonly shape: Lancet;
  private readonly many: number;
  private constructor(high: number, private readonly key: number) {
    this.shape = new Lancet(high); this.many = Math.max(1, Math.round((high - 0.55) / 0.82));
  }
  static of(high: number, key: number): Cartoon {
    const own = new Rounds(high, key);
    return (x, y) => own.at(x, y);
  }
  private at(x: number, y: number): Cut {
    const { shape, key, many } = this, edge = shape.edge(x, y);
    if (edge) { return edge; }
    const tall = (shape.high - 0.62) / many, i = Math.max(0, Math.min(many - 1, Math.floor((y - 0.09) / tall)));
    const up = y - 0.09 - (i + 0.5) * tall, far = Math.hypot(x, up), id = 20000 + key * 1000 + i * 100;
    if (far < 0.385) { return this.round(x, up, [far, id, i]); }
    const shift = 0.16 * Glass.grain(x * 6, y * 6), other = 0.16 * Glass.grain(x * 6, y * 6, 3);
    const p = Math.floor((x * 1.25 + y) / 0.15 + shift), q = Math.floor((y - x * 1.25) / 0.15 + other), odd = (p + q + key) % 2 !== 0;
    return Glass.cut(70000 + key * 5000 + p * 97 + q, odd ? ['ruby', 'garnet', 'ruby'] : ['deep', 'cobalt', 'deep', 'murrey'], 0.8);
  }
  private round(x: number, y: number, [far, id, i]: readonly [number, number, number]): Cut {
    const turn = Math.atan2(y, x) / (2 * Math.PI) + 0.5;
    if (far > 0.335) {
      const n = Math.floor(turn * 20);
      return n % 2 ? { id: id + n, light: Glass.hues.horn, tone: 0.14 + 0.16 * Glass.hand(id + n, 8) } : Glass.cut(id + n, ['ruby', 'garnet'], 0.7);
    }
    const sign = Rounds.signs[(this.key + i) % 6]!;
    return this.sign(sign, [x, y, far], id + 40) ?? Glass.cut(id + 30 + Math.floor(turn * 9 + Glass.hand(i, 5)), sign === 'leaf' || sign === 'flower'
      ? ['ruby', 'garnet', 'ruby'] : ['cobalt', 'cobalt', 'azure', 'deep']);
  }
  private sign(sign: Sign, [x, y, far]: readonly [number, number, number], id: number): Cut | undefined {
    const turn = Math.atan2(y, x) / (2 * Math.PI) + 0.5, pale = (n: number, hues: readonly Hue[], much = 0.85): Cut => Glass.cut(id + n, hues, much);
    switch (sign) {
      case 'moon':
        if (Glass.facet(x, y, [9, 0.2]) > 0.225) { return undefined; }
        return Glass.facet(x - 0.11, y - 0.04, [8, 0.5]) < 0.17 ? Glass.cut(id + 20, ['deep', 'night']) : pale(Math.floor(turn * 7), ['white', 'horn', 'sky']);
      case 'star': {
        const t = turn * 6, off = Math.abs(t - Math.round(t)) * 2;
        return far * (1 + 1.5 * off) < 0.27 ? pale(Math.floor(turn * 12), ['white', 'sky', 'horn']) : undefined;
      }
      case 'sun':
        if (Glass.facet(x, y, [8, 0.3]) < 0.12) { return pale(20 + (x > 0 ? 1 : 0), ['horn', 'gold']); }
        return far * (1 + 0.9 * Math.abs(turn * 9 % 1 - 0.5)) < 0.27 ? pale(Math.floor(turn * 9), ['gold', 'amber']) : undefined;
      case 'flower':
        if (Glass.facet(x, y, [6, 0]) < 0.07) { return pale(20, ['gold']); }
        return far < 0.16 + 0.11 * Math.abs(Math.sin(turn * 5 * Math.PI)) ? pale(Math.floor(turn * 5), ['white', 'sky', 'white'], 0.7) : undefined;
      case 'leaf': {
        const wide = 0.16 * Math.sin(Math.PI * Math.min(1, Math.max(0, (y + 0.27) / 0.54))) ** 0.8;
        return Math.abs(x) < wide ? pale((x > 0 ? 8 : 0) + Math.floor((y + 0.27 - Math.abs(x) * 0.6) / 0.14), ['leaf', 'green', 'leaf', 'gold']) : undefined;
      }
      default:
        if (Math.abs(far - 0.22) < 0.05) { return pale(Math.floor(turn * 8), ['gold', 'amber', 'horn'], 0.7); }
        return far < 0.06 || Math.abs(turn * 8 % 1 - 0.5) < 0.1 && far < 0.2 ? pale(20 + (far < 0.06 ? 9 : Math.floor(turn * 8)), ['amber', 'gold'], 0.7) : undefined;
    }
  }
}
