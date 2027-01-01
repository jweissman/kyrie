import type { ArenaAbility, Change } from 'kyr-lang';
import type { ItemCatalog } from '../../item-catalog';
import { OutsideFight } from '../../rules/outside-fight';
import type { Body } from './body';
import type { BodySource, Scope } from './source';
import { Written } from './written';

// What used up on each of them would do them good. Nothing else of theirs turns on a remedy that a module joined brings
// into the world, and so it is asked again for those (OR-8418).
export class Relief implements BodySource {
  readonly where = 'relieves';
  readonly writes = ['relieves'];
  readonly again = 'remedy';
  readonly creature = ['hp', 'maxHp', 'conditions', 'level'];
  each(body: Body): Change[] {
    const { c, band: { scope } } = body;
    return Written.whole(body, 'relieves', Relief.among(scope)
      .filter(r => !r.remedy || OutsideFight.helps(r.remedy, c, scope.catalog)).map(r => r.id));
  }
  // The kinds that relieve anyone, in the kinds' order, each with the remedy it gives where only some it helps: found
  // once for a projection, not for each member over every kind (the lead's profile of 27 November: a member's facts had
  // been most of a world's first projection).
  private static readonly relieving = new WeakMap<Scope, { id: string; remedy?: ArenaAbility }[]>();
  private static among(scope: Scope): { id: string; remedy?: ArenaAbility }[] {
    const kept = this.relieving.get(scope);
    if (kept) { return kept; }
    const found = scope.kinds.flatMap(k => {
      const ability = this.of(scope.catalog, k.id);
      return ability ? [{ id: k.id, ...this.remedy(ability) ? { remedy: ability } : {} }] : [];
    });
    this.relieving.set(scope, found);
    return found;
  }
  // A kind of thing used up on someone relieves them if it would help them; one that is no remedy (it does what it
  // does, whoever takes it) always does, but one aimed at a foe (a flask of fire to throw) is for a fight, not for one
  // of the company. Kept by the kind's use as well as its id (see ItemCatalog.use).
  static of(catalog: ItemCatalog, kind: string) { return OutsideFight.relief(catalog.use(kind)); }
  // One that relieves only those it would help, not whoever takes it.
  static remedy(a: ArenaAbility): boolean { return a.effects.some(e => ['heal', 'remove', 'apply'].includes(e.kind)); }
}
