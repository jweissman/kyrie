import type { Rule } from '../presentation/grouping-types';

// How what a town does for a company is worded, each with its coin: a thing sold, food, a bed, a healing, somebody
// raised. alone: as it is said where it is led to for itself and stands alone, a row of the page and not of its
// seller's trade (Served).
export class ServiceRows {
  static readonly rules: Record<string, Rule> = {
    buy_item: { slot: 'target', param: 'merchant', path: ['Buy', '{find} — {price} coin', 'for {recipient}{versus}'],
      also: { param: 'find', path: ['Buy from {merchant} — {price} coin', 'for {recipient}'],
        yours: ['Buy from {merchant} — {price} coin', ''] },
      alone: 'Buy {find} from {merchant} · {price} coin' },
    buy_goods: { slot: 'target', param: 'seller', path: ['Buy', 'A {goods} — {goodsfee} coin'],
      alone: 'Buy one {goods} from {seller} · {goodsfee} coin' },
    buy_lot: { slot: 'target', param: 'seller', path: ['Buy', '{lot} rations — {lotfee} coin'],
      alone: 'Buy {lot} rations from {seller} · {lotfee} coin' },
    take_lodging: { slot: 'target', param: 'host', path: ['Take {service} — {fee} coin'],
      alone: 'Take {service} · {fee} coin' },
    take_healing: { slot: 'target', param: 'healer', path: ['Ask for {service} — {fee} coin'] },
    take_raising: { slot: 'target', param: 'healer', path: ['Ask them to raise {lost} from the dead — {fee} coin'] },
  };
}
