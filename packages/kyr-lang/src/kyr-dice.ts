import type { Call } from './module';

// The dice a check is made by (OR-8592): asked, as an act resolved by a check is taken (KyrInterpreter), whether it
// comes off, by the act's one identity (its id with its binding, `force(party)`), how many times that act has been
// taken before in the run (0 the first), and its check bound (check(party, brawn, dc_hard)). A host gives its own,
// keyed by the same identity, so that host and reference agree draw for draw (the standing ruling: draws keyed by
// stable identity, never one sequential stream). None given, the reference's own (KyrD20).
export interface KyrDice { check(act: string, attempt: number, call: Call): boolean }
// The reference's own dice: a d20 drawn by the act's identity and its attempt, coming off at 11 or more.
export class KyrD20 implements KyrDice {
  static readonly own = new KyrD20();
  // A d20, 1 to 20, drawn by a key alone (FNV-1a over its characters, then mixed through murmur3's finalizer, so that
  // keys a character apart fall far apart): the same key, the same number.
  static d20(key: string): number {
    let h = 0x811c9dc5;
    for (let i = 0; i < key.length; i++) { h = Math.imul(h ^ key.charCodeAt(i), 0x01000193) >>> 0; }
    h = Math.imul(h ^ (h >>> 16), 0x85ebca6b) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
    return (((h ^ (h >>> 16)) >>> 0) % 20) + 1;
  }
  check(act: string, attempt: number): boolean { return KyrD20.d20(`${act}#${attempt}`) >= 11; }
}
