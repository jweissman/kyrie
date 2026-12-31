import type { Filling, Rule } from '../presentation/grouping-types';
import { Sellers } from '../process';
import { Counted } from '../counted';

// How what a town does for a company is worded, each with its coin: a thing sold, food, a bed, a healing, somebody
// raised. alone: as it is said where it is led to for itself and stands alone, a row of the page and not of its
// seller's trade (Served).
export class ServiceRows {
  // So many of a kind off a seller's shelf, in words, and at what each of them costs.
  static lights({ b, context: { names } }: Filling): string {
    const noun = (names.get(b.form ?? '') ?? '').replace(/^(an?|the) /i, '').toLowerCase();
    return Counted.many(Number(names.get(b.lot ?? '') ?? 0), noun);
  }
  static lightsfee({ b, context: { world, prices, names } }: Filling): string {
    const lot = world ? Sellers.shelf(world, b.seller ?? '', b.form ?? '').slice(0, Number(names.get(b.lot ?? '') ?? 0)) : [];
    return String(lot.reduce((sum, item) => sum + (prices.get(item) ?? 0), 0));
  }
  static readonly rules: Record<string, Rule> = {
    buy_item: { slot: 'target', param: 'merchant', path: ['Buy', '{find} — {price} coin', 'for {recipient}{versus}'],
      also: { param: 'find', path: ['Buy from {merchant} — {price} coin', 'for {recipient}'],
        yours: ['Buy from {merchant} — {price} coin', ''] },
      alone: 'Buy {find} from {merchant} · {price} coin' },
    buy_goods: { slot: 'target', param: 'seller', path: ['Buy', 'A {goods} — {goodsfee} coin'],
      alone: 'Buy one {goods} from {seller} · {goodsfee} coin' },
    buy_lot: { slot: 'target', param: 'seller', path: ['Buy', '{lot} rations — {lotfee} coin'],
      alone: 'Buy {lot} rations from {seller} · {lotfee} coin' },
    buy_lights: { slot: 'target', param: 'seller', path: ['Buy', '{lights} — {lightsfee} coin'],
      alone: 'Buy {lights} from {seller} · {lightsfee} coin' },
    take_lodging: { slot: 'target', param: 'host', path: ['Take {service} — {fee} coin'],
      alone: 'Take {service} · {fee} coin' },
    take_healing: { slot: 'target', param: 'healer', path: ['Ask for {service} — {fee} coin'] },
    take_raising: { slot: 'target', param: 'healer', path: ['Ask them to raise {lost} from the dead — {fee} coin'] },
  };
}
