import { Hurt } from './hurt';
import { Words } from './words';

// How a toast says what an act came to (the owner, 28 December: "the toast line should never say '+1 gold' -- always
// 'You [find/earn/gain/etc] 10 gold'"; OR-13302): a sentence of whoever it came to, with a verb, and never a sign
// before a number. What is left is said after it, in brackets.
export type Coming = 'find' | 'earn' | 'are given' | 'gain';
type Away = 'pay' | 'spend';
type Measured = 'experience' | 'mana';
type Had = { name: string; n: number };
export class ToastWords {
  private static readonly measured: Record<Measured, readonly [up: string, down: string]> = {
    experience: ['gain', 'lose'], mana: ['regain', 'spend'] };
  static readonly you = 'You';
  // A verb as it is said of whoever does it: "You gain", "Wren gains", "Wren loses".
  static does(who: string, verb: string): string {
    return `${who} ${who === this.you ? verb : /[^aeiou]y$|(s|sh|ch)$/.test(verb) ? `${verb}es` : `${verb}s`}`;
  }
  // A purse of this order is a prince's, and is not counted: half the world's own (src/world/wealth.ts, which this may not
  // import; test/features/world/the-purse-by-standing holds the two together).
  static readonly uncounted = 500_000;
  // A sum of coin or of goods got (come: how), or gone: "You find 10 coin (24 now)", "You pay 3 coin (7 left)"; and of a
  // purse that is not counted, nothing of what is left of it (a blind play, 1 January: "999994 left").
  static sum({ n, left }: { n: number; left: number }, name: string, verb: Coming | Away): string {
    return `You ${verb} ${Math.abs(n)} ${name}${this.after(left, n > 0 ? 'now' : 'left')}`;
  }
  static after(left: number, word: 'now' | 'left'): string {
    return left >= this.uncounted ? '' : ` (${word === 'left' ? left || 'none' : left} ${word})`;
  }
  // Coin that went for something, or came for it.
  static swapped(n: number, name: string, whats: readonly string[]): string {
    return `You ${n < 0 ? 'pay' : 'gain'} ${Math.abs(n)} ${name} for ${Words.listed([...whats])}`;
  }
  // Got and gone alike in one act.
  static even(n: number, name: string, away: Away): string {
    return `You gain ${n} ${name}, and ${away === 'pay' ? 'pay it all away' : `spend ${n === 1 ? 'it' : 'them'}`}`;
  }
  static eaten(n: number, left: number): string {
    return `You eat ${n === 1 ? 'a ration' : Words.many(n, 'ration')} (${left || 'none'} left)`;
  }
  // Experience or mana, by whom it came to: once where all of the company had the same, else each by name, the verb
  // said again only where it is another.
  static grown(kind: Measured, [first, ...more]: readonly Had[], alike: boolean): string {
    if (!first) { return ''; }
    const verb = this.moved(kind, first.n), n = Math.abs(first.n);
    return alike && more.length ? `You each ${verb} ${n} ${kind}` : [`${this.does(first.name, verb)} ${n} ${kind}`,
      ...more.map(x => `${this.moved(kind, x.n) === verb ? x.name : this.does(x.name, this.moved(kind, x.n))} ${
        Math.abs(x.n)}`)].join(', ');
  }
  private static moved(kind: Measured, n: number): string { return this.measured[kind][n > 0 ? 0 : 1]; }
  static regained(kind: Measured, n: number): string {
    return `You ${this.moved(kind, -1)} ${n} ${kind} and ${this.moved(kind, 1)} it`;
  }
  static health(who: string, amount: number, left: number, most: number): string {
    const n = Math.abs(amount);
    return `${this.does(who, amount < 0 ? 'lose' : 'recover')} ${n} hit point${n === 1 ? '' : 's'} (${
      Hurt.word({ hp: left, maxHp: most }) ?? 'unhurt'} now)`;
  }
}
