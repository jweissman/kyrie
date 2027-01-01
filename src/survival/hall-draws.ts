import { Expressions } from '../rules/expressions';

// A hall's own draws that are no dice of the books (where one comes in, which cards are offered): a number from 0 to 1
// for each name it is asked by, the same for the same key, whatever else was drawn before.
export class HallDraws {
  private readonly from: number;
  constructor(key: string) { this.from = Expressions.seed(`${key}|hall|`); }
  of(...names: readonly (string | number)[]): number {
    let n = Expressions.seed(names.join('|'), this.from);
    n = Math.imul(n ^ n >>> 15, 2246822507);
    n = Math.imul(n ^ n >>> 13, 3266489909);
    return ((n ^ n >>> 16) >>> 0) / 2 ** 32;
  }
}
