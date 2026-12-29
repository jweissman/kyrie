import type { Rule } from '../presentation/grouping-types';

// How what a town does for a company is worded, each with its coin: food, a bed, a healing, somebody raised. alone: as
// it is said where it is led to for itself and stands alone, a row of the page and not of its seller's trade (Served).
export class ServiceRows {
  static readonly rules: Record<string, Rule> = {
    buy_goods: { slot: 'target', param: 'seller', path: ['Buy', 'A {goods} — {goodsfee} coin'],
      alone: 'Buy a {goods} from {seller} · {goodsfee} coin' },
    take_lodging: { slot: 'target', param: 'host', path: ['Take {service} — {fee} coin'],
      alone: 'Take {service} · {fee} coin' },
    take_healing: { slot: 'target', param: 'healer', path: ['Ask for {service} — {fee} coin'] },
    take_raising: { slot: 'target', param: 'healer', path: ['Ask them to raise {lost} from the dead — {fee} coin'] },
  };
}
