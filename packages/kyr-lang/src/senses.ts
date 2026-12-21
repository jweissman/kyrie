import type { Observation, Sense } from './module';

// The sense a line reaches the company by (doc/design/direction-2026-11-29-senses.md (archived: docs-prune-2026-12-28);
// OR-3130, OR-3131): its own,
// where its author says (`Observe … by smell`), else its aspect's: a sound is heard, a thing felt is touched, and
// anything else is seen. A line is told only where the company has its sense now: in the dark, everything but sight.
// Beyond (a sense past the five) is had where whoever notices it is (`noticed by`), as any line's capability is.
export class Senses {
  static readonly all: readonly Sense[] = ['sight', 'sound', 'smell', 'touch', 'taste', 'beyond'];
  static of(o: Pick<Observation, 'sense' | 'aspect'>): Sense {
    return o.sense ?? (o.aspect === 'sound' ? 'sound' : o.aspect === 'felt' ? 'touch' : 'sight');
  }
  // The senses a company has where it stands: all of them, but sight in the dark.
  static had(dark: boolean): ReadonlySet<Sense> {
    return dark ? Senses.unlit : Senses.lit;
  }
  static told(o: Pick<Observation, 'sense' | 'aspect'>, dark: boolean): boolean { return this.had(dark).has(this.of(o)); }
  // Whether what comes of an act perceived by these senses reaches the company (OR-4920): by any of them it has where
  // it stands. An act that says none is told as it always was (the doer knows what it did).
  static reach(senses: readonly Sense[] | undefined, dark: boolean): boolean {
    if (!senses) { return true; }
    const had = this.had(dark);
    return senses.some(s => had.has(s));
  }
  private static readonly lit: ReadonlySet<Sense> = new Set(Senses.all);
  private static readonly unlit: ReadonlySet<Sense> = new Set(Senses.all.filter(s => s !== 'sight'));
}
