import { Conditions } from '../ports/conditions';

// The harm an effect does on an average roll, and on the worst: what it deals at once, and what a condition it lays on
// does each watch it lasts (an hour of agony is six watches of it). Read from the effect's own words ("Deal (3d8)
// slashing damage", "Apply agony to ally for 1 hour"), so a trap or a hazard says how bad it is without being run.
export class Harm {
  static average(effect: string): number { return this.sum(effect, (n, d) => n * (d + 1) / 2); }
  // The same on the worst roll there is.
  static worst(effect: string): number { return this.sum(effect, (n, d) => n * d); }
  private static sum(effect: string, roll: (n: number, d: number) => number): number {
    const dealt = [...effect.matchAll(/Deal (\(?[\dd]+\)?)/g)].map(([, a]) => this.dice(a!, roll));
    const lasting = [...effect.matchAll(/Apply (\w+) to \w+ for (\d+) hours?/g)]
      .map(([, id, hours]) => 6 * Number(hours) * (Conditions.exact(id!)?.modifiers.onTurnEnd ?? [])
        .filter(p => p.kind === 'damage').reduce((n, p) => n + this.dice(String(p.amount), roll), 0));
    return [...dealt, ...lasting].reduce((a, b) => a + b, 0);
  }
  private static dice(dice: string, roll: (n: number, d: number) => number): number {
    const [, n, d] = /^\(?(\d+)(?:d(\d+))?\)?$/.exec(dice.trim()) ?? [];
    return !n ? 0 : d ? roll(Number(n), Number(d)) : Number(n);
  }
}
