// A value and everything it holds, made unchangeable: one value handed to many readers is never changed by one of
// them under the others (a change throws, in a module, rather than passing unseen): a snapshot read by the page's
// surfaces (PlayerView), a creature's record lent uncopied (CreatureStore.peek, OR-10220).
export class Frozen {
  static deep<T>(value: T): T {
    if (value && typeof value === 'object' && !Object.isFrozen(value)) {
      Object.freeze(value);
      for (const inner of Object.values(value)) { Frozen.deep(inner); }
    }
    return value;
  }
}
